import type { Metadata, Viewport } from "next";
import { Great_Vibes, Onest, Yeseva_One } from "next/font/google";
import "./globals.css";

const serif = Yeseva_One({ weight: "400", subsets: ["cyrillic"], variable: "--serif", display: "swap" });
const script = Great_Vibes({ weight: "400", subsets: ["cyrillic"], variable: "--script", display: "swap" });
const sans = Onest({ subsets: ["cyrillic"], variable: "--sans", display: "swap" });

export const metadata: Metadata = {
  title: "Охапка. Букет, который можно разобрать",
  description: "Концепт сайта цветочной студии: один букет развязывается, раскладывается на цветы и встаёт в вазу. Студия вымышленная.",
};
export const viewport: Viewport = { themeColor: "#1238D6", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${serif.variable} ${script.variable} ${sans.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
