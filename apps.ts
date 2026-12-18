export const apps = [
  {
    name: "YouTube",
    alias: "youtube|ютуб[ае]?|ютьюб|ю туб",
    url: "https://www.youtube.com/",
    search: "https://www.youtube.com/results?search_query=",
    example: "Открой YouTube",
  },
  {
    name: "Telegram",
    alias: "telegram|телеграмм?[ау]?|телегу",
    url: "https://web.telegram.org/",
    example: "Запусти Telegram",
  },
  {
    name: "Google",
    alias: "google|гугл[ае]?",
    url: "https://www.google.com/",
    search: "https://www.google.com/search?q=",
    example: "Найди погоду на завтра",
  },
  {
    name: "Spotify",
    alias: "spotify|спотифай|спотифаи",
    url: "https://open.spotify.com/",
    example: "Включи Spotify",
  },
  {
    name: "Gmail",
    alias: "gmail|джимейл|джи мейл|почту|почта",
    url: "https://mail.google.com/",
    example: "Открой почту",
  },
  {
    name: "Карты",
    alias: "карты|картах|maps",
    url: "https://maps.google.com/",
    search: "https://www.google.com/maps/search/?api=1&query=",
    example: "Покажи карты",
  },
];
export type Intent = { kind: string; index?: number; query?: string };
