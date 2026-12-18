import "@fontsource-variable/manrope";
import "./globals.css";
export const metadata = {
  title: "Джарвис — голосовой ассистент для Windows",
  description: "Скажите Джарвис и управляйте приложениями голосом",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
