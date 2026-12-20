import { BRAND } from "@/lib/brand";
import type { T } from "./ui";

/** Who made the parts this website is built with. The licence of the chart library asks for this notice and link. */
export default function Credits({ t }: { t: T }) {
  const out = (href: string, text: string) => (
    <a href={href} target="_blank" rel="noopener">
      {text}
    </a>
  );
  const parts: [string, string, React.ReactNode][] = [
    [
      "TradingView Lightweight Charts™",
      t("បណ្ណាល័យគូសក្រាហ្វរបស់ Native Chart និងក្រាហ្វហាត់។ បង្កើតដោយ TradingView។", "The chart library of the Native Chart and the practice chart. Created by TradingView."),
      <>
        Copyright (c) 2025 TradingView, Inc. {out("https://www.tradingview.com/", "https://www.tradingview.com/")} · {out("/lightweight-license.txt", "Apache License 2.0")}
      </>,
    ],
    [
      "TradingView Advanced Chart Widget",
      t("ក្រាហ្វ Public Market Widget។ តម្លៃ និងស្លាកនៅលើវាជារបស់ TradingView។", "The Public Market Widget. The prices and the branding on it are TradingView's."),
      out("https://www.tradingview.com/", "TradingView"),
    ],
    ["Inter · Noto Sans Khmer", t("ពុម្ពអក្សរ។", "Typefaces."), <>{out("/fonts/LICENSE-inter.txt", "Inter · OFL 1.1")} · {out("/fonts/LICENSE-noto-sans-khmer.txt", "Noto Sans Khmer · OFL 1.1")}</>],
    ["Lucide", t("រូបតំណាង។", "Icons."), out("/lucide-license.txt", "ISC License")],
  ];
  return (
    <div className="scrollpage">
      <div className="inner narrow settings">
        <section className="block padded">
          <h2>{BRAND}</h2>
          <p className="muted">
            {t(
              "គេហទំព័រសម្រាប់មើលក្រាហ្វ ព័ត៌មាន ប្រតិទិន P&L និងមេរៀន។ វាអានគណនី MT5 តែប៉ុណ្ណោះ ហើយមិនអាចផ្ញើបញ្ជាទិញឬលក់ទេ។",
              "Charts, news, a P&L calendar and lessons. It only reads MT5 accounts and cannot place orders.",
            )}
          </p>
        </section>
        {parts.map(([name, what, notice]) => (
          <section key={name} className="block padded credit">
            <h2>{name}</h2>
            <p className="muted">{what}</p>
            <small>{notice}</small>
          </section>
        ))}
      </div>
    </div>
  );
}
