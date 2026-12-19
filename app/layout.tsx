import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-khmer";
import "./globals.css";
import "./responsive.css";
import "./sections.css";
import "./brokers.css";
import "./phase2.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Angkor Trading Community | Charts & Academy",
  description: "វិភាគក្រាហ្វ Forex និងមាស រៀនតាមវីដេអូ និងតាមដានចំណេញខាតប្រចាំថ្ងៃ។",
  icons: { icon: "/favicon.svg" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="km">
      <body>{children}</body>
    </html>
  );
}
