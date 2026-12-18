"use client";
import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  MonitorDown,
  Globe,
  CircleHelp,
  ShieldCheck,
  MicVocal,
  PanelsTopLeft,
  Download,
  History,
  LayoutGrid,
  Volume2,
  VolumeX,
  Settings,
  Mic,
  Keyboard,
  ArrowUp,
  RefreshCw,
  X,
  ArrowUpRight,
  Square,
  Trash2,
  Clock3,
  CalendarDays,
} from "lucide-react";
import { FaTelegramPlane, FaYoutube, FaSpotify } from "react-icons/fa";
import { FcGoogle, FcGlobe } from "react-icons/fc";
import { SiGmail } from "react-icons/si";
import { FaWindows } from "react-icons/fa";
import Orb from "./Orb";
import { apps, Intent } from "./apps";
type Recognition = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  abort: () => void;
  stop: () => void;
  onstart: () => void;
  onend: () => void;
  onerror: (e: { error: string }) => void;
  onresult: (e: {
    results: { 0: { isFinal: boolean; 0: { transcript: string } } };
  }) => void;
};
type Entry = { text: string; date: string };
type Link = { id: number; url: string };
const icons = [
  FaYoutube,
  FaTelegramPlane,
  FcGoogle,
  FaSpotify,
  SiGmail,
  FcGlobe,
];
function Brand({ id }: { id: number }) {
  const Icon = icons[id];
  return (
    <span className={"brand b" + id}>
      <Icon />
    </span>
  );
}
function store(key: string, value: unknown) {
  try {
    localStorage.setItem("wave:" + key, JSON.stringify(value));
  } catch {}
}
function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("wave:" + key) ?? "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
export default function Home() {
  const [web, setWeb] = useState(false),
    [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [panel, P] = useState(""),
    [sound, S] = useState(true),
    [allowed, A] = useState<number[]>([]),
    [history, H] = useState<Entry[]>([]),
    [page, F] = useState(0),
    [text, T] = useState(""),
    [listening, L] = useState(false),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [heard, D] = useState(""),
    [link, U] = useState<Link | null>(null);
  const rec = useRef<Recognition | null>(null),
    dialog = useRef<HTMLDialogElement>(null),
    hold = useRef(false);
  useEffect(() => {
    // Restore browser-only preferences after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    S(read("sound", true));
    A(read("allowed", []));
    H(read("history", []));
    /* eslint-enable react-hooks/set-state-in-effect */
    return () => {
      rec.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(() => {
    const currentDialog = dialog.current;
    if (panel) {
      if (currentDialog && !currentDialog.open) currentDialog.showModal();
    } else if (currentDialog?.open) {
      currentDialog.close();
    }
  }, [panel]);
  function toggleSound() {
    window.speechSynthesis?.cancel();
    store("sound", !sound);
    S(!sound);
  }
  function permit(id: number) {
    const list = allowed.includes(id)
      ? allowed.filter((i) => i !== id)
      : [...allowed, id];
    A(list);
    store("allowed", list);
  }
  function say(s: string) {
    M(s);
    if (read("sound", true) && window.speechSynthesis) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(s);
      u.lang = "ru-RU";
      speechSynthesis.speak(u);
    }
  }
  function stop() {
    const r = rec.current;
    rec.current = null;
    r?.abort();
    L(false);
    hold.current = false;
  }
  function dismiss() {
    if (panel === "Разрешение") {
      U(null);
      M("Команда отменена");
    }
    P("");
  }
  function show(name: string) {
    if (rec.current) {
      D("");
      M("");
    }
    stop();
    P(name);
  }
  function launch(l: Link) {
    P("");
    const tab = window.open("about:blank", "_blank");
    if (tab) {
      tab.opener = null;
      tab.location.replace(l.url);
      U(null);
      say("Открываю " + apps[l.id].name);
    } else {
      U(l);
      say("Браузер заблокировал вкладку. Нажмите на ссылку ниже.");
    }
  }
  async function run(raw: string) {
    const value = raw.trim();
    if (!value || busy) return;
    stop();
    T("");
    P("");
    B(true);
    M("Распознаю команду…");
    D(value);
    U(null);
    window.speechSynthesis?.cancel();
    try {
      const result = await fetch("/api/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value }),
      });
      if (!result.ok) throw Error();
      const { kind, index, query }: Intent = await result.json();
      const list = [
        { text: value, date: new Date().toLocaleString("ru-RU") },
        ...history,
      ].slice(0, 50);
      H(list);
      store("history", list);
      if (index !== undefined) {
        const app = apps[index];
        const l = {
          id: index,
          url:
            query && app.search
              ? app.search + encodeURIComponent(query)
              : app.url,
        };
        if (read<number[]>("allowed", []).includes(index)) launch(l);
        else {
          U(l);
          M("Нужно разрешение на открытие");
          P("Разрешение");
        }
      } else if (kind === "time")
        say(
          "Сейчас " +
            new Date().toLocaleTimeString("ru-RU", {
              hour: "2-digit",
              minute: "2-digit",
            }),
        );
      else if (kind === "date")
        say(
          "Сегодня " +
            new Date().toLocaleDateString("ru-RU", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }),
        );
      else if (kind === "hello")
        say("Привет! Я могу открыть сайт, найти информацию или назвать время.");
      else if (kind === "cancel") say("Команда отменена");
      else say("Не понял команду. Попробуйте пример из раздела «Команды».");
    } catch {
      M("Не удалось связаться с сервером. Повторите команду.");
      T(value);
    } finally {
      B(false);
    }
  }
  function listen() {
    if (busy) return;
    if (rec.current) {
      stop();
      D("");
      M("");
      return;
    }
    D("");
    U(null);
    window.speechSynthesis?.cancel();
    const browser = window as unknown as Record<string, new () => Recognition>;
    const Engine = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!Engine) {
      M("Речь не поддерживается. Откройте в Chrome или введите команду ниже.");
      return;
    }
    try {
      const r = new Engine();
      rec.current = r;
      r.lang = "ru-RU";
      r.interimResults = true;
      L(true);
      M("Разрешите доступ к микрофону");
      r.onstart = () => {
        if (rec.current === r) M("Говорите…");
      };
      r.onresult = (e) => {
        if (rec.current !== r) return;
        const res = e.results[0];
        D(res[0].transcript);
        if (res.isFinal) void run(res[0].transcript);
      };
      r.onerror = (e) => {
        if (rec.current !== r) return;
        stop();
        M(
          e.error === "not-allowed" || e.error === "service-not-allowed"
            ? "Разрешите микрофон в настройках сайта и откройте его в отдельной вкладке."
            : e.error === "network"
              ? "Ошибка службы речи. Проверьте интернет или введите текст."
              : e.error === "audio-capture"
                ? "Микрофон недоступен. Проверьте подключение."
                : "Не удалось услышать команду. Повторите ещё раз.",
        );
      };
      r.onend = () => {
        if (rec.current === r) {
          rec.current = null;
          L(false);
          M("Не расслышал. Попробуйте ещё раз.");
        }
      };
      r.start();
    } catch {
      stop();
      M("Не удалось включить микрофон. Попробуйте Chrome.");
    }
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (
        !web ||
        e.code !== "Space" ||
        panel ||
        busy ||
        ["INPUT", "BUTTON", "A"].includes((e.target as HTMLElement).tagName)
      )
        return;
      e.preventDefault();
      if (!e.repeat && !rec.current) {
        hold.current = true;
        listen();
      }
    }
    function up() {
      if (hold.current) {
        hold.current = false;
        rec.current?.stop();
      }
    }
    function release(e: KeyboardEvent) {
      if (e.code === "Space") up();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", up);
    };
  });
  const soundButton = (
    <button
      className="tool"
      onClick={toggleSound}
      title={sound ? "Выключить озвучивание" : "Включить озвучивание"}
    >
      {sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const bars = (
    <div className="bars">
      {[4, 6, 10, 6, 14, 21, 11, 26, 36, 18, 11, 24, 14, 8, 5].map(
        (height, i) => (
          <i key={i} style={{ height, animationDelay: `-${i * 0.15}s` }} />
        ),
      )}
    </div>
  );
  const command = (id: number) => (
    <button
      key={id}
      className="card"
      disabled={busy}
      onClick={() => run(apps[id].example)}
    >
      <Brand id={id} />
      {apps[id].example}
      <ArrowUpRight />
    </button>
  );
  return (
    <>
      <header>
        <div className="logo">
          <b>
            {[13, 25, 36, 21, 29, 14].map((h, i) => (
              <i key={i} style={{ height: h }} />
            ))}
          </b>
          Джарвис
        </div>
        <nav>
          <button
            className={!web ? "active" : ""}
            disabled={busy}
            onClick={() => {
              show("");
              setWeb(false);
              window.speechSynthesis?.cancel();
            }}
          >
            <MonitorDown />
            Приложение
          </button>
          <button onClick={() => show(web ? "Команды" : "Голосовые команды")}>
            <LayoutGrid />
            Команды
          </button>
          <button
            className={web ? "active" : ""}
            onClick={() => {
              audio.current?.pause();
              setPlaying(false);
              setWeb(true);
            }}
          >
            <Globe />
            Веб-версия
          </button>
        </nav>
        <div className="tools">
          {web ? (
            <>
              {soundButton}
              <button
                className="tool"
                title="История"
                onClick={() => show("История")}
              >
                <History />
              </button>
              <button
                className="tool"
                title="Настройки"
                onClick={() => show("Настройки")}
              >
                <Settings />
              </button>
            </>
          ) : (
            <button className="help" onClick={() => show("Как установить")}>
              <CircleHelp />
              Как установить
            </button>
          )}
        </div>
      </header>
      <main
        className={
          (listening || playing ? "live " : "") + (web ? "" : "desktop")
        }
      >
        <Orb />
        {!web ? (
          <>
            <h1>
              Скажите <span>«Джарвис»</span>
            </h1>
            <p className="intro">
              Голосовой ассистент для Windows, который работает в фоне,
              <br /> отвечает голосом и открывает приложения.
            </p>
            <div className="actions">
              <a className="get" href="/Jarvis-Setup.exe" download>
                <FaWindows />
                Скачать для Windows
              </a>
              <button
                className="sample"
                onClick={() => {
                  const a = audio.current!;
                  if (playing) {
                    a.pause();
                    setPlaying(false);
                  } else {
                    a.currentTime = 0;
                    void a.play().catch(() => show("Как установить"));
                  }
                }}
              >
                <AudioLines />
                {playing ? "Остановить" : "Послушать ответ"}
              </button>
            </div>
            <audio
              preload="none"
              src="/reply.wav"
              ref={audio}
              onPlay={() => setPlaying(true)}
              onEnded={() => setPlaying(false)}
            />
            <div className="version">
              Windows 10 / 11 (x64) <i /> Версия 1.0.0 <i /> 56 МБ
            </div>
            <div className="features">
              <div>
                <b>
                  <MicVocal />
                </b>
                <div>
                  <h3>Голосовая активация</h3>
                  <p>Скажите «Джарвис» и дождитесь ответа «Да, слушаю».</p>
                </div>
              </div>
              <div>
                <b>
                  <PanelsTopLeft />
                </b>
                <div>
                  <h3>Работа в фоне</h3>
                  <p>Сверните в трей и включите автозапуск вместе с Windows.</p>
                </div>
              </div>
              <div>
                <b>
                  <ShieldCheck />
                </b>
                <div>
                  <h3>Приватность</h3>
                  <p>
                    Речь распознаётся на вашем ПК. Звук не записывается на диск.
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <h1>
              {listening
                ? "Слушаю вас"
                : busy
                  ? "Секунду…"
                  : heard
                    ? "«" + heard + "»"
                    : "Чем могу помочь?"}
            </h1>
            <div className="hint" role="status">
              {msg || (
                <>
                  Нажмите на микрофон
                  <span>
                    {" "}
                    или удерживайте <kbd>Пробел</kbd>
                  </span>
                </>
              )}
              {link && !panel && (
                <>
                  {" "}
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      U(null);
                      M("Открываю " + apps[link.id].name);
                    }}
                  >
                    Открыть {apps[link.id].name} ↗
                  </a>
                </>
              )}
            </div>
            <div className="voice">
              {bars}
              <button
                disabled={busy}
                aria-label={listening ? "Остановить" : "Включить микрофон"}
                onClick={listen}
              >
                {listening ? <Square fill="white" /> : <Mic />}
              </button>
              {bars}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(text);
              }}
            >
              <Keyboard />
              <input
                aria-label="Команда"
                maxLength={400}
                value={text}
                onChange={(e) => T(e.target.value)}
                placeholder="Или введите команду…"
              />
              <button title="Отправить" disabled={busy || !text.trim()}>
                <ArrowUp />
              </button>
            </form>
            <section>
              <div className="caption">
                Попробуйте сказать{" "}
                <button title="Другие примеры" onClick={() => F(1 - page)}>
                  <RefreshCw />
                </button>
              </div>
              <div className="examples">
                {[0, 1, 2].map((i) => command(i + 3 * page))}
              </div>
            </section>
          </>
        )}{" "}
      </main>
      <dialog
        ref={dialog}
        onCancel={dismiss}
        onClick={(e) => {
          if (e.target === dialog.current) dismiss();
        }}
      >
        <article>
          <div className="title">
            <h2>{panel}</h2>
            <button aria-label="Закрыть" onClick={dismiss}>
              <X />
            </button>
          </div>
          {panel === "Как установить" && (
            <>
              <p>
                1. Скачайте Jarvis-Setup.exe и запустите установщик на Windows
                10 или 11 (x64). Приложение не подписано цифровой подписью
                издателя.
              </p>
              <p>
                2. В окне Джарвиса отметьте нужные программы и нажмите «Включить
                микрофон». Если доступа нет, проверьте разрешение для
                классических приложений в настройках конфиденциальности Windows.
              </p>
              <p>
                3. Скажите «Джарвис», дождитесь «Да, слушаю» и произнесите
                команду в течение 9 секунд.
              </p>
              <p>
                4. Закройте окно крестиком — Джарвис останется в трее. Правой
                кнопкой по значку можно отключить микрофон или выйти. Для
                запуска после перезагрузки отметьте «Запускать при входе в
                Windows».
              </p>
              <a className="get" download href="/Jarvis-Setup.exe">
                <Download />
                Скачать установщик
              </a>
            </>
          )}
          {panel === "Голосовые команды" && (
            <>
              <p>
                В приложении для Windows скажите «Джарвис». После ответа «Да,
                слушаю» произнесите одну из команд:
              </p>
              {[
                "Открой калькулятор",
                "Запусти блокнот",
                "Открой браузер",
                "Открой Ютуб",
                "Открой Телеграм",
                "Открой Гугл",
                "Я хочу поиграть в шахматы",
              ].map((t) => (
                <div className="row" key={t}>
                  <AudioLines />
                  {t}
                </div>
              ))}
              <p>
                Джарвис открывает только разрешённые приложения. Telegram и
                YouTube открываются в браузере. Для отмены скажите «Отмена».
              </p>
              <button className="primary" onClick={() => P("Как установить")}>
                Как установить
              </button>
            </>
          )}
          {panel === "Команды" && (
            <>
              <p>
                Нажмите на команду или произнесите её после включения микрофона.
                Для поиска скажите «Найди на YouTube» и добавьте запрос.
              </p>
              {apps.map((_, i) => command(i))}
              <button className="card" onClick={() => run("Сколько времени?")}>
                <Clock3 />
                Сколько времени?
              </button>
              <button
                className="card"
                onClick={() => run("Какое сегодня число?")}
              >
                <CalendarDays />
                Какое сегодня число?
              </button>
            </>
          )}
          {panel === "История" &&
            (history.length ? (
              <>
                <button
                  className="clear"
                  onClick={() => {
                    H([]);
                    store("history", []);
                  }}
                >
                  <Trash2 />
                  Очистить историю
                </button>
                {history.map((x, i) => (
                  <button
                    className="card"
                    key={i}
                    disabled={busy}
                    onClick={() => run(x.text)}
                  >
                    <span>
                      {x.text}
                      <small>{x.date}</small>
                    </span>
                    <ArrowUpRight />
                  </button>
                ))}
              </>
            ) : (
              <p>
                Пока нет команд. Здесь появятся последние 50 запросов с этого
                устройства.
              </p>
            ))}
          {panel === "Настройки" && (
            <>
              <div className="row">Голосовые ответы{soundButton}</div>
              <h3>Открывать без подтверждения</h3>
              <p>
                Веб-приложения открываются в новых вкладках. Браузер может
                запросить разрешение на всплывающие окна.
              </p>
              {apps.map((a, i) => (
                <label key={i} className="row">
                  <Brand id={i} />
                  {a.name}
                  <input
                    type="checkbox"
                    checked={allowed.includes(i)}
                    onChange={() => permit(i)}
                  />
                </label>
              ))}
              <p>
                Микрофон включается на одну команду. Браузер может отправлять
                аудио в службу распознавания речи. Сервер получает текст для
                разбора; если локальный разбор не справился и на сервере задан
                OPENAI_API_KEY, текст команды отправляется в OpenAI для выбора
                поддерживаемого действия. История хранится в этом браузере.
              </p>
            </>
          )}
          {panel === "Разрешение" && link && (
            <>
              <div className="row">
                <Brand id={link.id} />
                {apps[link.id].name}
              </div>
              <p>
                Открыть {new URL(link.url).hostname} в новой вкладке? Разрешение
                можно отозвать в настройках.
              </p>
              <button
                className="primary"
                onClick={() => {
                  permit(link.id);
                  launch(link);
                }}
              >
                Разрешить и открыть
              </button>
              <button className="primary once" onClick={() => launch(link)}>
                Только в этот раз
              </button>
              <button
                className="cancel"
                onClick={() => {
                  P("");
                  U(null);
                  M("Команда отменена");
                }}
              >
                Отмена
              </button>
            </>
          )}
        </article>
      </dialog>
    </>
  );
}
