"use client";
// The parts of the MT5 accounts page that only show something: the picture, what the connection is for, how it works, the help.
// Every sentence here has to be true for the connector and the website as they are. Sources: docs/SECURITY_REPORT.md, docs/HYBRID_SYNC_ARCHITECTURE.md.
import { ChartColumn, ChevronDown, CircleQuestionMark, RefreshCw, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/brand";
import type { T } from "./ui";

/** A line that unfolds its answer below itself. */
export function Unfold({ title, children, look = "" }: { title: ReactNode; children: ReactNode; look?: string }) {
  return (
    <details className={"unfold " + look}>
      <summary>
        <span>{title}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** Our own drawing: MetaTrader 5 on a laptop, a lock, the P&L calendar. The mark of MetaTrader is not used, only its name. */
export function ConnectArt({ t }: { t: T }) {
  const bars = [12, 19, 15, 27, 34];
  return (
    <svg className="mt5art" viewBox="0 0 480 216" role="img" aria-label={t("MetaTrader 5 ភ្ជាប់ដោយសុវត្ថិភាពទៅប្រតិទិន P&L", "MetaTrader 5, a secure connection, the P&L calendar")} fill="none">
      {/* laptop */}
      <rect x="38" y="52" width="152" height="104" rx="9" className="art-dark" />
      <rect x="45" y="59" width="138" height="90" rx="4" className="art-card" />
      <path d="M22 156h184l-7 10a6 6 0 0 1-5 3H34a6 6 0 0 1-5-3z" className="art-base" />
      <path d="M96 156h36a5 5 0 0 1-5 4h-26a5 5 0 0 1-5-4z" className="art-notch" />
      {/* candles above the name */}
      {[
        [76, 84, 16, 1],
        [92, 78, 18, 1],
        [108, 82, 14, 0],
        [124, 73, 18, 1],
        [140, 67, 17, 1],
      ].map(([x, y, h, up]) => (
        <g key={x} className={up ? "art-up" : "art-down"}>
          <path d={`M${x + 4} ${y - 5}v${h + 10}`} strokeWidth="1.6" stroke="currentColor" />
          <rect x={x} y={y} width="8" height={h} rx="1.5" fill="currentColor" />
        </g>
      ))}
      <text x="114" y="132" textAnchor="middle" className="art-name">
        MetaTrader 5
      </text>
      {/* the way between them */}
      <path d="M206 108h20M286 108h20" className="art-way" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 9" />
      <circle cx="256" cy="108" r="24" className="art-accent" />
      <rect x="246" y="105" width="20" height="15" rx="3" className="art-on" />
      <path d="M250 105v-5a6 6 0 0 1 12 0v5" className="art-lock" strokeWidth="3" />
      {/* calendar with a chart */}
      <rect x="318" y="50" width="130" height="122" rx="12" className="art-card art-edge" />
      <path d="M318 76V62a12 12 0 0 1 12-12h106a12 12 0 0 1 12 12v14z" className="art-accent" />
      <path d="M350 42v16M416 42v16" className="art-ring" strokeWidth="6" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={332 + i * 27} y="87" width="20" height="10" rx="3" className="art-cell" />
      ))}
      {bars.map((h, i) => (
        <rect key={i} x={335 + i * 21} y={158 - h} width="12" height={h} rx="2" className="art-accent" />
      ))}
      <path d="M341 136l21-9 21 5 21-14 21-10" className="art-line" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** What a member gets from connecting. */
export function Benefits({ t }: { t: T }) {
  const rows = [
    [ChartColumn, t("មើល P&L របស់អ្នក", "View your P&L"), t("តាមដានលទ្ធផលតាមប្រតិទិន P&L ដែលងាយមើល។", "Track your performance with a clear P&L calendar.")],
    [RefreshCw, t("ធ្វើសមកាលកម្មប្រវត្តិជួញដូរ", "Sync trade history"), t("ទាញប្រវត្តិជួញដូររបស់អ្នកពី MT5។", "Import your trade history from MT5.")],
    [ShieldCheck, t("ចូលមើលតែប៉ុណ្ណោះ (Investor)", "Investor access only"), t("វិភាគគណនីរបស់អ្នក ដោយមិនដាក់ការជួញដូរ។", "Analyze your account without placing trades.")],
  ] as const;
  return (
    <ul className="mt5gains">
      {rows.map(([Icon, title, text]) => (
        <li key={title}>
          <i aria-hidden="true">
            <Icon size={24} />
          </i>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** What the connection may do, what happens with the password, how long it lasts, how it syncs and how it ends. */
export function HowItWorks({ t }: { t: T }) {
  const facts: [string, string][] = [
    [t("អ្វីដែលវាអាន", "What it reads"), t("លេខគណនី រូបិយប័ណ្ណ Balance, Equity និងប្រវត្តិជួញដូរ។", "Account number, currency, balance, equity and trade history.")],
    [
      t("អ្វីដែលវាមិនអាចធ្វើ", "What it cannot do"),
      t("បើក កែ ឬបិទការជួញដូរ ដាក់ ឬដកប្រាក់។ លេខសម្ងាត់ដែលអាចជួញដូរបាន ត្រូវបានបដិសេធ។", "Open, change or close trades, deposit or withdraw. A password that allows trading is refused."),
    ],
    [
      t("លេខសម្ងាត់", "Your password"),
      t(
        "ត្រូវបានអ៊ិនគ្រីបក្នុង Browser នេះ ហើយមានតែម៉ាស៊ីន MT5 របស់ម្ចាស់គេហទំព័រទេដែលបើកបាន ដើម្បីចូលម្ដង។ គេហទំព័រមិនរក្សាទុកវាទេ។",
        "Encrypted in this browser. Only the site owner's MT5 server can open it, for one sign-in. The website does not store it.",
      ),
    ],
    [
      t("រយៈពេល", "How long it lasts"),
      t("យូរបំផុត 8 ម៉ោង ហើយអាចចប់មុននេះ។ បន្ទាប់មក សូមភ្ជាប់ម្ដងទៀតដោយបញ្ចូលលេខសម្ងាត់ម្ដងទៀត។", "Up to 8 hours, and it can end earlier. Then reconnect by entering the password again."),
    ],
    [
      t("សមកាលកម្ម", "Sync"),
      t("ខណៈពេលភ្ជាប់៖ ប្រហែលរៀងរាល់ 15 នាទីពេលអ្នកកំពុងប្រើ និងប្រហែលរៀងរាល់ម៉ោងពេលមិនប្រើ។", "While connected: about every 15 minutes when you are using it, about every hour when you are not."),
    ],
    [
      t("ការផ្ដាច់", "Ending it"),
      t("«ផ្ដាច់» បញ្ចប់ការភ្ជាប់ តែរក្សាប្រវត្តិ។ «លុប» លុបប្រវត្តិពីគេហទំព័រនេះដែរ។ គណនីនៅ Broker មិនប៉ះពាល់ទេ។", "Disconnect ends the session and keeps the history. Remove also deletes the history from this website. The account at the broker is not affected."),
    ],
  ];
  return (
    <dl className="mt5facts">
      {facts.map(([name, text]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function FindPassword({ t }: { t: T }) {
  return (
    <>
      <p>
        {t(
          "សូមមើលសារដែលអ្នកទទួលបានពេលបើកគណនី។ វាអាចមាន Investor Password (អានតែប៉ុណ្ណោះ)។",
          "Look in the message you got when the account was opened. It may list an investor (read-only) password.",
        )}
      </p>
      <p>
        {t("បើមិនមាន អ្នកអាចកំណត់ថ្មីក្នុង MetaTrader 5 លើកុំព្យូទ័រ៖", "If it does not, you can set a new one in MetaTrader 5 on a computer:")} <b>Tools › Options › Server › Change › Change investor (read-only) password</b>
        {t("។", ".")}
      </p>
      <p>{t("MT5 នឹងសួរ Trading Password នៅទីនោះ។ កុំបញ្ចូលលេខនោះនៅលើគេហទំព័រនេះ។", "MT5 asks for your trading password there. Never enter that one on this website.")}</p>
    </>
  );
}

/** The usual questions. Short, and nothing that has not been checked. */
export function Help({ t, title }: { t: T; title?: string }) {
  const asked: [string, ReactNode][] = [
    [
      t("លេខគណនី MT5 របស់ខ្ញុំនៅឯណា?", "Where is my MT5 account number?"),
      t(
        "វាជាលេខនៅក្បែរឈ្មោះគណនីរបស់អ្នក ក្នុងបញ្ជីគណនីនៃកម្មវិធី MT5 ហើយក៏មានក្នុងសារពេលបើកគណនីដែរ។ វាមានតែលេខប៉ុណ្ណោះ។",
        "It is the number beside your account in the account list of the MT5 app, and in the message you got when the account was opened. It has digits only.",
      ),
    ],
    [
      t("Investor Password ជាអ្វី?", "What is an investor password?"),
      t(
        "ជាលេខសម្ងាត់ទីពីររបស់គណនី MT5 ដដែល។ វាបង្ហាញគណនី និងប្រវត្តិ ប៉ុន្តែមិនអាចជួញដូរបានទេ។",
        "A second password of the same MT5 account. It shows the account and its history, but it cannot trade.",
      ),
    ],
    [
      t("ធ្វើដូចម្ដេចដើម្បីជ្រើស Server ត្រឹមត្រូវ?", "How do I select the right server?"),
      t(
        "ជ្រើសឈ្មោះដែលដូចគ្នាបេះបិទនឹងឈ្មោះដែល MT5 បង្ហាញក្បែរគណនីរបស់អ្នក។ បើគ្មានក្នុងបញ្ជី មានន័យថា Server នោះមិនទាន់គាំទ្រនៅទីនេះទេ។",
        "Choose the name that is exactly the one MT5 shows beside your account. If it is not in the list, that server is not supported here yet.",
      ),
    ],
    [
      t("ហេតុអ្វីគណនីរបស់ខ្ញុំភ្ជាប់មិនបាន?", "Why is my account not connecting?"),
      <ul key="why">
        <li>{t("លេខគណនី Server ឬ Investor Password មិនត្រូវ។", "The account number, server or investor password is wrong.")}</li>
        <li>{t("ក្នុងពេលសាកល្បង Admin ត្រូវអនុម័តគណនីជាមុនសិន។", "During the pilot, the administrator has to approve the account first.")}</li>
        <li>{t("ព្យាយាមខុសច្រើនដង៖ សូមរង់ចាំ រហូតដល់មួយម៉ោង។", "Too many wrong tries: wait, up to one hour.")}</li>
        <li>{t("ម៉ាស៊ីន MT5 របស់គេហទំព័រកំពុងរវល់ ឬមិនឆ្លើយតប៖ សូមព្យាយាមពេលក្រោយ។", "The site's MT5 server is busy or not answering: try again later.")}</li>
      </ul>,
    ],
    [
      t("Real និង Demo ខុសគ្នាដូចម្ដេច?", "What is the difference between Real and Demo?"),
      t(
        "គណនី Real មានលុយពិត។ គណនី Demo មានលុយសម្រាប់ហាត់។ ពួកវាប្រើ Server ផ្សេងគ្នា ហើយតួលេខមិនត្រូវបានលាយគ្នានៅទីនេះទេ។",
        "A real account holds real money, a demo account practice money. They use different servers, and their figures are never mixed here.",
      ),
    ],
    [
      t(`តើ ${BRAND} អាចដាក់ការជួញដូរបានទេ?`, `Can ${BRAND} place trades?`),
      t("ទេ។ គេហទំព័រនេះគ្មានមុខងារដាក់ការជួញដូរទេ ហើយបដិសេធលេខសម្ងាត់ដែលអាចជួញដូរបាន។", "No. This website has no function that places trades, and it refuses a password that allows trading."),
    ],
  ];
  return (
    <Unfold
      look="mt5help"
      title={
        <>
          <CircleQuestionMark size={22} aria-hidden="true" />
          {title ?? t("ត្រូវការជំនួយក្នុងការភ្ជាប់?", "Need help connecting?")}
        </>
      }
    >
      {asked.map(([question, answer]) => (
        <Unfold key={question} title={question}>
          {typeof answer === "string" ? <p>{answer}</p> : answer}
        </Unfold>
      ))}
      <p className="never">
        <ShieldCheck size={18} aria-hidden="true" />
        {t("កុំផ្ញើលេខសម្ងាត់របស់អ្នកទៅនរណាម្នាក់ ទោះជាផ្នែកជំនួយ ឬ Admin ក៏ដោយ។", "Never send your password to anyone, not even to support or an administrator.")}
      </p>
    </Unfold>
  );
}
