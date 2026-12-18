import assert from "node:assert/strict";
import test from "node:test";
import { apps } from "../src/app/apps";
import {
  interpretLocally,
  POST,
  validateModelIntent,
} from "../src/app/api/command/route";

const appIndex = (id: string) => apps.findIndex((app) => app.id === id);

test("understands a natural Russian chess request and opens Chess.com", () => {
  assert.deepEqual(interpretLocally("Я хочу поиграть в шахматы с другом"), {
    kind: "open",
    index: appIndex("chess"),
  });
});

test("recognizes inflected chess references", () => {
  assert.deepEqual(interpretLocally("Поиграй в шахматах"), {
    kind: "open",
    index: appIndex("chess"),
  });
});

test("searches the requested app and preserves the query", () => {
  assert.deepEqual(interpretLocally("Найди котиков на YouTube"), {
    kind: "search",
    index: appIndex("youtube"),
    query: "котиков",
  });
});

test("uses Google for a general search", () => {
  assert.deepEqual(interpretLocally("Найди погоду на завтра"), {
    kind: "search",
    index: appIndex("google"),
    query: "погоду на завтра",
  });
});

test("recognizes time, date, and cancellation commands", () => {
  assert.deepEqual(interpretLocally("Сколько времени?"), { kind: "time" });
  assert.deepEqual(interpretLocally("Какое сегодня число?"), { kind: "date" });
  assert.deepEqual(interpretLocally("Не открывай Telegram"), { kind: "cancel" });
  assert.deepEqual(interpretLocally("Привет"), { kind: "hello" });
  assert.deepEqual(interpretLocally("Я не хочу играть в шахматы"), {
    kind: "cancel",
  });
});

test("does not guess when a command names conflicting apps", () => {
  assert.deepEqual(interpretLocally("Открой шахматы и Telegram"), {
    kind: "unknown",
  });
});

test("AI output can only select a known app and supported action", () => {
  assert.deepEqual(
    validateModelIntent({ kind: "open", appId: "chess", query: "" }),
    { kind: "open", index: appIndex("chess") },
  );
  assert.deepEqual(
    validateModelIntent({ kind: "open", appId: "https://example.com", query: "" }),
    { kind: "unknown" },
  );
  assert.deepEqual(
    validateModelIntent({ kind: "search", appId: "chess", query: "opening theory" }),
    { kind: "unknown" },
  );
});

test("uses the AI provider for a command outside the local vocabulary", async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  const originalFetch = globalThis.fetch;
  let authorization = "";
  process.env.OPENAI_API_KEY = "test-key";
  globalThis.fetch = async (_input, init) => {
    authorization = new Headers(init?.headers).get("authorization") ?? "";
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                kind: "open",
                appId: "chess",
                query: "",
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  };

  try {
    const response = await POST(
      new Request("http://localhost/api/command", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "Мне хочется вечернюю партию с кем-нибудь" }),
      }),
    );
    assert.deepEqual(await response.json(), {
      kind: "open",
      index: appIndex("chess"),
    });
    assert.equal(authorization, "Bearer test-key");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  }
});
