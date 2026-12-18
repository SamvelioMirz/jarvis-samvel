export type AppId =
  | "youtube"
  | "telegram"
  | "google"
  | "spotify"
  | "gmail"
  | "maps"
  | "chess";

export type App = {
  id: AppId;
  name: string;
  alias: string;
  url: string;
  search?: string;
  example: string;
};

export const apps: App[] = [
  {
    id: "youtube",
    name: "YouTube",
    alias: "youtube|ютуб[ае]?|ютьюб|ю туб",
    url: "https://www.youtube.com/",
    search: "https://www.youtube.com/results?search_query=",
    example: "Открой YouTube",
  },
  {
    id: "telegram",
    name: "Telegram",
    alias: "telegram|телеграмм?[ау]?|телегу",
    url: "https://web.telegram.org/",
    example: "Запусти Telegram",
  },
  {
    id: "google",
    name: "Google",
    alias: "google|гугл[ае]?",
    url: "https://www.google.com/",
    search: "https://www.google.com/search?q=",
    example: "Найди погоду на завтра",
  },
  {
    id: "spotify",
    name: "Spotify",
    alias: "spotify|спотифай|спотифаи",
    url: "https://open.spotify.com/",
    example: "Включи Spotify",
  },
  {
    id: "gmail",
    name: "Gmail",
    alias: "gmail|джимейл|джи мейл|почту|почта",
    url: "https://mail.google.com/",
    example: "Открой почту",
  },
  {
    id: "maps",
    name: "Карты",
    alias: "карты|картах|maps",
    url: "https://maps.google.com/",
    search: "https://www.google.com/maps/search/?api=1&query=",
    example: "Покажи карты",
  },
  {
    id: "chess",
    name: "Chess.com",
    alias: "chess(?:\\.com)?|шахмат(?:ы|ах|ами|ную|ная)?",
    url: "https://www.chess.com/",
    example: "Хочу поиграть в шахматы",
  },
];

export type IntentKind =
  | "open"
  | "search"
  | "time"
  | "date"
  | "hello"
  | "cancel"
  | "unknown";
export type Intent = { kind: IntentKind; index?: number; query?: string };
