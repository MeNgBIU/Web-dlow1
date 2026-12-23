import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-khmer";
import "./globals.css";
import "./shell.css";
import "./responsive.css";
import "./sections.css";
import "./brokers.css";
import "./phase2.css";
import "./clean.css";
import "./econ.css";
import "./pnl.css";
import "./mt5.css";
import "./academy.css";
import "./account.css";
import "./native.css";
import "./drawing.css";
import "./desk.css";
import "./motion.css";
import type { Metadata, Viewport } from "next";
import { BRAND, ICONS } from "@/lib/brand";

const title = BRAND + " | Charts & Academy";
const description = "វិភាគក្រាហ្វ Forex និងមាស រៀនតាមវីដេអូ និងតាមដានចំណេញខាតប្រចាំថ្ងៃ។";
export const metadata: Metadata = {
  title,
  description,
  applicationName: BRAND,
  openGraph: { title, description, siteName: BRAND, type: "website" },
  icons: {
    icon: [
      { url: ICONS.small, type: "image/png", sizes: "32x32" },
      { url: ICONS.large, type: "image/png", sizes: "192x192" },
    ],
    apple: ICONS.apple,
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="km">
      <body>{children}</body>
    </html>
  );
}
