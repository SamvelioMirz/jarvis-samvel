import { apps } from "../../apps";
// Multinomial naive Bayes over a small Russian command vocabulary.
const samples = {
  open: "открой открой откройте открыть открывай запусти запустить запускай зайди перейти перейди покажи включи включить можно хочу нужен нужна выведи",
  search:
    "найди найди найти поищи ищи поиск загугли погугли покажи какая погода погоду прогноз сколько стоит",
  time: "время времени сколько который час сейчас",
  date: "дата число какой день сегодня недели",
  hello: "привет здравствуй здравствуйте умеешь помощь помоги",
};
const model = Object.entries(samples).map(([kind, list]) => ({
  kind,
  words: list.split(" "),
}));
const vocab = new Set(model.flatMap((m) => m.words));
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const json = Response.json;
  if (typeof body?.text !== "string" || body.text.length > 400)
    return json({ kind: "unknown" });
  const t = body.text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[.,!?;:«»"]/g, " ")
    .replace(/\s+/g, " ")
    .trim() as string;
  if (/(?:^| )(не|нет|отмена|отмени|нельзя|никогда)( |$)/.test(t))
    return json({ kind: "cancel" });
  const matches = apps
    .map((a, i) => ({
      i,
      re: new RegExp(
        "(?:^| )(?:(?:на|в|через) )?(?:" + a.alias + ")(?= |$)",
        "g",
      ),
    }))
    .filter((a) => t.match(a.re));
  const words = t.split(" ").filter((w) => vocab.has(w));
  const score = (m: (typeof model)[number]) =>
    words.reduce(
      (s, w) =>
        s +
        Math.log(
          (1 + m.words.filter((x) => x === w).length) /
            (vocab.size + m.words.length),
        ),
      0,
    );
  let kind = words.length
    ? [...model].sort((a, b) => score(b) - score(a))[0].kind
    : "unknown";
  if (matches.some((a) => a.i === 2) && matches.some((a) => a.i === 5))
    matches.splice(
      matches.findIndex((a) => a.i === 2),
      1,
    );
  if (matches.length > 1) return json({ kind: "unknown" });
  const target = matches[0];
  const rest = (target ? t.replace(target.re, " ") : t)
    .replace(
      /(?:^| )(джарвис|волна|пожалуйста|мне|а|ну|привет|давай|приложение|сайт)(?= |$)/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  if (target && (!rest || samples.open.split(" ").some((w) => rest === w)))
    kind = "open";
  if (
    /^(найди|найти|поищи|ищи|загугли|погугли|поиск|какая погода|погода|погоду|прогноз)( |$)/.test(
      rest,
    )
  )
    kind = "search";
  if (kind === "search") {
    const query = rest.replace(
      /^(найди|найти|поищи|ищи|загугли|погугли|поиск|покажи) /,
      "",
    );
    if (query && (!target || apps[target.i].search))
      return json({ kind, index: target?.i ?? 2, query });
  }
  if (kind === "open" && target) return json({ kind, index: target.i });
  return json({
    kind: ["time", "date", "hello"].includes(kind) ? kind : "unknown",
  });
}
