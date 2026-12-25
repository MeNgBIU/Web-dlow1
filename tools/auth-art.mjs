// Draws public/art/auth-chart.svg, the picture on the sign-in and register pages, and public/art/auth-candles.svg, the same candles without
// colour: on phones they are a mask, so each theme gives them its own. Run: node tools/auth-art.mjs
// Traced from the owner's reference picture (2026-12-23). Decoration only: no prices, no names, no figures.
import { writeFileSync } from "node:fs";
import path from "node:path";

// middle, width of the body, top of the wick, body from, body to, foot of the wick, how strong
const CANDLES = [
  [47, 36, 904, 950, 1048, 1102, 0.5], [117, 38, 916, 957, 1000, 1052, 0.62], [185, 40, 822, 869, 955, 1004, 0.8], [253, 40, 736, 799, 892, 936],
  [316, 40, 612, 733, 815, 854], [383, 40, 649, 713, 768, 811], [456, 40, 725, 762, 808, 885, 0.85], [531, 40, 709, 751, 833, 896],
  [597, 42, 590, 652, 764, 808], [660, 40, 438, 584, 664, 708], [727, 40, 507, 553, 607, 647], [792, 40, 530, 586, 631, 683],
  [857, 40, 554, 595, 674, 726], [927, 38, 571, 625, 664, 727], [1003, 50, 377, 471, 642, 690], [1081, 50, 208, 302, 482, 541],
  [1160, 46, 122, 235, 324, 407], [1232, 36, 226, 265, 295, 336, 0.85], [1299, 40, 185, 227, 310, 374], [1358, 40, 32, 103, 227, 276], [1425, 36, 10, 113, 163, 222, 0.6],
];
const MAIN = "M0 1217C122 1112 252 1002 422 954S672 907 792 862S1002 752 1122 642S1362 402 1488 344";
const LOWER = "M0 1356C170 1352 330 1318 492 1275S790 1172 952 1122S1290 1046 1488 1022";
// Lines going away from the viewer, and the ones that cross them; the last figure is how strong each one is.
const AWAY = [["M1250 1452Q1322 1070 1386 640", 0.75], ["M1000 1452L1142 1074Q1208 900 1284 668", 0.75], ["M764 1452L952 1122Q1050 950 1132 790", 0.8], ["M546 1452L732 1195Q846 1040 962 892", 0.7], ["M340 1452L492 1277Q690 1060 830 925", 0.55], ["M160 1452L292 1322Q500 1118 660 985", 0.4], ["M16 1424L242 1237Q360 1140 430 1092", 0.25]];
const ACROSS = [["M1060 792Q1280 728 1488 702", 0.18], ["M960 892Q1240 806 1488 780", 0.34], ["M680 1034Q1080 916 1488 878", 0.4], ["M440 1136Q940 1006 1488 944", 0.36], ["M230 1240Q620 1168 940 1096", 0.26], ["M560 1284Q1000 1186 1488 1152", 0.42], ["M250 1410Q800 1322 1488 1294", 0.42]];
const FAN = [0, 1, 2, 3, 4, 5].map((i) => `M${10 + i * 6} ${596 + i * 24}Q${210 + i * 12} ${400 + i * 50} ${440 + i * 22} ${336 + i * 48}`);

const candle = ([x, w, top, from, to, foot, o]) => `<path d="M${x - 3} ${top}h6V${from}h${w / 2 - 3}V${to}h-${w / 2 - 3}V${foot}h-6V${to}h-${w / 2 - 3}V${from}h${w / 2 - 3}z"${o ? ` opacity="${o}"` : ""}/>`;
const lines = (list) => list.map(([d, o]) => `<path d="${d}" opacity="${o}"/>`).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1488 1452" fill="none">
<defs>
<linearGradient id="a" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#19e6da" stop-opacity=".35"/><stop offset=".4" stop-color="#19e6da" stop-opacity=".85"/><stop offset=".6" stop-color="#1ff5ea"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#19c9c0" stop-opacity=".2"/><stop offset=".45" stop-color="#1ff0e4"/><stop offset="1" stop-color="#1ff0e4" stop-opacity=".75"/></linearGradient>
<linearGradient id="c" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#19c9c0" stop-opacity=".75"/><stop offset=".55" stop-color="#19c9c0" stop-opacity=".45"/><stop offset="1" stop-color="#19c9c0" stop-opacity="0"/></linearGradient>
<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1fd6d0" stop-opacity="0"/><stop offset=".45" stop-color="#1fd6d0"/><stop offset=".7" stop-color="#1fd6d0"/><stop offset="1" stop-color="#1fd6d0" stop-opacity=".45"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#1fd6d0" stop-opacity="0"/><stop offset=".5" stop-color="#1fd6d0"/><stop offset="1" stop-color="#1fd6d0" stop-opacity=".8"/></linearGradient>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#0a8f9c" stop-opacity="0"/><stop offset=".35" stop-color="#0a8f9c" stop-opacity=".45"/><stop offset="1" stop-color="#0a8f9c"/></linearGradient>
<radialGradient id="e" cx="1180" cy="860" r="860" gradientUnits="userSpaceOnUse"><stop stop-color="#0a8f9c" stop-opacity=".5"/><stop offset=".5" stop-color="#077283" stop-opacity=".3"/><stop offset="1" stop-color="#04495c" stop-opacity="0"/></radialGradient>
<clipPath id="m"><path d="${MAIN}V1452H0z"/></clipPath>
<filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="26"/></filter>
<filter id="u" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="70"/></filter>
<filter id="t" x="-5%" y="-10%" width="110%" height="120%"><feGaussianBlur stdDeviation="14"/></filter>
<g id="k">${CANDLES.map(candle).join("")}</g>
</defs>
<path d="${MAIN}V1452H0z" fill="url(#e)"/>
<g clip-path="url(#m)"><path d="${MAIN}" stroke="url(#g)" stroke-width="230" filter="url(#u)" opacity=".8"/></g>
<g stroke="#19c9c0" stroke-width="3">${FAN.map((d) => `<path d="${d}" opacity=".12"/>`).join("")}</g>
<path d="M0 554C122 432 292 260 524 260C660 260 790 312 884 354" stroke="url(#c)" stroke-width="4"/>
<g stroke-width="4"><g stroke="url(#d)">${lines(AWAY)}</g><g stroke="url(#f)">${lines(ACROSS)}</g></g>
<path d="${LOWER}" stroke="url(#b)" stroke-width="6"/>
<path d="${MAIN}" stroke="url(#a)" stroke-width="18" filter="url(#t)" opacity=".55"/>
<path d="${MAIN}" stroke="url(#a)" stroke-width="7"/>
<use href="#k" fill="#0fd9cf" filter="url(#s)" opacity=".55"/>
<use href="#k" fill="#1cf2e6"/>
</svg>
`;
writeFileSync(path.join(import.meta.dirname, "../public/art/auth-chart.svg"), svg);
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1488 1250" fill="none">${CANDLES.map(candle).join("").replaceAll("/>", ' fill="#000"/>')}<path d="${MAIN}" stroke="#000" stroke-width="6" opacity=".7"/></svg>\n`;
writeFileSync(path.join(import.meta.dirname, "../public/art/auth-candles.svg"), mask);
