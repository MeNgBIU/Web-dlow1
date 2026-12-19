// Original theme-aware 490 × 248 broker illustration (bank, Angkor emblem, coins, skyline, candles).
// Colours come from --b-* variables in app/brokers.css so the art follows the theme.
export default function BrokerArt() {
  const candles: [number, number, number][] = [
    [38, 134, 21],
    [61, 109, 17],
    [85, 123, 22],
    [109, 89, 25],
    [133, 99, 14],
    [347, 93, 30],
    [372, 77, 16],
    [397, 51, 23],
    [422, 63, 19],
    [447, 43, 20],
  ];
  return (
    <svg viewBox="0 0 490 248" className="brokerArt" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="b-face" x2="1" y2="1">
          <stop stopColor="var(--b-high)" />
          <stop offset="1" stopColor="var(--b-solid)" />
        </linearGradient>
        <linearGradient id="b-white" x2="1" y2=".27">
          <stop stopColor="#f8fcff" />
          <stop offset=".47" stopColor="#fff" />
          <stop offset=".76" stopColor="#e3efff" />
          <stop offset="1" stopColor="#a8c8ff" />
        </linearGradient>
        <linearGradient id="b-gold" x2="1" y2=".5">
          <stop stopColor="#ffda6a" />
          <stop offset=".42" stopColor="#fff2ac" />
          <stop offset=".44" stopColor="#ffdb6a" />
          <stop offset="1" stopColor="#ffb035" />
        </linearGradient>
        <linearGradient id="b-edge">
          <stop stopColor="#e99515" />
          <stop offset=".2" stopColor="#ffcb5c" />
          <stop offset=".35" stopColor="#ffedb0" />
          <stop offset=".65" stopColor="#ffbe39" />
          <stop offset="1" stopColor="#e38215" />
        </linearGradient>
        <linearGradient id="b-city" x2="0" y2="1">
          <stop stopColor="var(--b-high)" stopOpacity=".24" />
          <stop offset="1" stopColor="var(--b-high)" stopOpacity=".035" />
        </linearGradient>
        <radialGradient id="b-shade">
          <stop stopColor="var(--b-solid)" stopOpacity=".32" />
          <stop offset="1" stopColor="var(--b-solid)" stopOpacity="0" />
        </radialGradient>
        <g id="b-column">
          <rect x="-10" y="1" width="20" height="75" rx="3" fill="url(#b-white)" />
          <path d="M-5 9v58M0 9v58M5 9v58" stroke="#99bffa" opacity=".5" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="-13" y="0" width="26" height="6" rx="2" fill="url(#b-white)" />
          <rect x="-13" y="72" width="26" height="7" rx="2" fill="url(#b-white)" />
        </g>
        <g id="b-coin">
          <path d="M-30 0v7c0 11 60 11 60 0V0" fill="url(#b-edge)" stroke="#df9224" strokeWidth=".7" />
          <ellipse rx="30" ry="8" fill="url(#b-gold)" stroke="#ffeb9b" strokeWidth="1.2" />
          <ellipse rx="24" ry="5.4" stroke="#f1a729" />
        </g>
      </defs>
      <circle cx="265" cy="134" r="119" fill="var(--b-high)" opacity=".085" />
      <g stroke="var(--b-high)" strokeOpacity=".23" strokeDasharray="3 6">
        <circle cx="265" cy="139" r="137" />
        <path d="M22 74h431M2 136h480M82 26v180M405 20v178" />
      </g>
      <path
        fill="url(#b-city)"
        d="M8 207v-32h26v-30h14v-20h26v39h10V89l23-13v56h18V98h36v106h167V99h14V68l20-15v77h14V84h20v52h13v-25h31v58h17v-21h10v59z"
      />
      <g stroke="var(--b-mid)" opacity=".65">
        {candles.map(([x, y, h], i) => (
          <g key={x} opacity={i % 3 == 1 ? 0.64 : 1}>
            <path d={"M" + x + " " + (y - 10) + "v" + (h + 20)} strokeWidth="1.6" />
            <rect x={x - 5} y={y} width="10" height={h} rx="1.4" fill={i % 3 == 1 ? "var(--b-light)" : "var(--b-mid)"} />
          </g>
        ))}
      </g>
      <ellipse cx="243" cy="216" rx="219" ry="23" fill="url(#b-shade)" />
      <path d="M142 95h184v90H142z" fill="url(#b-face)" />
      <path d="M151 98h166v12H151z" fill="var(--b-deep)" opacity=".45" />
      {[166, 212, 258, 304].map((x) => (
        <use key={x} href="#b-column" x={x} y="104" />
      ))}
      <rect x="135" y="181" width="199" height="9" rx="3" fill="url(#b-white)" />
      <rect x="124" y="189" width="220" height="11" rx="3" fill="var(--b-mid)" />
      <rect x="118" y="198" width="232" height="12" rx="4" fill="url(#b-face)" />
      <path d="M140 181h187m-191-82h196" stroke="#f9fbff" strokeWidth="2" />
      <path d="m130 90 99-55q5-3 10 0l100 55q4 3 2 10H128q-2-7 2-10" fill="url(#b-face)" stroke="var(--b-deep)" strokeWidth="2" />
      <path d="m146 88 88-47 88 47z" fill="var(--b-deep)" fillOpacity=".55" stroke="var(--b-light)" strokeWidth="2" />
      <path d="M132 94h204" stroke="var(--b-light)" strokeWidth="2" opacity=".8" />
      <g transform="translate(212 48) scale(.78)" fill="white">
        <path d="m28 7 2 6h-1l3 4h-2l4 5h-2l3 6-1 2v10h-4v-6l-2-3-2 3v6h-4V30l-1-2 3-6h-2l4-5h-2l3-4h-1zM15 18l2 5h-1l2 4h-1l3 5v8h-4v-5l-1-1-1 1v5h-3v-7l-1-1 3-5h-1l2-4h-1zm26 0 2 5h-1l2 4h-1l3 5v8h-4v-5l-1-1-1 1v5h-3v-7l-1-1 3-5h-1l2-4h-1z" />
        <rect x="10" y="43" width="36" height="2" rx="1" />
      </g>
      {[205, 197, 189, 181].map((y) => (
        <use key={y} href="#b-coin" x="340" y={y} />
      ))}
      {[212, 204].map((y) => (
        <use key={y} href="#b-coin" x="386" y={y} />
      ))}
      <g transform="rotate(-11 128 184)">
        <circle cx="131" cy="185" r="34" fill="#e88719" />
        <circle cx="126" cy="183" r="34" fill="url(#b-gold)" stroke="#fff5c7" strokeWidth="2" />
        <circle cx="126" cy="183" r="27" stroke="#efa735" strokeWidth="2" />
        <path d="M136 171c-4-6-19-6-19 3 0 10 20 5 20 16 0 9-17 10-22 3m11-30v40" stroke="#d98317" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path stroke="var(--b-mid)" strokeWidth="2.8" strokeLinecap="round" d="M143 43h14m-7-7v14m215-27h9m-4.5-4.5v9m57 150h11m-5.5-5.5v11" />
      <path stroke="white" strokeWidth="3" strokeLinecap="round" d="M89 165h12m-6-6v12m277-42h16m-8-8v16" />
    </svg>
  );
}
