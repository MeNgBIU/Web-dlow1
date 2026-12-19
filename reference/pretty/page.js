import { r as e } from "./rolldown-runtime-C60lm6uB.js";
import { i as t, r as n } from "./framework-D_rUT4EX.js";
var r = (...e) =>
    e
      .filter((e, t, n) => !!e && e.trim() !== `` && n.indexOf(e) === t)
      .join(` `)
      .trim(),
  i = (e) => e.replace(/([a-z0-9])([A-Z])/g, `$1-$2`).toLowerCase(),
  a = (e) =>
    e.replace(/^([A-Z])|[\s-_]+(\w)/g, (e, t, n) =>
      n ? n.toUpperCase() : t.toLowerCase(),
    ),
  o = (e) => {
    let t = a(e);
    return t.charAt(0).toUpperCase() + t.slice(1);
  },
  s = {
    xmlns: `http://www.w3.org/2000/svg`,
    width: 24,
    height: 24,
    viewBox: `0 0 24 24`,
    fill: `none`,
    stroke: `currentColor`,
    strokeWidth: 2,
    strokeLinecap: `round`,
    strokeLinejoin: `round`,
  },
  c = (e) => {
    for (let t in e)
      if (t.startsWith(`aria-`) || t === `role` || t === `title`) return !0;
    return !1;
  },
  l = e(t(), 1),
  u = (0, l.createContext)({}),
  d = () => (0, l.useContext)(u),
  f = (0, l.forwardRef)(
    (
      {
        color: e,
        size: t,
        strokeWidth: n,
        absoluteStrokeWidth: i,
        className: a = ``,
        children: o,
        iconNode: u,
        ...f
      },
      p,
    ) => {
      let {
          size: m = 24,
          strokeWidth: h = 2,
          absoluteStrokeWidth: g = !1,
          color: _ = `currentColor`,
          className: v = ``,
        } = d() ?? {},
        y = (i ?? g) ? (Number(n ?? h) * 24) / Number(t ?? m) : (n ?? h);
      return (0, l.createElement)(
        `svg`,
        {
          ref: p,
          ...s,
          width: t ?? m ?? s.width,
          height: t ?? m ?? s.height,
          stroke: e ?? _,
          strokeWidth: y,
          className: r(`lucide`, v, a),
          ...(!o && !c(f) && { "aria-hidden": `true` }),
          ...f,
        },
        [
          ...u.map(([e, t]) => (0, l.createElement)(e, t)),
          ...(Array.isArray(o) ? o : [o]),
        ],
      );
    },
  ),
  p = (e, t) => {
    let n = (0, l.forwardRef)(({ className: n, ...a }, s) =>
      (0, l.createElement)(f, {
        ref: s,
        iconNode: t,
        className: r(`lucide-${i(o(e))}`, `lucide-${e}`, n),
        ...a,
      }),
    );
    return ((n.displayName = o(e)), n);
  },
  m = p(`book-open`, [
    [`path`, { d: `M12 5v16`, key: `1f6ucr` }],
    [
      `path`,
      {
        d: `M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z`,
        key: `1fyvmf`,
      },
    ],
  ]),
  h = p(`book-user`, [
    [`path`, { d: `M15 13a3 3 0 1 0-6 0`, key: `10j68g` }],
    [
      `path`,
      {
        d: `M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20`,
        key: `k3hazp`,
      },
    ],
    [`circle`, { cx: `12`, cy: `8`, r: `2`, key: `1822b1` }],
  ]),
  g = p(`brush`, [
    [`path`, { d: `m11 10 3 3`, key: `fzmg1i` }],
    [
      `path`,
      {
        d: `M6.5 21A3.5 3.5 0 1 0 3 17.5a2.62 2.62 0 0 1-.708 1.792A1 1 0 0 0 3 21z`,
        key: `p4q2r7`,
      },
    ],
    [
      `path`,
      {
        d: `M9.969 17.031 21.378 5.624a1 1 0 0 0-3.002-3.002L6.967 14.031`,
        key: `wy6l02`,
      },
    ],
  ]),
  _ = p(`building-2`, [
    [`path`, { d: `M10 12h4`, key: `a56b0p` }],
    [`path`, { d: `M10 8h4`, key: `1sr2af` }],
    [`path`, { d: `M14 21v-3a2 2 0 0 0-4 0v3`, key: `1rgiei` }],
    [
      `path`,
      {
        d: `M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2`,
        key: `secmi2`,
      },
    ],
    [`path`, { d: `M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16`, key: `16ra0t` }],
  ]),
  v = p(`calendar-days`, [
    [`path`, { d: `M8 2v3`, key: `1ioesn` }],
    [`path`, { d: `M16 2v3`, key: `otl347` }],
    [
      `rect`,
      { x: `3`, y: `3`, width: `18`, height: `18`, rx: `2`, key: `h1oib` },
    ],
    [`path`, { d: `M3 9h18`, key: `1pudct` }],
    [`path`, { d: `M8 13h.01`, key: `1sbv64` }],
    [`path`, { d: `M12 13h.01`, key: `y0uutt` }],
    [`path`, { d: `M16 13h.01`, key: `wip0gl` }],
    [`path`, { d: `M8 17h.01`, key: `p3bg7i` }],
    [`path`, { d: `M12 17h.01`, key: `p32p05` }],
    [`path`, { d: `M16 17h.01`, key: `ql8jdd` }],
  ]),
  y = p(`camera`, [
    [
      `path`,
      {
        d: `M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z`,
        key: `18u6gg`,
      },
    ],
    [`circle`, { cx: `12`, cy: `13`, r: `3`, key: `1vg3eu` }],
  ]),
  b = p(`chart-area`, [
    [`path`, { d: `M3 3v16a2 2 0 0 0 2 2h16`, key: `c24i48` }],
    [
      `path`,
      {
        d: `M7 11.207a.5.5 0 0 1 .146-.353l2-2a.5.5 0 0 1 .708 0l3.292 3.292a.5.5 0 0 0 .708 0l4.292-4.292a.5.5 0 0 1 .854.353V16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z`,
        key: `q0gr47`,
      },
    ],
  ]),
  x = p(`chart-candlestick`, [
    [`path`, { d: `M9 5v4`, key: `14uxtq` }],
    [
      `rect`,
      { width: `4`, height: `6`, x: `7`, y: `9`, rx: `1`, key: `f4fvz0` },
    ],
    [`path`, { d: `M9 15v2`, key: `r5rk32` }],
    [`path`, { d: `M17 3v2`, key: `1l2re6` }],
    [
      `rect`,
      { width: `4`, height: `8`, x: `15`, y: `5`, rx: `1`, key: `z38je5` },
    ],
    [`path`, { d: `M17 13v3`, key: `5l0wba` }],
    [`path`, { d: `M3 3v16a2 2 0 0 0 2 2h16`, key: `c24i48` }],
  ]),
  S = p(`chart-no-axes-combined`, [
    [`path`, { d: `M12 16v5`, key: `zza2cw` }],
    [`path`, { d: `M16 14.639V21`, key: `1s85h0` }],
    [`path`, { d: `M20 10.656V21`, key: `q45596` }],
    [
      `path`,
      {
        d: `m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15`,
        key: `1fw8x9`,
      },
    ],
    [`path`, { d: `M4 18.463V21`, key: `1otddq` }],
    [`path`, { d: `M8 14.656V21`, key: `1t2idw` }],
  ]),
  C = p(`check`, [[`path`, { d: `M20 6 9 17l-5-5`, key: `1gmf2c` }]]),
  w = p(`chevron-down`, [[`path`, { d: `m6 9 6 6 6-6`, key: `qrunsl` }]]),
  T = p(`chevron-left`, [[`path`, { d: `m15 18-6-6 6-6`, key: `1wnfg3` }]]),
  E = p(`chevron-right`, [[`path`, { d: `m9 18 6-6-6-6`, key: `mthhwq` }]]),
  D = p(`chevrons-up-down`, [
    [`path`, { d: `m7 15 5 5 5-5`, key: `1hf1tw` }],
    [`path`, { d: `m7 9 5-5 5 5`, key: `sgt6xg` }],
  ]),
  O = p(`circle-check`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `m9 12 2 2 4-4`, key: `dzmm74` }],
  ]),
  k = p(`circle-question-mark`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3`, key: `1u773s` }],
    [`path`, { d: `M12 17h.01`, key: `p32p05` }],
  ]),
  A = p(`clock-3`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `M12 6v6h4`, key: `135r8i` }],
  ]),
  j = p(`copy`, [
    [
      `rect`,
      {
        width: `14`,
        height: `14`,
        x: `8`,
        y: `8`,
        rx: `2`,
        ry: `2`,
        key: `17jyea`,
      },
    ],
    [
      `path`,
      {
        d: `M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2`,
        key: `zix9uf`,
      },
    ],
  ]),
  M = p(`download`, [
    [`path`, { d: `M12 15V3`, key: `m9g1x1` }],
    [`path`, { d: `M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4`, key: `ih7n3h` }],
    [`path`, { d: `m7 10 5 5 5-5`, key: `brsn70` }],
  ]),
  N = p(`earth`, [
    [`path`, { d: `M21.54 15H17a2 2 0 0 0-2 2v4.54`, key: `1djwo0` }],
    [
      `path`,
      {
        d: `M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17`,
        key: `1tzkfa`,
      },
    ],
    [
      `path`,
      {
        d: `M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05`,
        key: `14pb5j`,
      },
    ],
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
  ]),
  P = p(`external-link`, [
    [`path`, { d: `M15 3h6v6`, key: `1q9fwt` }],
    [`path`, { d: `M10 14 21 3`, key: `gplh6r` }],
    [
      `path`,
      {
        d: `M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6`,
        key: `a6xqqp`,
      },
    ],
  ]),
  ee = p(`eye-off`, [
    [
      `path`,
      {
        d: `M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49`,
        key: `ct8e1f`,
      },
    ],
    [`path`, { d: `M14.084 14.158a3 3 0 0 1-4.242-4.242`, key: `151rxh` }],
    [
      `path`,
      {
        d: `M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143`,
        key: `13bj9a`,
      },
    ],
    [`path`, { d: `m2 2 20 20`, key: `1ooewy` }],
  ]),
  te = p(`eye`, [
    [
      `path`,
      {
        d: `M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0`,
        key: `1nclc0`,
      },
    ],
    [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
  ]),
  ne = p(`flask-conical`, [
    [
      `path`,
      {
        d: `M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2`,
        key: `18mbvz`,
      },
    ],
    [`path`, { d: `M6.453 15h11.094`, key: `3shlmq` }],
    [`path`, { d: `M8.5 2h7`, key: `csnxdl` }],
  ]),
  F = p(`graduation-cap`, [
    [
      `path`,
      {
        d: `M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z`,
        key: `j76jl0`,
      },
    ],
    [`path`, { d: `M22 10v6`, key: `1lu8f3` }],
    [`path`, { d: `M6 12.5V16a6 3 0 0 0 12 0v-3.5`, key: `1r8lef` }],
  ]),
  I = p(`info`, [
    [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
    [`path`, { d: `M12 16v-4`, key: `1dtifu` }],
    [`path`, { d: `M12 8h.01`, key: `e9boi3` }],
  ]),
  re = p(`landmark`, [
    [`path`, { d: `M10 18v-7`, key: `wt116b` }],
    [
      `path`,
      {
        d: `M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z`,
        key: `yxxwt6`,
      },
    ],
    [`path`, { d: `M14 18v-7`, key: `vav6t3` }],
    [`path`, { d: `M18 18v-7`, key: `aexdmj` }],
    [`path`, { d: `M3 22h18`, key: `8prr45` }],
    [`path`, { d: `M6 18v-7`, key: `1ivflk` }],
  ]),
  L = p(`leaf`, [
    [
      `path`,
      {
        d: `M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z`,
        key: `nnexq3`,
      },
    ],
    [
      `path`,
      { d: `M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12`, key: `mt58a7` },
    ],
  ]),
  ie = p(`link-2`, [
    [`path`, { d: `M9 17H7A5 5 0 0 1 7 7h2`, key: `8i5ue5` }],
    [`path`, { d: `M15 7h2a5 5 0 1 1 0 10h-2`, key: `1b9ql8` }],
    [`line`, { x1: `8`, x2: `16`, y1: `12`, y2: `12`, key: `1jonct` }],
  ]),
  ae = p(`lock-keyhole`, [
    [`circle`, { cx: `12`, cy: `16`, r: `1`, key: `1au0dj` }],
    [
      `rect`,
      { x: `3`, y: `10`, width: `18`, height: `12`, rx: `2`, key: `6s8ecr` },
    ],
    [`path`, { d: `M7 10V7a5 5 0 0 1 10 0v3`, key: `1pqi11` }],
  ]),
  R = p(`lock-open`, [
    [
      `rect`,
      {
        width: `18`,
        height: `11`,
        x: `3`,
        y: `11`,
        rx: `2`,
        ry: `2`,
        key: `1w4ew1`,
      },
    ],
    [`path`, { d: `M7 11V7a5 5 0 0 1 9.9-1`, key: `1mm8w8` }],
  ]),
  oe = p(`lock`, [
    [
      `rect`,
      {
        width: `18`,
        height: `11`,
        x: `3`,
        y: `11`,
        rx: `2`,
        ry: `2`,
        key: `1w4ew1`,
      },
    ],
    [`path`, { d: `M7 11V7a5 5 0 0 1 10 0v4`, key: `fwvmzm` }],
  ]),
  z = p(`magnet`, [
    [`path`, { d: `m12 15 4 4`, key: `lnac28` }],
    [
      `path`,
      {
        d: `M2.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.029-6.029a1 1 0 1 1 3 3l-6.029 6.029a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l6.365-6.367A1 1 0 0 0 8.716 4.282z`,
        key: `nlhkjb`,
      },
    ],
    [`path`, { d: `m5 8 4 4`, key: `j6kj7e` }],
  ]),
  B = p(`maximize`, [
    [`path`, { d: `M8 3H5a2 2 0 0 0-2 2v3`, key: `1dcmit` }],
    [`path`, { d: `M21 8V5a2 2 0 0 0-2-2h-3`, key: `1e4gt3` }],
    [`path`, { d: `M3 16v3a2 2 0 0 0 2 2h3`, key: `wsl5sc` }],
    [`path`, { d: `M16 21h3a2 2 0 0 0 2-2v-3`, key: `18trek` }],
  ]),
  se = p(`minimize`, [
    [`path`, { d: `M8 3v3a2 2 0 0 1-2 2H3`, key: `hohbtr` }],
    [`path`, { d: `M21 8h-3a2 2 0 0 1-2-2V3`, key: `5jw1f3` }],
    [`path`, { d: `M3 16h3a2 2 0 0 1 2 2v3`, key: `198tvr` }],
    [`path`, { d: `M16 21v-3a2 2 0 0 1 2-2h3`, key: `ph8mxp` }],
  ]),
  ce = p(`monitor`, [
    [
      `rect`,
      { width: `20`, height: `14`, x: `2`, y: `3`, rx: `2`, key: `48i651` },
    ],
    [`line`, { x1: `8`, x2: `16`, y1: `21`, y2: `21`, key: `1svkeh` }],
    [`line`, { x1: `12`, x2: `12`, y1: `17`, y2: `21`, key: `vw1qmm` }],
  ]),
  V = p(`moon`, [
    [
      `path`,
      {
        d: `M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401`,
        key: `kfwtm`,
      },
    ],
  ]),
  le = p(`mouse-pointer-click`, [
    [`path`, { d: `M14 4.1 12 6`, key: `ita8i4` }],
    [`path`, { d: `m5.1 8-2.9-.8`, key: `1go3kf` }],
    [`path`, { d: `m6 12-1.9 2`, key: `mnht97` }],
    [`path`, { d: `M7.2 2.2 8 5.1`, key: `1cfko1` }],
    [
      `path`,
      {
        d: `M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z`,
        key: `s0h3yz`,
      },
    ],
  ]),
  ue = p(`newspaper`, [
    [`path`, { d: `M15 18h-5`, key: `95g1m2` }],
    [`path`, { d: `M18 14h-8`, key: `sponae` }],
    [
      `path`,
      {
        d: `M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2`,
        key: `39pd36`,
      },
    ],
    [
      `rect`,
      { width: `8`, height: `4`, x: `10`, y: `6`, rx: `1`, key: `aywv1n` },
    ],
  ]),
  de = p(`notebook-pen`, [
    [
      `path`,
      {
        d: `M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4`,
        key: `re6nr2`,
      },
    ],
    [`path`, { d: `M2 6h4`, key: `aawbzj` }],
    [`path`, { d: `M2 10h4`, key: `l0bgd4` }],
    [`path`, { d: `M2 14h4`, key: `1gsvsf` }],
    [`path`, { d: `M2 18h4`, key: `1bu2t1` }],
    [
      `path`,
      {
        d: `M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z`,
        key: `pqwjuv`,
      },
    ],
  ]),
  H = p(`palette`, [
    [
      `path`,
      {
        d: `M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z`,
        key: `e79jfc`,
      },
    ],
    [
      `circle`,
      { cx: `13.5`, cy: `6.5`, r: `.5`, fill: `currentColor`, key: `1okk4w` },
    ],
    [
      `circle`,
      { cx: `17.5`, cy: `10.5`, r: `.5`, fill: `currentColor`, key: `f64h9f` },
    ],
    [
      `circle`,
      { cx: `6.5`, cy: `12.5`, r: `.5`, fill: `currentColor`, key: `qy21gx` },
    ],
    [
      `circle`,
      { cx: `8.5`, cy: `7.5`, r: `.5`, fill: `currentColor`, key: `fotxhn` },
    ],
  ]),
  fe = p(`panel-left-close`, [
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` },
    ],
    [`path`, { d: `M9 3v18`, key: `fh3hqa` }],
    [`path`, { d: `m16 15-3-3 3-3`, key: `14y99z` }],
  ]),
  U = p(`panel-left-open`, [
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` },
    ],
    [`path`, { d: `M9 3v18`, key: `fh3hqa` }],
    [`path`, { d: `m14 9 3 3-3 3`, key: `8010ee` }],
  ]),
  W = p(`panel-right-close`, [
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` },
    ],
    [`path`, { d: `M15 3v18`, key: `14nvp0` }],
    [`path`, { d: `m8 9 3 3-3 3`, key: `12hl5m` }],
  ]),
  pe = p(`panel-right`, [
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` },
    ],
    [`path`, { d: `M15 3v18`, key: `14nvp0` }],
  ]),
  me = p(`pencil`, [
    [
      `path`,
      {
        d: `M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z`,
        key: `1a8usu`,
      },
    ],
    [`path`, { d: `m15 5 4 4`, key: `1mk7zo` }],
  ]),
  he = p(`play`, [
    [
      `path`,
      {
        d: `M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z`,
        key: `10ikf1`,
      },
    ],
  ]),
  ge = p(`plug-zap`, [
    [
      `path`,
      {
        d: `M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z`,
        key: `goz73y`,
      },
    ],
    [`path`, { d: `m2 22 3-3`, key: `19mgm9` }],
    [`path`, { d: `M7.5 13.5 10 11`, key: `7xgeeb` }],
    [`path`, { d: `M10.5 16.5 13 14`, key: `10btkg` }],
    [`path`, { d: `m18 3-4 4h6l-4 4`, key: `16psg9` }],
  ]),
  _e = p(`plus`, [
    [`path`, { d: `M5 12h14`, key: `1ays0h` }],
    [`path`, { d: `M12 5v14`, key: `s699le` }],
  ]),
  ve = p(`redo-2`, [
    [`path`, { d: `m15 14 5-5-5-5`, key: `12vg1m` }],
    [
      `path`,
      {
        d: `M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13`,
        key: `6uklza`,
      },
    ],
  ]),
  ye = p(`refresh-cw`, [
    [
      `path`,
      {
        d: `M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8`,
        key: `v9h5vc`,
      },
    ],
    [`path`, { d: `M21 3v5h-5`, key: `1q7to0` }],
    [
      `path`,
      {
        d: `M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16`,
        key: `3uifl3`,
      },
    ],
    [`path`, { d: `M8 16H3v5`, key: `1cv678` }],
  ]),
  be = p(`rotate-ccw`, [
    [
      `path`,
      { d: `M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8`, key: `1357e3` },
    ],
    [`path`, { d: `M3 3v5h5`, key: `1xhq8a` }],
  ]),
  xe = p(`ruler`, [
    [
      `path`,
      {
        d: `M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z`,
        key: `icamh8`,
      },
    ],
    [`path`, { d: `m14.5 12.5 2-2`, key: `inckbg` }],
    [`path`, { d: `m11.5 9.5 2-2`, key: `fmmyf7` }],
    [`path`, { d: `m8.5 6.5 2-2`, key: `vc6u1g` }],
    [`path`, { d: `m17.5 15.5 2-2`, key: `wo5hmg` }],
  ]),
  Se = p(`search`, [
    [`path`, { d: `m21 21-4.34-4.34`, key: `14j7rj` }],
    [`circle`, { cx: `11`, cy: `11`, r: `8`, key: `4ej97u` }],
  ]),
  Ce = p(`settings-2`, [
    [`path`, { d: `M14 17H5`, key: `gfn3mx` }],
    [`path`, { d: `M19 7h-9`, key: `6i9tg` }],
    [`circle`, { cx: `17`, cy: `17`, r: `3`, key: `18b49y` }],
    [`circle`, { cx: `7`, cy: `7`, r: `3`, key: `dfmy0x` }],
  ]),
  we = p(`settings`, [
    [
      `path`,
      {
        d: `M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915`,
        key: `1i5ecw`,
      },
    ],
    [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
  ]),
  Te = p(`shield-check`, [
    [
      `path`,
      {
        d: `M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z`,
        key: `oel41y`,
      },
    ],
    [`path`, { d: `m9 12 2 2 4-4`, key: `dzmm74` }],
  ]),
  Ee = p(`sliders-horizontal`, [
    [`path`, { d: `M10 5H3`, key: `1qgfaw` }],
    [`path`, { d: `M12 19H3`, key: `yhmn1j` }],
    [`path`, { d: `M14 3v4`, key: `1sua03` }],
    [`path`, { d: `M16 17v4`, key: `1q0r14` }],
    [`path`, { d: `M21 12h-9`, key: `1o4lsq` }],
    [`path`, { d: `M21 19h-5`, key: `1rlt1p` }],
    [`path`, { d: `M21 5h-7`, key: `1oszz2` }],
    [`path`, { d: `M8 10v4`, key: `tgpxqk` }],
    [`path`, { d: `M8 12H3`, key: `a7s4jb` }],
  ]),
  De = p(`square-pen`, [
    [
      `path`,
      {
        d: `M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7`,
        key: `1m0v6g`,
      },
    ],
    [
      `path`,
      {
        d: `M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z`,
        key: `ohrbg2`,
      },
    ],
  ]),
  Oe = p(`square`, [
    [
      `rect`,
      { width: `18`, height: `18`, x: `3`, y: `3`, rx: `2`, key: `afitv7` },
    ],
  ]),
  ke = p(`star`, [
    [
      `path`,
      {
        d: `M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z`,
        key: `r04s7s`,
      },
    ],
  ]),
  Ae = p(`sun`, [
    [`circle`, { cx: `12`, cy: `12`, r: `4`, key: `4exip2` }],
    [`path`, { d: `M12 2v2`, key: `tus03m` }],
    [`path`, { d: `M12 20v2`, key: `1lh1kg` }],
    [`path`, { d: `m4.93 4.93 1.41 1.41`, key: `149t6j` }],
    [`path`, { d: `m17.66 17.66 1.41 1.41`, key: `ptbguv` }],
    [`path`, { d: `M2 12h2`, key: `1t8f8n` }],
    [`path`, { d: `M20 12h2`, key: `1q8mjw` }],
    [`path`, { d: `m6.34 17.66-1.41 1.41`, key: `1m8zz5` }],
    [`path`, { d: `m19.07 4.93-1.41 1.41`, key: `1shlcs` }],
  ]),
  je = p(`trash-2`, [
    [`path`, { d: `M10 11v6`, key: `nco0om` }],
    [`path`, { d: `M14 11v6`, key: `outv1u` }],
    [`path`, { d: `M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6`, key: `miytrc` }],
    [`path`, { d: `M3 6h18`, key: `d0wm0j` }],
    [`path`, { d: `M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2`, key: `e791ji` }],
  ]),
  Me = p(`type`, [
    [`path`, { d: `M12 4v16`, key: `1654pz` }],
    [`path`, { d: `M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2`, key: `e0r10z` }],
    [`path`, { d: `M9 20h6`, key: `s66wpe` }],
  ]),
  Ne = p(`undo-2`, [
    [`path`, { d: `M9 14 4 9l5-5`, key: `102s5s` }],
    [
      `path`,
      {
        d: `M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11`,
        key: `f3b9sd`,
      },
    ],
  ]),
  Pe = p(`unplug`, [
    [`path`, { d: `m19 5 3-3`, key: `yk6iyv` }],
    [`path`, { d: `m2 22 3-3`, key: `19mgm9` }],
    [
      `path`,
      {
        d: `M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z`,
        key: `goz73y`,
      },
    ],
    [`path`, { d: `M7.5 13.5 10 11`, key: `7xgeeb` }],
    [`path`, { d: `M10.5 16.5 13 14`, key: `10btkg` }],
    [
      `path`,
      {
        d: `m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z`,
        key: `1snsnr`,
      },
    ],
  ]),
  Fe = p(`user-round-plus`, [
    [`path`, { d: `M2 21a8 8 0 0 1 13.292-6`, key: `bjp14o` }],
    [`circle`, { cx: `10`, cy: `8`, r: `5`, key: `o932ke` }],
    [`path`, { d: `M19 16v6`, key: `tddt3s` }],
    [`path`, { d: `M22 19h-6`, key: `vcuq98` }],
  ]),
  Ie = p(`video`, [
    [
      `path`,
      {
        d: `m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5`,
        key: `ftymec`,
      },
    ],
    [
      `rect`,
      { x: `2`, y: `6`, width: `14`, height: `12`, rx: `2`, key: `158x01` },
    ],
  ]),
  Le = p(`wifi-off`, [
    [`path`, { d: `M12 20h.01`, key: `zekei9` }],
    [`path`, { d: `M8.5 16.429a5 5 0 0 1 7 0`, key: `1bycff` }],
    [`path`, { d: `M5 12.859a10 10 0 0 1 5.17-2.69`, key: `1dl1wf` }],
    [`path`, { d: `M19 12.859a10 10 0 0 0-2.007-1.523`, key: `4k23kn` }],
    [`path`, { d: `M2 8.82a15 15 0 0 1 4.177-2.643`, key: `1grhjp` }],
    [`path`, { d: `M22 8.82a15 15 0 0 0-11.288-3.764`, key: `z3jwby` }],
    [`path`, { d: `m2 2 20 20`, key: `1ooewy` }],
  ]),
  Re = p(`x`, [
    [`path`, { d: `M18 6 6 18`, key: `1bl5f8` }],
    [`path`, { d: `m6 6 12 12`, key: `d8bk6v` }],
  ]),
  ze = {
    "1m": 60,
    "5m": 300,
    "15m": 900,
    "30m": 1800,
    "1h": 3600,
    "4h": 14400,
    "1D": 86400,
    "1W": 604800,
  },
  G = {
    XAUUSD: [`Gold / U.S. Dollar`, `gold`, `us`, 2658.42, 0.84, 2],
    EURUSD: [`Euro / U.S. Dollar`, `eu`, `us`, 1.08435, 0.23, 5],
    GBPUSD: [`British Pound / U.S. Dollar`, `gb`, `us`, 1.26874, -0.18, 5],
    USDJPY: [`U.S. Dollar / Japanese Yen`, `us`, `jp`, 154.386, 0.42, 3],
    AUDUSD: [`Australian Dollar / U.S. Dollar`, `au`, `us`, 0.65248, -0.35, 5],
    USDCAD: [`U.S. Dollar / Canadian Dollar`, `us`, `ca`, 1.37428, 0.14, 5],
    BTCUSD: [`Bitcoin / U.S. Dollar`, `btc`, `us`, 97468.15, 1.26, 2],
    XAGUSD: [`Silver / U.S. Dollar`, `silver`, `us`, 31.427, -0.61, 3],
    USDCHF: [`U.S. Dollar / Swiss Franc`, `us`, `ch`, 0.88923, -0.07, 5],
    NZDUSD: [`New Zealand Dollar / U.S. Dollar`, `nz`, `us`, 0.60325, 0.19, 5],
    EURJPY: [`Euro / Japanese Yen`, `eu`, `jp`, 165.897, 0.32, 3],
    GBPJPY: [`British Pound / Japanese Yen`, `gb`, `jp`, 187.452, -0.15, 3],
    ETHUSD: [`Ether / U.S. Dollar`, `eth`, `us`, 3428.13, -1.2, 2],
  };
function Be(e) {
  try {
    let t = new URL(e),
      n = t.hostname.replace(/^(m|www)\./, ``);
    if (t.protocol !== `https:`) return ``;
    let r =
      n === `youtu.be`
        ? t.pathname.slice(1)
        : [`youtube.com`, `youtube-nocookie.com`].includes(n)
          ? t.searchParams.get(`v`) ||
            t.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
          : ``;
    return r && /^[\w-]{11}$/.test(r) ? r : ``;
  } catch {
    return ``;
  }
}
function K(e, t = 2) {
  return e.toLocaleString(`en-US`, {
    maximumFractionDigits: t,
    minimumFractionDigits: t,
  });
}
var Ve = (e, t = 2) => (e > 0 ? `+` : ``) + K(e, t),
  He = (e = Date.now()) => new Date(e + 252e5).toISOString().slice(0, 10);
async function Ue(e, t, n) {
  let r = await fetch(`http://127.0.0.1:18741/` + t, {
    headers: { Authorization: `Bearer ` + e },
    cache: `no-store`,
    signal: n ?? AbortSignal.timeout(9e3),
  });
  if (!r.ok) throw Error(`MT5 ` + r.status);
  return r.json();
}
function We(e) {
  let t = {};
  for (let n of e)
    n.date &&
      Number.isFinite(n.amount) &&
      (t[n.date] = (t[n.date] || 0) + Math.round(n.amount * 1e6));
  for (let e of Object.keys(t)) t[e] /= 1e6;
  return t;
}
var q = n();
function Ge({ sym: e, large: t = !1 }) {
  let [, n, r] = G[e],
    i = [`gold`, `silver`, `btc`, `eth`].includes(n);
  return (0, q.jsx)(`span`, {
    className: `asset ` + (t ? `big ` : ``) + (i ? `coin` : ``),
    children: i
      ? (0, q.jsx)(`span`, {
          className: `metal ` + n,
          children:
            n === `btc`
              ? `₿`
              : n === `eth`
                ? `♦`
                : (0, q.jsx)(`svg`, {
                    viewBox: `0 0 30 25`,
                    width: `83%`,
                    fill: `currentColor`,
                    "aria-hidden": `true`,
                    children: (0, q.jsx)(`path`, {
                      d: `m12 4-3 7h12l-3-7zM5 13l-3 7h12l-3-7zm14 0-3 7h12l-3-7z`,
                    }),
                  }),
        })
      : (0, q.jsxs)(q.Fragment, {
          children: [
            (0, q.jsx)(`img`, { alt: ``, src: `/flags/` + n + `.svg` }),
            (0, q.jsx)(`img`, { alt: ``, src: `/flags/` + r + `.svg` }),
          ],
        }),
  });
}
function J({ title: e, close: t, children: n, wide: r = !1 }) {
  let i = (0, l.useRef)(null);
  return (
    (0, l.useEffect)(() => {
      let e = i.current;
      return (
        e.showModal(),
        () => {
          e.close();
        }
      );
    }, []),
    (0, q.jsx)(`dialog`, {
      ref: i,
      className: r ? `wide` : ``,
      "aria-label": e,
      onCancel: (e) => {
        (e.preventDefault(), t());
      },
      onClick: (e) => {
        e.target === i.current && t();
      },
      children: (0, q.jsxs)(`div`, {
        className: `modalbody`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `modalhead`,
            children: [
              (0, q.jsx)(`h2`, { children: e }),
              (0, q.jsx)(`button`, {
                type: `button`,
                "aria-label": `Close`,
                className: `ic`,
                onClick: t,
                children: (0, q.jsx)(Re, { size: 20 }),
              }),
            ],
          }),
          n,
        ],
      }),
    })
  );
}
function Ke({ name: e }) {
  return (0, q.jsx)(`svg`, {
    width: `20`,
    height: `20`,
    viewBox: `0 0 24 24`,
    stroke: `currentColor`,
    strokeWidth: `1.6`,
    strokeLinecap: `round`,
    fill: `none`,
    "aria-hidden": `true`,
    children:
      e === `fib`
        ? (0, q.jsxs)(q.Fragment, {
            children: [
              (0, q.jsx)(`path`, { d: `M3 4H21M6 9h15M3 14h15M3 19h18` }),
              (0, q.jsx)(`circle`, { cx: `4`, cy: `9`, r: `1.5` }),
              (0, q.jsx)(`circle`, { cx: `20`, cy: `14`, r: `1.5` }),
            ],
          })
        : e === `level`
          ? (0, q.jsxs)(q.Fragment, {
              children: [
                (0, q.jsx)(`path`, { d: `M2 12h8m4 0h8` }),
                (0, q.jsx)(`circle`, { cx: `12`, cy: `12`, r: `2` }),
              ],
            })
          : e === `trend`
            ? (0, q.jsxs)(q.Fragment, {
                children: [
                  (0, q.jsx)(`circle`, { cx: `4`, cy: `20`, r: `2` }),
                  (0, q.jsx)(`circle`, { cx: `20`, cy: `4`, r: `2` }),
                  (0, q.jsx)(`path`, { d: `M5.5 18.5l13-13` }),
                ],
              })
            : e === `cross`
              ? (0, q.jsx)(`path`, {
                  d: `M12 2v6m0 8v6M2 12h6m8 0h6M12 12h.01`,
                })
              : (0, q.jsx)(q.Fragment, {
                  children: (0, q.jsx)(`path`, {
                    d: `M3 20C10 20 6 4 14 4m-10 6h9m1 4 6 7m0-7-7 7`,
                  }),
                }),
  });
}
function qe(e, t) {
  try {
    let n = localStorage.getItem(`atc:` + e);
    return n == null ? t : JSON.parse(n);
  } catch {
    return t;
  }
}
function Je(e, t) {
  try {
    return (localStorage.setItem(`atc:` + e, JSON.stringify(t)), !0);
  } catch {
    return !1;
  }
}
var Ye = Date.UTC(2026, 11, 18, 20) / 1e3,
  Xe = (e) => 1 + Object.keys(G).indexOf(e);
function Ze(e) {
  return () => ((e = (e * 1664525 + 1013904223) >>> 0), e / 4294967296);
}
function Qe(e, t) {
  let n = Xe(e),
    r = Ze(1898 + n * 5),
    [, , , i, a, o] = G[e],
    s = i / (1 + a / 100),
    c =
      i * (e === `BTCUSD` || e === `ETHUSD` ? 0.003 : n === 1 ? 0.001 : 38e-5),
    l = [
      [0, 0],
      [3, -2.8],
      [6, -1],
      [10, -4.2],
      [13, -3.7],
      [16, -8.9],
      [21, -8.3],
      [25, -11],
      [29, -7],
      [33, -5.5],
      [36, -2.5],
      [40, -5],
      [44, -3.4],
      [50, -9],
      [54, -11],
      [57, -9],
      [60, -13],
      [64, -14],
      [68, -19],
      [72, -17],
      [74, -19.7],
      [79, -16],
      [83, -11.6],
      [87, -12.4],
      [91, -9.6],
      [96, -12],
      [102, -13.5],
      [105, -17],
      [110, -15],
      [114, -20],
      [118, -19],
      [122, -23],
      [128, -21],
    ];
  function u(e) {
    let t = l.findIndex((t) => t[0] >= e);
    if (t < 1) return 0;
    let [n, r] = l[t - 1],
      [i, a] = l[t];
    return r + ((a - r) * (e - n)) / (i - n);
  }
  let d = i,
    f = Ye,
    p = [];
  for (let n = 0; n < t;) {
    let t = new Date(f * 1e3).getUTCDay();
    if ((t != 0 && t != 6) || [`BTCUSD`, `ETHUSD`].includes(e)) {
      let t = r(),
        a = (r() - 0.5) * 1.78,
        o =
          e === `XAUUSD` && n < 128
            ? i + c * (u(n + 1) + a)
            : d + c * (r() - 0.5) * 2.2;
      (n === 20 && (o = s),
        n === 0 && e === `XAUUSD` && (o = i - 3.18),
        n >= 128 && (o += 0.004 * (i - o)));
      let l = Math.max(o, d) + c * (r() * 0.94 + 0.09),
        m = Math.min(o, d) - c * (r() * 0.96 + 0.08);
      (p.push({
        time: f,
        open: o,
        high: l,
        low: m,
        close: d,
        volume: Math.round(
          800 + 1e3 * (t * t * 6 + (Math.abs(d - o) / c) * 1.8),
        ),
      }),
        (d = o),
        n++);
    }
    f -= 3600;
  }
  return p.reverse();
}
var $e = (e, t) => {
  let n = t === 604800 ? 345600 : 0;
  return Math.floor((e - n) / t) * t + n;
};
function et(e, t) {
  let n = ze[t],
    r = Qe(e, Math.min(45e3, Math.max(60, Math.ceil((1400 * n) / 3600)))),
    i = [];
  function a(e) {
    let t = $e(e.time, n),
      r = i.at(-1);
    r && r.time === t
      ? ((r.close = e.close),
        (r.high = Math.max(r.high, e.high)),
        (r.low = Math.min(r.low, e.low)),
        (r.volume += e.volume))
      : i.push({ ...e, time: t });
  }
  for (let t of r) {
    if (n >= 3600) {
      a(t);
      continue;
    }
    let r = Ze(t.time + Xe(e)),
      i = t.open,
      o = (t.high + t.low) / 2,
      s = [
        t.open,
        t.open < t.close ? t.low : t.high,
        o + (r() - 0.5) * (t.high - t.low) * 0.5,
        t.open < t.close ? t.high : t.low,
        t.close,
      ];
    for (let e = 0; e < 60; e++) {
      let n = Math.floor(e / 15),
        o = ((e % 15) + 1) / 15,
        c = s[n] * (1 - o) + s[n + 1] * o,
        l =
          o === 1
            ? c
            : Math.min(
                t.high,
                Math.max(t.low, c + (r() - 0.5) * (t.high - t.low) * 0.24),
              );
      (a({
        time: t.time + e * 60,
        open: i,
        close: l,
        high: Math.min(t.high, Math.max(i, l) + r() * (t.high - t.low) * 0.08),
        low: Math.max(t.low, Math.min(i, l) - r() * (t.high - t.low) * 0.08),
        volume:
          Math.floor(((e + 1) * t.volume) / 60) -
          Math.floor((e * t.volume) / 60),
      }),
        (i = l));
    }
  }
  return i.slice(-1600);
}
function tt() {
  return Object.fromEntries(
    Object.keys(G).map((e) => {
      let t = Qe(e, 110),
        n = t.slice(-21);
      return [
        e,
        {
          price: n.at(-1).close,
          prev: n[0].open,
          open: n[0].open,
          high: Math.max(...n.map((e) => e.high)),
          low: Math.min(...n.map((e) => e.low)),
          history: t.slice(-64).map((e) => e.close),
          digits: G[e][5],
        },
      ];
    }),
  );
}
function nt(e, t, n = !1) {
  let r = 0,
    i = 0;
  return e
    .map(
      (a, o) => (
        (i += a.close - (o >= t ? e[o - t].close : 0)),
        (r = o >= t && n ? ((a.close - r) * 2) / (t + 1) + r : i / t),
        { time: a.time, value: r }
      ),
    )
    .slice(t - 1);
}
var rt = {
  light: {
    name: `Light Blue`,
    dark: !1,
    canvas: `#ffffff`,
    axis: `#52647d`,
    grid: `#eaf0f6`,
    accent: `#2166ee`,
    up: `#00a485`,
    down: `#f14f65`,
    text: `#101f37`,
    ema: `#c27917`,
    sma: `#7652dc`,
    cross: `#8094b0`,
  },
  midnight: {
    name: `Midnight Blue`,
    dark: !0,
    canvas: `#111c30`,
    axis: `#a2b2ca`,
    grid: `#202f46`,
    accent: `#71a9ff`,
    up: `#28c4ab`,
    down: `#fb6c80`,
    text: `#edf5ff`,
    ema: `#ffc45d`,
    sma: `#b7a1ff`,
    cross: `#889bbd`,
  },
  emerald: {
    name: `Emerald`,
    dark: !0,
    canvas: `#0f191a`,
    axis: `#9eb7b5`,
    grid: `#203031`,
    accent: `#31dbab`,
    up: `#28c89b`,
    down: `#ff697d`,
    text: `#f0f9f5`,
    ema: `#fac363`,
    sma: `#89afff`,
    cross: `#92aaa9`,
  },
};
function it(e) {
  return typeof e == `string` && Object.hasOwn(rt, e) ? e : `light`;
}
function at(e) {
  let t = [1, 3, 5]
    .map((t) => parseInt(e.slice(t, t + 2), 16) / 255)
    .map((e) => (e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4));
  return t[0] * 0.2126 + t[1] * 0.7152 + t[2] * 0.0722 > 0.179
    ? `#070d18`
    : `#ffffff`;
}
function Y(e) {
  var t = e.width,
    n = e.height;
  if (t < 0) throw Error(`Negative width is not allowed for Size`);
  if (n < 0) throw Error(`Negative height is not allowed for Size`);
  return { width: t, height: n };
}
function ot(e, t) {
  return e.width === t.width && e.height === t.height;
}
var st = (function () {
  function e(e) {
    var t = this;
    ((this._resolutionListener = function () {
      return t._onResolutionChanged();
    }),
      (this._resolutionMediaQueryList = null),
      (this._observers = []),
      (this._window = e),
      this._installResolutionListener());
  }
  return (
    (e.prototype.dispose = function () {
      (this._uninstallResolutionListener(), (this._window = null));
    }),
    Object.defineProperty(e.prototype, `value`, {
      get: function () {
        return this._window.devicePixelRatio;
      },
      enumerable: !1,
      configurable: !0,
    }),
    (e.prototype.subscribe = function (e) {
      var t = this,
        n = { next: e };
      return (
        this._observers.push(n),
        {
          unsubscribe: function () {
            t._observers = t._observers.filter(function (e) {
              return e !== n;
            });
          },
        }
      );
    }),
    (e.prototype._installResolutionListener = function () {
      if (this._resolutionMediaQueryList !== null)
        throw Error(`Resolution listener is already installed`);
      var e = this._window.devicePixelRatio;
      ((this._resolutionMediaQueryList = this._window.matchMedia(
        `all and (resolution: ${e}dppx)`,
      )),
        this._resolutionMediaQueryList.addListener(this._resolutionListener));
    }),
    (e.prototype._uninstallResolutionListener = function () {
      this._resolutionMediaQueryList !== null &&
        (this._resolutionMediaQueryList.removeListener(
          this._resolutionListener,
        ),
        (this._resolutionMediaQueryList = null));
    }),
    (e.prototype._reinstallResolutionListener = function () {
      (this._uninstallResolutionListener(), this._installResolutionListener());
    }),
    (e.prototype._onResolutionChanged = function () {
      var e = this;
      (this._observers.forEach(function (t) {
        return t.next(e._window.devicePixelRatio);
      }),
        this._reinstallResolutionListener());
    }),
    e
  );
})();
function ct(e) {
  return new st(e);
}
var lt = (function () {
  function e(e, t, n) {
    ((this._canvasElement = null),
      (this._bitmapSizeChangedListeners = []),
      (this._suggestedBitmapSize = null),
      (this._suggestedBitmapSizeChangedListeners = []),
      (this._devicePixelRatioObservable = null),
      (this._canvasElementResizeObserver = null),
      (this._canvasElement = e),
      (this._canvasElementClientSize = Y({
        width: this._canvasElement.clientWidth,
        height: this._canvasElement.clientHeight,
      })),
      (this._transformBitmapSize =
        t ??
        function (e) {
          return e;
        }),
      (this._allowResizeObserver = n?.allowResizeObserver ?? !0),
      this._chooseAndInitObserver());
  }
  return (
    (e.prototype.dispose = function () {
      var e, t;
      if (this._canvasElement === null) throw Error(`Object is disposed`);
      ((e = this._canvasElementResizeObserver) == null || e.disconnect(),
        (this._canvasElementResizeObserver = null),
        (t = this._devicePixelRatioObservable) == null || t.dispose(),
        (this._devicePixelRatioObservable = null),
        (this._suggestedBitmapSizeChangedListeners.length = 0),
        (this._bitmapSizeChangedListeners.length = 0),
        (this._canvasElement = null));
    }),
    Object.defineProperty(e.prototype, `canvasElement`, {
      get: function () {
        if (this._canvasElement === null) throw Error(`Object is disposed`);
        return this._canvasElement;
      },
      enumerable: !1,
      configurable: !0,
    }),
    Object.defineProperty(e.prototype, `canvasElementClientSize`, {
      get: function () {
        return this._canvasElementClientSize;
      },
      enumerable: !1,
      configurable: !0,
    }),
    Object.defineProperty(e.prototype, `bitmapSize`, {
      get: function () {
        return Y({
          width: this.canvasElement.width,
          height: this.canvasElement.height,
        });
      },
      enumerable: !1,
      configurable: !0,
    }),
    (e.prototype.resizeCanvasElement = function (e) {
      ((this._canvasElementClientSize = Y(e)),
        (this.canvasElement.style.width = `${this._canvasElementClientSize.width}px`),
        (this.canvasElement.style.height = `${this._canvasElementClientSize.height}px`),
        this._invalidateBitmapSize());
    }),
    (e.prototype.subscribeBitmapSizeChanged = function (e) {
      this._bitmapSizeChangedListeners.push(e);
    }),
    (e.prototype.unsubscribeBitmapSizeChanged = function (e) {
      this._bitmapSizeChangedListeners =
        this._bitmapSizeChangedListeners.filter(function (t) {
          return t !== e;
        });
    }),
    Object.defineProperty(e.prototype, `suggestedBitmapSize`, {
      get: function () {
        return this._suggestedBitmapSize;
      },
      enumerable: !1,
      configurable: !0,
    }),
    (e.prototype.subscribeSuggestedBitmapSizeChanged = function (e) {
      this._suggestedBitmapSizeChangedListeners.push(e);
    }),
    (e.prototype.unsubscribeSuggestedBitmapSizeChanged = function (e) {
      this._suggestedBitmapSizeChangedListeners =
        this._suggestedBitmapSizeChangedListeners.filter(function (t) {
          return t !== e;
        });
    }),
    (e.prototype.applySuggestedBitmapSize = function () {
      if (this._suggestedBitmapSize !== null) {
        var e = this._suggestedBitmapSize;
        ((this._suggestedBitmapSize = null),
          this._resizeBitmap(e),
          this._emitSuggestedBitmapSizeChanged(e, this._suggestedBitmapSize));
      }
    }),
    (e.prototype._resizeBitmap = function (e) {
      var t = this.bitmapSize;
      ot(t, e) ||
        ((this.canvasElement.width = e.width),
        (this.canvasElement.height = e.height),
        this._emitBitmapSizeChanged(t, e));
    }),
    (e.prototype._emitBitmapSizeChanged = function (e, t) {
      var n = this;
      this._bitmapSizeChangedListeners.forEach(function (r) {
        return r.call(n, e, t);
      });
    }),
    (e.prototype._suggestNewBitmapSize = function (e) {
      var t = this._suggestedBitmapSize,
        n = Y(this._transformBitmapSize(e, this._canvasElementClientSize)),
        r = ot(this.bitmapSize, n) ? null : n;
      (t === null && r === null) ||
        (t !== null && r !== null && ot(t, r)) ||
        ((this._suggestedBitmapSize = r),
        this._emitSuggestedBitmapSizeChanged(t, r));
    }),
    (e.prototype._emitSuggestedBitmapSizeChanged = function (e, t) {
      var n = this;
      this._suggestedBitmapSizeChangedListeners.forEach(function (r) {
        return r.call(n, e, t);
      });
    }),
    (e.prototype._chooseAndInitObserver = function () {
      var e = this;
      if (!this._allowResizeObserver) {
        this._initDevicePixelRatioObservable();
        return;
      }
      ft().then(function (t) {
        return t
          ? e._initResizeObserver()
          : e._initDevicePixelRatioObservable();
      });
    }),
    (e.prototype._initDevicePixelRatioObservable = function () {
      var e = this;
      if (this._canvasElement !== null) {
        var t = dt(this._canvasElement);
        if (t === null) throw Error(`No window is associated with the canvas`);
        ((this._devicePixelRatioObservable = ct(t)),
          this._devicePixelRatioObservable.subscribe(function () {
            return e._invalidateBitmapSize();
          }),
          this._invalidateBitmapSize());
      }
    }),
    (e.prototype._invalidateBitmapSize = function () {
      if (this._canvasElement !== null) {
        var e = dt(this._canvasElement);
        if (e !== null) {
          var t = this._devicePixelRatioObservable?.value ?? e.devicePixelRatio,
            n = this._canvasElement.getClientRects(),
            r =
              n[0] === void 0
                ? Y({
                    width: this._canvasElementClientSize.width * t,
                    height: this._canvasElementClientSize.height * t,
                  })
                : pt(n[0], t);
          this._suggestNewBitmapSize(r);
        }
      }
    }),
    (e.prototype._initResizeObserver = function () {
      var e = this;
      this._canvasElement !== null &&
        ((this._canvasElementResizeObserver = new ResizeObserver(function (t) {
          var n = t.find(function (t) {
            return t.target === e._canvasElement;
          });
          if (!(
            !n ||
            !n.devicePixelContentBoxSize ||
            !n.devicePixelContentBoxSize[0]
          )) {
            var r = n.devicePixelContentBoxSize[0],
              i = Y({ width: r.inlineSize, height: r.blockSize });
            e._suggestNewBitmapSize(i);
          }
        })),
        this._canvasElementResizeObserver.observe(this._canvasElement, {
          box: `device-pixel-content-box`,
        }));
    }),
    e
  );
})();
function ut(e, t) {
  if (t.type === `device-pixel-content-box`)
    return new lt(e, t.transform, t.options);
  throw Error(`Unsupported binding target`);
}
function dt(e) {
  return e.ownerDocument.defaultView;
}
function ft() {
  return new Promise(function (e) {
    var t = new ResizeObserver(function (n) {
      (e(
        n.every(function (e) {
          return `devicePixelContentBoxSize` in e;
        }),
      ),
        t.disconnect());
    });
    t.observe(document.body, { box: `device-pixel-content-box` });
  }).catch(function () {
    return !1;
  });
}
function pt(e, t) {
  return Y({
    width: Math.round(e.left * t + e.width * t) - Math.round(e.left * t),
    height: Math.round(e.top * t + e.height * t) - Math.round(e.top * t),
  });
}
var mt = (function () {
  function e(e, t, n) {
    if (t.width === 0 || t.height === 0)
      throw TypeError(
        `Rendering target could only be created on a media with positive width and height`,
      );
    if (((this._mediaSize = t), n.width === 0 || n.height === 0))
      throw TypeError(
        `Rendering target could only be created using a bitmap with positive integer width and height`,
      );
    ((this._bitmapSize = n), (this._context = e));
  }
  return (
    (e.prototype.useMediaCoordinateSpace = function (e) {
      try {
        return (
          this._context.save(),
          this._context.setTransform(1, 0, 0, 1, 0, 0),
          this._context.scale(
            this._horizontalPixelRatio,
            this._verticalPixelRatio,
          ),
          e({ context: this._context, mediaSize: this._mediaSize })
        );
      } finally {
        this._context.restore();
      }
    }),
    (e.prototype.useBitmapCoordinateSpace = function (e) {
      try {
        return (
          this._context.save(),
          this._context.setTransform(1, 0, 0, 1, 0, 0),
          e({
            context: this._context,
            mediaSize: this._mediaSize,
            bitmapSize: this._bitmapSize,
            horizontalPixelRatio: this._horizontalPixelRatio,
            verticalPixelRatio: this._verticalPixelRatio,
          })
        );
      } finally {
        this._context.restore();
      }
    }),
    Object.defineProperty(e.prototype, `_horizontalPixelRatio`, {
      get: function () {
        return this._bitmapSize.width / this._mediaSize.width;
      },
      enumerable: !1,
      configurable: !0,
    }),
    Object.defineProperty(e.prototype, `_verticalPixelRatio`, {
      get: function () {
        return this._bitmapSize.height / this._mediaSize.height;
      },
      enumerable: !1,
      configurable: !0,
    }),
    e
  );
})();
function ht(e, t) {
  var n = e.canvasElementClientSize;
  if (n.width === 0 || n.height === 0) return null;
  var r = e.bitmapSize;
  if (r.width === 0 || r.height === 0) return null;
  var i = e.canvasElement.getContext(`2d`, t);
  return i === null ? null : new mt(i, n, r);
}
var gt = {
    title: ``,
    visible: !0,
    hitTestTolerance: 3,
    lastValueVisible: !0,
    priceLineVisible: !0,
    priceLineSource: 0,
    priceLineWidth: 1,
    priceLineColor: ``,
    priceLineStyle: 2,
    baseLineVisible: !0,
    baseLineWidth: 1,
    baseLineColor: `#B2B5BE`,
    baseLineStyle: 0,
    priceFormat: { type: `price`, precision: 2, minMove: 0.01 },
  },
  _t,
  vt;
function yt(e, t) {
  let n = (function (e, t) {
    switch (e) {
      case 0:
      default:
        return [];
      case 1:
        return [t, t];
      case 2:
        return [2 * t, 2 * t];
      case 3:
        return [6 * t, 6 * t];
      case 4:
        return [t, 4 * t];
    }
  })(t, e.lineWidth);
  return (e.setLineDash(n), n);
}
function bt(e, t, n, r) {
  e.beginPath();
  let i = e.lineWidth % 2 ? 0.5 : 0;
  (e.moveTo(n, t + i), e.lineTo(r, t + i), e.stroke());
}
function X(e, t) {
  if (!e) throw Error(`Assertion failed` + (t ? `: ` + t : ``));
}
function Z(e) {
  if (e === void 0) throw Error(`Value is undefined`);
  return e;
}
function Q(e) {
  if (e === null) throw Error(`Value is null`);
  return e;
}
function xt(e) {
  return Q(Z(e));
}
((function (e) {
  ((e[(e.Simple = 0)] = `Simple`),
    (e[(e.WithSteps = 1)] = `WithSteps`),
    (e[(e.Curved = 2)] = `Curved`));
})((_t ||= {})),
  (function (e) {
    ((e[(e.Solid = 0)] = `Solid`),
      (e[(e.Dotted = 1)] = `Dotted`),
      (e[(e.Dashed = 2)] = `Dashed`),
      (e[(e.LargeDashed = 3)] = `LargeDashed`),
      (e[(e.SparseDotted = 4)] = `SparseDotted`));
  })((vt ||= {})));
var $ = class {
  constructor() {
    this.t = [];
  }
  i(e, t, n) {
    let r = { h: e, l: t, o: !0 === n };
    this.t.push(r);
  }
  _(e) {
    let t = this.t.findIndex((t) => e === t.h);
    t > -1 && this.t.splice(t, 1);
  }
  u(e) {
    this.t = this.t.filter((t) => t.l !== e);
  }
  p(e, t, n) {
    let r = [...this.t];
    ((this.t = this.t.filter((e) => !e.o)), r.forEach((r) => r.h(e, t, n)));
  }
  v() {
    return this.t.length > 0;
  }
  m() {
    this.t = [];
  }
};
function St(e) {
  return typeof e == `object` && !!e && !Array.isArray(e);
}
function Ct(e, ...t) {
  for (let n of t)
    for (let t in n) {
      if (
        n[t] === void 0 ||
        !Object.prototype.hasOwnProperty.call(n, t) ||
        [`__proto__`, `constructor`, `prototype`].includes(t)
      )
        continue;
      let r = n[t],
        i = Object.prototype.hasOwnProperty.call(e, t) ? e[t] : void 0;
      St(r) && St(i) ? Ct(i, r) : (e[t] = r);
    }
  return e;
}
function wt(e) {
  return typeof e == `number` && isFinite(e);
}
function Tt(e) {
  return typeof e == `number` && e % 1 == 0;
}
function Et(e) {
  return typeof e == `string`;
}
function Dt(e) {
  return typeof e == `boolean`;
}
function Ot(e) {
  let t = e;
  if (!t || typeof t != `object`) return t;
  let n, r, i;
  for (r in ((n = Array.isArray(t) ? [] : {}), t))
    Object.prototype.hasOwnProperty.call(t, r) &&
      ((i = t[r]), (n[r] = i && typeof i == `object` ? Ot(i) : i));
  return n;
}
function kt(e) {
  return e !== null;
}
function At(e) {
  return e === null ? void 0 : e;
}
var jt = `-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif`;
function Mt(e, t, n) {
  return (
    t === void 0 && (t = jt),
    `${(n = n === void 0 ? `` : `${n} `)}${e}px ${t}`
  );
}
var Nt = class {
  constructor(e) {
    ((this.M = {
      S: 1,
      C: 5,
      P: NaN,
      k: ``,
      T: ``,
      R: ``,
      D: ``,
      V: 0,
      I: 0,
      B: 0,
      A: 0,
      L: 0,
    }),
      (this.O = e));
  }
  N() {
    let e = this.M,
      t = this.F(),
      n = this.W();
    return (
      (e.P === t && e.T === n) ||
        ((e.P = t),
        (e.T = n),
        (e.k = Mt(t, n)),
        (e.A = (2.5 / 12) * t),
        (e.V = e.A),
        (e.I = (t / 12) * e.C),
        (e.B = (t / 12) * e.C),
        (e.L = 0)),
      (e.R = this.H()),
      (e.D = this.U()),
      this.M
    );
  }
  H() {
    return this.O.N().layout.textColor;
  }
  U() {
    return this.O.$();
  }
  F() {
    return this.O.N().layout.fontSize;
  }
  W() {
    return this.O.N().layout.fontFamily;
  }
};
function Pt(e) {
  return e < 0 ? 0 : e > 255 ? 255 : Math.round(e) || 0;
}
function Ft(e) {
  return 0.199 * e[0] + 0.687 * e[1] + 0.114 * e[2];
}
var It = class {
    constructor(e, t) {
      ((this.j = new Map()), (this.q = e), t && (this.j = t));
    }
    Y(e, t) {
      if (e === `transparent`) return e;
      let n = this.K(e),
        r = n[3];
      return `rgba(${n[0]}, ${n[1]}, ${n[2]}, ${t * r})`;
    }
    Z(e) {
      let t = this.K(e);
      return {
        G: `rgb(${t[0]}, ${t[1]}, ${t[2]})`,
        X: Ft(t) > 160 ? `black` : `white`,
      };
    }
    J(e) {
      return Ft(this.K(e));
    }
    tt(e, t, n) {
      let [r, i, a, o] = this.K(e),
        [s, c, l, u] = this.K(t),
        d = [
          Pt(r + n * (s - r)),
          Pt(i + n * (c - i)),
          Pt(a + n * (l - a)),
          ((f = o + n * (u - o)),
          f <= 0 || f > 1
            ? Math.min(Math.max(f, 0), 1)
            : Math.round(1e4 * f) / 1e4),
        ];
      var f;
      return `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${d[3]})`;
    }
    K(e) {
      let t = this.j.get(e);
      if (t) return t;
      let n = (function (e) {
        let t = document.createElement(`div`);
        ((t.style.display = `none`),
          document.body.appendChild(t),
          (t.style.color = e));
        let n = window.getComputedStyle(t).color;
        return (document.body.removeChild(t), n);
      })(e).match(/^rgba?\s*\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d*\.?\d+))?\)$/);
      if (!n) {
        if (this.q.length)
          for (let t of this.q) {
            let n = t(e);
            if (n) return (this.j.set(e, n), n);
          }
        throw Error(`Failed to parse color: ${e}`);
      }
      let r = [
        parseInt(n[1], 10),
        parseInt(n[2], 10),
        parseInt(n[3], 10),
        n[4] ? parseFloat(n[4]) : 1,
      ];
      return (this.j.set(e, r), r);
    }
  },
  Lt = class {
    constructor() {
      this.it = [];
    }
    nt(e) {
      this.it = e;
    }
    st(e, t, n) {
      this.it.forEach((r) => {
        r.st(e, t, n);
      });
    }
  },
  Rt = class {
    st(e, t, n) {
      e.useBitmapCoordinateSpace((e) => this.et(e, t, n));
    }
  },
  zt = class extends Rt {
    constructor() {
      (super(...arguments), (this.rt = null));
    }
    ht(e) {
      this.rt = e;
    }
    et({ context: e, horizontalPixelRatio: t, verticalPixelRatio: n }) {
      if (this.rt === null || this.rt.lt === null) return;
      let r = this.rt.lt,
        i = this.rt,
        a = (Math.max(1, Math.floor(t)) % 2) / 2,
        o = (o) => {
          e.beginPath();
          for (let s = r.to - 1; s >= r.from; --s) {
            let r = i.ot[s],
              c = Math.round(r._t * t) + a,
              l = r.ut * n,
              u = o * n + a;
            (e.moveTo(c, l), e.arc(c, l, u, 0, 2 * Math.PI));
          }
          e.fill();
        };
      (i.ct > 0 && ((e.fillStyle = i.dt), o(i.ft + i.ct)),
        (e.fillStyle = i.vt),
        o(i.ft));
    }
  };
function Bt() {
  return {
    ot: [{ _t: 0, ut: 0, wt: 0, Mt: 0 }],
    vt: ``,
    dt: ``,
    ft: 0,
    ct: 0,
    lt: null,
  };
}
var Vt = { from: 0, to: 1 },
  Ht = class {
    constructor(e, t, n) {
      ((this.gt = new Lt()),
        (this.bt = []),
        (this.St = []),
        (this.xt = !0),
        (this.O = e),
        (this.Ct = t),
        (this.yt = n),
        this.gt.nt(this.bt));
    }
    Pt(e) {
      (this.kt(), (this.xt = !0));
    }
    Tt() {
      return ((this.xt &&= (this.Rt(), !1)), this.gt);
    }
    kt() {
      let e = this.yt.Dt();
      e.length !== this.bt.length &&
        ((this.St = e.map(Bt)),
        (this.bt = this.St.map((e) => {
          let t = new zt();
          return (t.ht(e), t);
        })),
        this.gt.nt(this.bt));
    }
    Rt() {
      let e = this.Ct.N().mode === 2 || !this.Ct.Vt(),
        t = this.yt.It(),
        n = this.Ct.Bt(),
        r = this.O.At();
      (this.kt(),
        t.forEach((t, i) => {
          let a = this.St[i],
            o = t.Et(n),
            s = t.Lt();
          !e && o !== null && t.Vt() && s !== null
            ? ((a.vt = o.Ot),
              (a.ft = o.ft),
              (a.ct = o.zt),
              (a.ot[0].Mt = o.Mt),
              (a.ot[0].ut = t.Ft().Nt(o.Mt, s.Wt)),
              (a.dt = o.Ht ?? this.O.Ut(a.ot[0].ut / t.Ft().$t())),
              (a.ot[0].wt = n),
              (a.ot[0]._t = r.jt(n)),
              (a.lt = Vt))
            : (a.lt = null);
        }));
    }
  },
  Ut = class extends Rt {
    constructor(e) {
      (super(), (this.qt = e));
    }
    et({
      context: e,
      bitmapSize: t,
      horizontalPixelRatio: n,
      verticalPixelRatio: r,
    }) {
      if (this.qt === null) return;
      let i = this.qt.Yt.Vt,
        a = this.qt.Kt.Vt;
      if (!i && !a) return;
      let o = Math.round(this.qt._t * n),
        s = Math.round(this.qt.ut * r);
      ((e.lineCap = `butt`),
        i &&
          o >= 0 &&
          ((e.lineWidth = Math.floor(this.qt.Yt.ct * n)),
          (e.strokeStyle = this.qt.Yt.R),
          (e.fillStyle = this.qt.Yt.R),
          yt(e, this.qt.Yt.Zt),
          (function (e, t, n, r) {
            e.beginPath();
            let i = e.lineWidth % 2 ? 0.5 : 0;
            (e.moveTo(t + i, n), e.lineTo(t + i, r), e.stroke());
          })(e, o, 0, t.height)),
        a &&
          s >= 0 &&
          ((e.lineWidth = Math.floor(this.qt.Kt.ct * r)),
          (e.strokeStyle = this.qt.Kt.R),
          (e.fillStyle = this.qt.Kt.R),
          yt(e, this.qt.Kt.Zt),
          bt(e, s, 0, t.width)));
    }
  },
  Wt = class {
    constructor(e, t) {
      ((this.xt = !0),
        (this.Gt = {
          Yt: { ct: 1, Zt: 0, R: ``, Vt: !1 },
          Kt: { ct: 1, Zt: 0, R: ``, Vt: !1 },
          _t: 0,
          ut: 0,
        }),
        (this.Xt = new Ut(this.Gt)),
        (this.Jt = e),
        (this.yt = t));
    }
    Pt() {
      this.xt = !0;
    }
    Tt(e) {
      return ((this.xt &&= (this.Rt(), !1)), this.Xt);
    }
    Rt() {
      let e = this.Jt.Vt(),
        t = this.yt.Qt().N().crosshair,
        n = this.Gt;
      if (t.mode === 2) return ((n.Kt.Vt = !1), void (n.Yt.Vt = !1));
      ((n.Kt.Vt = e && this.Jt.ti(this.yt)),
        (n.Yt.Vt = e && this.Jt.ii()),
        (n.Kt.ct = t.horzLine.width),
        (n.Kt.Zt = t.horzLine.style),
        (n.Kt.R = t.horzLine.color),
        (n.Yt.ct = t.vertLine.width),
        (n.Yt.Zt = t.vertLine.style),
        (n.Yt.R = t.vertLine.color),
        (n._t = this.Jt.ni()),
        (n.ut = this.Jt.si()));
    }
  };
function Gt(e, t, n, r, i, a) {
  (e.fillRect(t + a, n, r - 2 * a, a),
    e.fillRect(t + a, n + i - a, r - 2 * a, a),
    e.fillRect(t, n, a, i),
    e.fillRect(t + r - a, n, a, i));
}
function Kt(e, t, n, r, i, a) {
  (e.save(),
    (e.globalCompositeOperation = `copy`),
    (e.fillStyle = a),
    e.fillRect(t, n, r, i),
    e.restore());
}
function qt(e, t, n, r, i, a) {
  (e.beginPath(),
    e.roundRect
      ? e.roundRect(t, n, r, i, a)
      : (e.lineTo(t + r - a[1], n),
        a[1] !== 0 && e.arcTo(t + r, n, t + r, n + a[1], a[1]),
        e.lineTo(t + r, n + i - a[2]),
        a[2] !== 0 && e.arcTo(t + r, n + i, t + r - a[2], n + i, a[2]),
        e.lineTo(t + a[3], n + i),
        a[3] !== 0 && e.arcTo(t, n + i, t, n + i - a[3], a[3]),
        e.lineTo(t, n + a[0]),
        a[0] !== 0 && e.arcTo(t, n, t + a[0], n, a[0])));
}
function Jt(e, t, n, r, i, a, o = 0, s = [0, 0, 0, 0], c = ``) {
  if ((e.save(), !o || !c || c === a))
    return (
      qt(e, t, n, r, i, s),
      (e.fillStyle = a),
      e.fill(),
      void e.restore()
    );
  let l = o / 2;
  var u;
  (qt(
    e,
    t + l,
    n + l,
    r - o,
    i - o,
    ((u = -l), s.map((e) => (e === 0 ? e : e + u))),
  ),
    a !== `transparent` && ((e.fillStyle = a), e.fill()),
    c !== `transparent` &&
      ((e.lineWidth = o), (e.strokeStyle = c), e.closePath(), e.stroke()),
    e.restore());
}
function Yt(e, t, n, r, i, a, o) {
  (e.save(), (e.globalCompositeOperation = `copy`));
  let s = e.createLinearGradient(0, 0, 0, i);
  (s.addColorStop(0, a),
    s.addColorStop(1, o),
    (e.fillStyle = s),
    e.fillRect(t, n, r, i),
    e.restore());
}
var Xt = class {
    constructor(e, t) {
      this.ht(e, t);
    }
    ht(e, t) {
      ((this.qt = e), (this.ei = t));
    }
    $t(e, t) {
      return this.qt.Vt ? e.P + e.A + e.V : 0;
    }
    st(e, t, n, r) {
      if (!this.qt.Vt || this.qt.ri.length === 0) return;
      let i = this.qt.R,
        a = this.ei.G,
        o = e.useBitmapCoordinateSpace((e) => {
          let o = e.context;
          o.font = t.k;
          let s = this.hi(e, t, n, r),
            c = s.ai;
          return (
            s.li
              ? Jt(o, c.oi, c._i, c.ui, c.ci, a, c.di, [c.ft, 0, 0, c.ft], a)
              : Jt(o, c.fi, c._i, c.ui, c.ci, a, c.di, [0, c.ft, c.ft, 0], a),
            this.qt.pi &&
              ((o.fillStyle = i), o.fillRect(c.fi, c.mi, c.wi - c.fi, c.Mi)),
            this.qt.gi &&
              ((o.fillStyle = t.D),
              o.fillRect(s.li ? c.bi - c.di : 0, c._i, c.di, c.Si - c._i)),
            s
          );
        });
      e.useMediaCoordinateSpace(({ context: e }) => {
        let n = o.xi;
        ((e.font = t.k),
          (e.textAlign = o.li ? `right` : `left`),
          (e.textBaseline = `middle`),
          (e.fillStyle = i),
          e.fillText(this.qt.ri, n.Ci, (n._i + n.Si) / 2 + n.yi));
      });
    }
    hi(e, t, n, r) {
      let {
          context: i,
          bitmapSize: a,
          mediaSize: o,
          horizontalPixelRatio: s,
          verticalPixelRatio: c,
        } = e,
        l = this.qt.pi || !this.qt.Pi ? t.C : 0,
        u = this.qt.ki ? t.S : 0,
        d = t.A + this.ei.Ti,
        f = t.V + this.ei.Ri,
        p = t.I,
        m = t.B,
        h = this.qt.ri,
        g = t.P,
        _ = n.Di(i, h),
        v = Math.ceil(n.Vi(i, h)),
        y = g + d + f,
        b = t.S + p + m + v + l,
        x = Math.max(1, Math.floor(c)),
        S = Math.round(y * c);
      S % 2 != x % 2 && (S += 1);
      let C = u > 0 ? Math.max(1, Math.floor(u * s)) : 0,
        w = Math.round(b * s),
        T = Math.round(l * s),
        E = this.ei.Ii ?? this.ei.Bi ?? this.ei.Ai,
        D = Math.round(E * c) - Math.floor(0.5 * c),
        O = Math.floor(D + x / 2 - S / 2),
        k = O + S,
        A = r === `right`,
        j = A ? o.width - u : u,
        M = A ? a.width - C : C,
        N,
        P,
        ee;
      return (
        A
          ? ((N = M - w), (P = M - T), (ee = j - l - p - u))
          : ((N = M + w), (P = M + T), (ee = j + l + p)),
        {
          li: A,
          ai: {
            _i: O,
            mi: D,
            Si: k,
            ui: w,
            ci: S,
            ft: 2 * s,
            di: C,
            oi: N,
            fi: M,
            wi: P,
            Mi: x,
            bi: a.width,
          },
          xi: { _i: O / c, Si: k / c, Ci: ee, yi: _ },
        }
      );
    }
  },
  Zt = class {
    constructor(e) {
      ((this.Ei = { Ai: 0, G: `#000`, Ri: 0, Ti: 0 }),
        (this.Li = {
          ri: ``,
          Vt: !1,
          pi: !0,
          Pi: !1,
          Ht: ``,
          R: `#FFF`,
          gi: !1,
          ki: !1,
        }),
        (this.Oi = {
          ri: ``,
          Vt: !1,
          pi: !1,
          Pi: !0,
          Ht: ``,
          R: `#FFF`,
          gi: !0,
          ki: !0,
        }),
        (this.xt = !0),
        (this.zi = new (e || Xt)(this.Li, this.Ei)),
        (this.Ni = new (e || Xt)(this.Oi, this.Ei)));
    }
    ri() {
      return (this.Fi(), this.Li.ri);
    }
    Ai() {
      return (this.Fi(), this.Ei.Ai);
    }
    Pt() {
      this.xt = !0;
    }
    $t(e, t = !1) {
      return Math.max(this.zi.$t(e, t), this.Ni.$t(e, t));
    }
    Wi() {
      return this.Ei.Ii ?? null;
    }
    Hi() {
      return this.Ei.Ii ?? this.Ei.Bi ?? this.Ai();
    }
    Ui(e) {
      this.Ei.Bi = e ?? void 0;
    }
    $i() {
      return (this.Fi(), this.Li.Vt || this.Oi.Vt);
    }
    ji() {
      return (this.Fi(), this.Li.Vt);
    }
    Tt(e) {
      return (
        this.Fi(),
        (this.Li.pi = this.Li.pi && e.N().ticksVisible),
        (this.Oi.pi = this.Oi.pi && e.N().ticksVisible),
        this.zi.ht(this.Li, this.Ei),
        this.Ni.ht(this.Oi, this.Ei),
        this.zi
      );
    }
    qi() {
      return (
        this.Fi(),
        this.zi.ht(this.Li, this.Ei),
        this.Ni.ht(this.Oi, this.Ei),
        this.Ni
      );
    }
    Fi() {
      this.xt &&
        ((this.Li.pi = !0),
        (this.Oi.pi = !1),
        this.Yi(this.Li, this.Oi, this.Ei));
    }
  },
  Qt = class extends Zt {
    constructor(e, t, n) {
      (super(), (this.Jt = e), (this.Ki = t), (this.Zi = n));
    }
    Yi(e, t, n) {
      if (((e.Vt = !1), this.Jt.N().mode === 2)) return;
      let r = this.Jt.N().horzLine;
      if (!r.labelVisible) return;
      let i = this.Ki.Lt();
      if (!this.Jt.Vt() || this.Ki.Gi() || i === null) return;
      let a = this.Ki.Xi().Z(r.labelBackgroundColor);
      ((n.G = a.G), (e.R = a.X));
      let o = (2 / 12) * this.Ki.P();
      ((n.Ti = o), (n.Ri = o));
      let s = this.Zi(this.Ki);
      ((n.Ai = s.Ai), (e.ri = this.Ki.Ji(s.Mt, i)), (e.Vt = !0));
    }
  },
  $t = /[1-9]/g,
  en = class {
    constructor() {
      this.qt = null;
    }
    ht(e) {
      this.qt = e;
    }
    st(e, t) {
      if (this.qt === null || !1 === this.qt.Vt || this.qt.ri.length === 0)
        return;
      let n = e.useMediaCoordinateSpace(
        ({ context: e }) => (
          (e.font = t.k),
          Math.round(t.Qi.Vi(e, Q(this.qt).ri, $t))
        ),
      );
      if (n <= 0) return;
      let r = t.tn,
        i = n + 2 * r,
        a = i / 2,
        o = this.qt.nn,
        s = this.qt.Ai,
        c = Math.floor(s - a) + 0.5;
      c < 0
        ? ((s += Math.abs(0 - c)), (c = Math.floor(s - a) + 0.5))
        : c + i > o &&
          ((s -= Math.abs(o - (c + i))), (c = Math.floor(s - a) + 0.5));
      let l = c + i,
        u = Math.ceil(0 + t.S + t.C + t.A + t.P + t.V);
      (e.useBitmapCoordinateSpace(
        ({ context: e, horizontalPixelRatio: n, verticalPixelRatio: r }) => {
          let i = Q(this.qt);
          e.fillStyle = i.G;
          let a = Math.round(c * n),
            o = Math.round(0 * r),
            s = Math.round(l * n),
            d = Math.round(u * r),
            f = Math.round(2 * n);
          if (
            (e.beginPath(),
            e.moveTo(a, o),
            e.lineTo(a, d - f),
            e.arcTo(a, d, a + f, d, f),
            e.lineTo(s - f, d),
            e.arcTo(s, d, s, d - f, f),
            e.lineTo(s, o),
            e.fill(),
            i.pi)
          ) {
            let a = Math.round(i.Ai * n),
              s = o,
              c = Math.round((s + t.C) * r);
            e.fillStyle = i.R;
            let l = Math.max(1, Math.floor(n)),
              u = Math.floor(0.5 * n);
            e.fillRect(a - u, s, l, c - s);
          }
        },
      ),
        e.useMediaCoordinateSpace(({ context: e }) => {
          let n = Q(this.qt),
            i = 0 + t.S + t.C + t.A + t.P / 2;
          ((e.font = t.k),
            (e.textAlign = `left`),
            (e.textBaseline = `middle`),
            (e.fillStyle = n.R));
          let a = t.Qi.Di(e, `Apr0`);
          (e.translate(c + r, i + a), e.fillText(n.ri, 0, 0));
        }));
    }
  },
  tn = class {
    constructor(e, t, n) {
      ((this.xt = !0),
        (this.Xt = new en()),
        (this.Gt = {
          Vt: !1,
          G: `#4c525e`,
          R: `white`,
          ri: ``,
          nn: 0,
          Ai: NaN,
          pi: !0,
        }),
        (this.Ct = e),
        (this.sn = t),
        (this.Zi = n));
    }
    Pt() {
      this.xt = !0;
    }
    Tt() {
      return ((this.xt &&= (this.Rt(), !1)), this.Xt.ht(this.Gt), this.Xt);
    }
    Rt() {
      let e = this.Gt;
      if (((e.Vt = !1), this.Ct.N().mode === 2)) return;
      let t = this.Ct.N().vertLine;
      if (!t.labelVisible) return;
      let n = this.sn.At();
      if (n.Gi()) return;
      e.nn = n.nn();
      let r = this.Zi();
      if (r === null) return;
      e.Ai = r.Ai;
      let i = n.en(this.Ct.Bt());
      ((e.ri = n.rn(Q(i))), (e.Vt = !0));
      let a = this.sn.Xi().Z(t.labelBackgroundColor);
      ((e.G = a.G), (e.R = a.X), (e.pi = n.N().ticksVisible));
    }
  },
  nn = class {
    constructor() {
      ((this.hn = null), (this.an = 0));
    }
    ln() {
      return this.an;
    }
    _n(e) {
      this.an = e;
    }
    Ft() {
      return this.hn;
    }
    un(e) {
      this.hn = e;
    }
    cn(e) {
      return [];
    }
    dn() {
      return [];
    }
    Vt() {
      return !0;
    }
  },
  rn;
(function (e) {
  ((e[(e.Normal = 0)] = `Normal`),
    (e[(e.Magnet = 1)] = `Magnet`),
    (e[(e.Hidden = 2)] = `Hidden`),
    (e[(e.MagnetOHLC = 3)] = `MagnetOHLC`));
})((rn ||= {}));
var an = class extends nn {
  constructor(e, t) {
    (super(),
      (this.yt = null),
      (this.fn = NaN),
      (this.pn = 0),
      (this.vn = !1),
      (this.mn = new Map()),
      (this.wn = !1),
      (this.Mn = new WeakMap()),
      (this.gn = new WeakMap()),
      (this.bn = NaN),
      (this.Sn = NaN),
      (this.xn = NaN),
      (this.Cn = NaN),
      (this.sn = e),
      (this.yn = t),
      (this.Pn = ((e, t) => (n) => {
        let r = t(),
          i = e();
        if (n === Q(this.yt).kn()) return { Mt: i, Ai: r };
        {
          let e = Q(n.Lt());
          return { Mt: n.Tn(r, e), Ai: r };
        }
      })(
        () => this.fn,
        () => this.Sn,
      )));
    let n = ((e, t) => () => {
      let n = this.sn.At().Rn(e()),
        r = t();
      return n && Number.isFinite(r) ? { wt: n, Ai: r } : null;
    })(
      () => this.pn,
      () => this.ni(),
    );
    this.Dn = new tn(this, e, n);
  }
  N() {
    return this.yn;
  }
  Vn(e, t) {
    ((this.xn = e), (this.Cn = t));
  }
  In() {
    ((this.xn = NaN), (this.Cn = NaN));
  }
  Bn() {
    return this.xn;
  }
  An() {
    return this.Cn;
  }
  En(e, t, n) {
    ((this.wn ||= !0), (this.vn = !0), this.Ln(e, t, n));
  }
  Bt() {
    return this.pn;
  }
  ni() {
    return this.bn;
  }
  si() {
    return this.Sn;
  }
  Vt() {
    return this.vn;
  }
  On() {
    ((this.vn = !1),
      this.zn(),
      (this.fn = NaN),
      (this.bn = NaN),
      (this.Sn = NaN),
      (this.yt = null),
      this.In(),
      this.Nn());
  }
  Fn(e) {
    if (!this.yn.doNotSnapToHiddenSeriesIndices) return e;
    let t = this.sn,
      n = t.At(),
      r = null,
      i = null;
    for (let n of t.Wn()) {
      let t = n.Un().Hn(e, -1);
      if (t) {
        if (t.$n === e) return e;
        (r === null || t.$n > r) && (r = t.$n);
      }
      let a = n.Un().Hn(e, 1);
      if (a) {
        if (a.$n === e) return e;
        (i === null || a.$n < i) && (i = a.$n);
      }
    }
    let a = [r, i].filter(kt);
    if (a.length === 0) return e;
    let o = n.jt(e),
      s = a.map((e) => Math.abs(o - n.jt(e)));
    return a[s.indexOf(Math.min(...s))];
  }
  jn(e) {
    let t = this.Mn.get(e);
    t || ((t = new Wt(this, e)), this.Mn.set(e, t));
    let n = this.gn.get(e);
    return (n || ((n = new Ht(this.sn, this, e)), this.gn.set(e, n)), [t, n]);
  }
  ti(e) {
    return e === this.yt && this.yn.horzLine.visible;
  }
  ii() {
    return this.yn.vertLine.visible;
  }
  qn(e, t) {
    (this.vn && this.yt === e) || this.mn.clear();
    let n = [];
    return (this.yt === e && n.push(this.Yn(this.mn, t, this.Pn)), n);
  }
  dn() {
    return this.vn ? [this.Dn] : [];
  }
  Kn() {
    return this.yt;
  }
  Nn() {
    (this.sn.Zn().forEach((e) => {
      (this.Mn.get(e)?.Pt(), this.gn.get(e)?.Pt());
    }),
      this.mn.forEach((e) => e.Pt()),
      this.Dn.Pt());
  }
  Gn(e) {
    return e && !e.kn().Gi() ? e.kn() : null;
  }
  Ln(e, t, n) {
    this.Xn(e, t, n) && this.Nn();
  }
  Xn(e, t, n) {
    let r = this.bn,
      i = this.Sn,
      a = this.fn,
      o = this.pn,
      s = this.yt,
      c = this.Gn(n);
    ((this.pn = e),
      (this.bn = isNaN(e) ? NaN : this.sn.At().jt(e)),
      (this.yt = n));
    let l = c === null ? null : c.Lt();
    return (
      c !== null && l !== null
        ? ((this.fn = t), (this.Sn = c.Nt(t, l)))
        : ((this.fn = NaN), (this.Sn = NaN)),
      r !== this.bn ||
        i !== this.Sn ||
        o !== this.pn ||
        a !== this.fn ||
        s !== this.yt
    );
  }
  zn() {
    let e = this.sn
        .Jn()
        .map((e) => e.Un().Qn())
        .filter(kt),
      t = e.length === 0 ? null : Math.max(...e);
    this.pn = t === null ? NaN : t;
  }
  Yn(e, t, n) {
    let r = e.get(t);
    return (r === void 0 && ((r = new Qt(this, t, n)), e.set(t, r)), r);
  }
};
function on(e) {
  return e === `left` || e === `right`;
}
var sn = class e {
    constructor(e) {
      ((this.ts = new Map()), (this.ns = []), (this.ss = e));
    }
    es(e, t) {
      let n = (function (e, t) {
        return e === void 0
          ? t
          : { rs: Math.max(e.rs, t.rs), hs: e.hs || t.hs };
      })(this.ts.get(e), t);
      this.ts.set(e, n);
    }
    ls() {
      return this.ss;
    }
    _s(e) {
      let t = this.ts.get(e);
      return t === void 0
        ? { rs: this.ss }
        : { rs: Math.max(this.ss, t.rs), hs: t.hs };
    }
    us() {
      (this.cs(), (this.ns = [{ ds: 0 }]));
    }
    fs(e) {
      (this.cs(), (this.ns = [{ ds: 1, Wt: e }]));
    }
    ps(e) {
      (this.vs(), this.ns.push({ ds: 5, Wt: e }));
    }
    cs() {
      (this.vs(), this.ns.push({ ds: 6 }));
    }
    ws() {
      (this.cs(), (this.ns = [{ ds: 4 }]));
    }
    Ms(e) {
      (this.cs(), this.ns.push({ ds: 2, Wt: e }));
    }
    gs(e) {
      (this.cs(), this.ns.push({ ds: 3, Wt: e }));
    }
    bs() {
      return this.ns;
    }
    Ss(e) {
      for (let t of e.ns) this.xs(t);
      ((this.ss = Math.max(this.ss, e.ss)),
        e.ts.forEach((e, t) => {
          this.es(t, e);
        }));
    }
    static Cs() {
      return new e(2);
    }
    static ys() {
      return new e(3);
    }
    xs(e) {
      switch (e.ds) {
        case 0:
          this.us();
          break;
        case 1:
          this.fs(e.Wt);
          break;
        case 2:
          this.Ms(e.Wt);
          break;
        case 3:
          this.gs(e.Wt);
          break;
        case 4:
          this.ws();
          break;
        case 5:
          this.ps(e.Wt);
          break;
        case 6:
          this.vs();
      }
    }
    vs() {
      let e = this.ns.findIndex((e) => e.ds === 5);
      e !== -1 && this.ns.splice(e, 1);
    }
  },
  cn = class {
    formatTickmarks(e) {
      return e.map((e) => this.format(e));
    }
  },
  ln = `.`;
function un(e, t) {
  if (!wt(e)) return `n/a`;
  if (!Tt(t) || t < 0 || t > 16) throw TypeError(`invalid length`);
  return t === 0 ? e.toString() : (`0000000000000000` + e.toString()).slice(-t);
}
var dn = class extends cn {
    constructor(e, t) {
      if ((super(), (t ||= 1), (wt(e) && Tt(e)) || (e = 100), e < 0))
        throw TypeError(`invalid base`);
      ((this.Ki = e), (this.Ps = t), this.ks());
    }
    format(e) {
      let t = e < 0 ? `−` : ``;
      return ((e = Math.abs(e)), t + this.Ts(e));
    }
    ks() {
      if (((this.Rs = 0), this.Ki > 0 && this.Ps > 0)) {
        let e = this.Ki;
        for (; e > 1;) ((e /= 10), this.Rs++);
      }
    }
    Ts(e) {
      let t = this.Ki / this.Ps,
        n = Math.floor(e),
        r = ``,
        i = this.Rs === void 0 ? NaN : this.Rs;
      if (t > 1) {
        let a = +(Math.round(e * t) - n * t).toFixed(this.Rs);
        (a >= t && ((a -= t), (n += 1)),
          (r = ln + un(+a.toFixed(this.Rs) * this.Ps, i)));
      } else ((n = Math.round(e * t) / t), i > 0 && (r = ln + un(0, i)));
      return n.toFixed(0) + r;
    }
  },
  fn = class extends dn {
    constructor(e = 100) {
      super(e);
    }
    format(e) {
      return `${super.format(e)}%`;
    }
  },
  pn = class extends cn {
    constructor(e) {
      (super(), (this.Ds = e));
    }
    format(e) {
      let t = ``;
      return (
        e < 0 && ((t = `-`), (e = -e)),
        e < 995
          ? t + this.Vs(e)
          : e < 999995
            ? t + this.Vs(e / 1e3) + `K`
            : e < 999999995
              ? ((e = 1e3 * Math.round(e / 1e3)), t + this.Vs(e / 1e6) + `M`)
              : ((e = 1e6 * Math.round(e / 1e6)), t + this.Vs(e / 1e9) + `B`)
      );
    }
    Vs(e) {
      let t,
        n = 10 ** this.Ds;
      return (
        (t =
          (e = Math.round(e * n) / n) >= 1e-15 && e < 1
            ? e.toFixed(this.Ds).replace(/\.?0+$/, ``)
            : String(e)),
        t.replace(/(\.[1-9]*)0+$/, (e, t) => t)
      );
    }
  },
  mn = /[2-9]/g,
  hn = class {
    constructor(e = 50) {
      ((this.Is = 0),
        (this.Bs = 1),
        (this.As = 1),
        (this.Es = {}),
        (this.Ls = new Map()),
        (this.Os = e));
    }
    zs() {
      ((this.Is = 0),
        this.Ls.clear(),
        (this.Bs = 1),
        (this.As = 1),
        (this.Es = {}));
    }
    Vi(e, t, n) {
      return this.Ns(e, t, n).width;
    }
    Di(e, t, n) {
      let r = this.Ns(e, t, n);
      return (
        ((r.actualBoundingBoxAscent || 0) - (r.actualBoundingBoxDescent || 0)) /
        2
      );
    }
    Ns(e, t, n) {
      let r = n || mn,
        i = String(t).replace(r, `0`);
      if (this.Ls.has(i)) return Z(this.Ls.get(i)).Fs;
      if (this.Is === this.Os) {
        let e = this.Es[this.As];
        (delete this.Es[this.As], this.Ls.delete(e), this.As++, this.Is--);
      }
      (e.save(), (e.textBaseline = `middle`));
      let a = e.measureText(i);
      return (
        e.restore(),
        (a.width === 0 && t.length) ||
          (this.Ls.set(i, { Fs: a, Ws: this.Bs }),
          (this.Es[this.Bs] = i),
          this.Is++,
          this.Bs++),
        a
      );
    }
  },
  gn = class {
    constructor(e) {
      ((this.Hs = null), (this.M = null), (this.Us = `right`), (this.$s = e));
    }
    js(e, t, n) {
      ((this.Hs = e), (this.M = t), (this.Us = n));
    }
    st(e) {
      this.M !== null &&
        this.Hs !== null &&
        this.Hs.st(e, this.M, this.$s, this.Us);
    }
  },
  _n = class {
    constructor(e, t, n) {
      ((this.qs = e),
        (this.$s = new hn(50)),
        (this.Ys = t),
        (this.O = n),
        (this.F = -1),
        (this.Xt = new gn(this.$s)));
    }
    Tt() {
      let e = this.O.Ks(this.Ys);
      if (e === null) return null;
      let t = e.Zs(this.Ys) ? e.Gs() : this.Ys.Ft();
      if (t === null) return null;
      let n = e.Xs(t);
      if (n === `overlay`) return null;
      let r = this.O.Js();
      return (
        r.P !== this.F && ((this.F = r.P), this.$s.zs()),
        this.Xt.js(this.qs.qi(), r, n),
        this.Xt
      );
    }
  },
  vn = 7,
  yn = class extends Rt {
    constructor() {
      (super(...arguments), (this.qt = null));
    }
    ht(e) {
      this.qt = e;
    }
    Qs(e, t) {
      if (!this.qt?.Vt) return null;
      let { ut: n, ct: r, te: i = vn, ie: a } = this.qt;
      return t >= n - r - i && t <= n + r + i
        ? { ne: this.qt, se: Math.abs(t - n), ee: 2, re: `price-line`, ie: a }
        : null;
    }
    et({
      context: e,
      bitmapSize: t,
      horizontalPixelRatio: n,
      verticalPixelRatio: r,
    }) {
      if (this.qt === null || !1 === this.qt.Vt) return;
      let i = Math.round(this.qt.ut * r);
      i < 0 ||
        i > t.height ||
        ((e.lineCap = `butt`),
        (e.strokeStyle = this.qt.R),
        (e.lineWidth = Math.floor(this.qt.ct * n)),
        yt(e, this.qt.Zt),
        bt(e, i, 0, t.width));
    }
  },
  bn = class {
    constructor(e) {
      ((this.he = { ut: 0, R: `rgba(0, 0, 0, 0)`, ct: 1, Zt: 0, Vt: !1 }),
        (this.ae = new yn()),
        (this.xt = !0),
        (this.le = e),
        (this.oe = e.Qt()),
        this.ae.ht(this.he));
    }
    Pt() {
      this.xt = !0;
    }
    Tt() {
      return this.le.Vt() ? ((this.xt &&= (this._e(), !1)), this.ae) : null;
    }
  },
  xn = class extends bn {
    constructor(e) {
      super(e);
    }
    _e() {
      this.he.Vt = !1;
      let e = this.le.Ft(),
        t = e.ue().ue;
      if (t !== 2 && t !== 3) return;
      let n = this.le.N();
      if (!n.baseLineVisible || !this.le.Vt()) return;
      let r = this.le.Lt();
      r !== null &&
        ((this.he.Vt = !0),
        (this.he.ut = e.Nt(r.Wt, r.Wt)),
        (this.he.R = n.baseLineColor),
        (this.he.ct = n.baseLineWidth),
        (this.he.Zt = n.baseLineStyle));
    }
  },
  Sn = class extends Rt {
    constructor() {
      (super(...arguments), (this.qt = null));
    }
    ht(e) {
      this.qt = e;
    }
    ce() {
      return this.qt;
    }
    et({ context: e, horizontalPixelRatio: t, verticalPixelRatio: n }) {
      let r = this.qt;
      if (r === null) return;
      let i = Math.max(1, Math.floor(t)),
        a = (i % 2) / 2,
        o = Math.round(r.de.x * t) + a,
        s = r.de.y * n;
      ((e.fillStyle = r.fe), e.beginPath());
      let c = Math.max(2, 1.5 * r.pe) * t;
      (e.arc(o, s, c, 0, 2 * Math.PI, !1),
        e.fill(),
        (e.fillStyle = r.ve),
        e.beginPath(),
        e.arc(o, s, r.ft * t, 0, 2 * Math.PI, !1),
        e.fill(),
        (e.lineWidth = i),
        (e.strokeStyle = r.me),
        e.beginPath(),
        e.arc(o, s, r.ft * t + i / 2, 0, 2 * Math.PI, !1),
        e.stroke());
    }
  },
  Cn = [
    { we: 0, Me: 0.25, ge: 4, be: 10, Se: 0.25, xe: 0, Ce: 0.4, ye: 0.8 },
    { we: 0.25, Me: 0.525, ge: 10, be: 14, Se: 0, xe: 0, Ce: 0.8, ye: 0 },
    { we: 0.525, Me: 1, ge: 14, be: 14, Se: 0, xe: 0, Ce: 0, ye: 0 },
  ],
  wn = class {
    constructor(e) {
      ((this.Xt = new Sn()),
        (this.xt = !0),
        (this.Pe = !0),
        (this.ke = performance.now()),
        (this.Te = this.ke - 1),
        (this.Re = e));
    }
    De() {
      ((this.Te = this.ke - 1), this.Pt());
    }
    Ve() {
      if ((this.Pt(), this.Re.N().lastPriceAnimation === 2)) {
        let e = performance.now(),
          t = this.Te - e;
        if (t > 0) return void (t < 650 && (this.Te += 2600));
        ((this.ke = e), (this.Te = e + 2600));
      }
    }
    Pt() {
      this.xt = !0;
    }
    Ie() {
      this.Pe = !0;
    }
    Vt() {
      return this.Re.N().lastPriceAnimation !== 0;
    }
    Be() {
      switch (this.Re.N().lastPriceAnimation) {
        case 0:
          return !1;
        case 1:
          return !0;
        case 2:
          return performance.now() <= this.Te;
      }
    }
    Tt() {
      return (
        this.xt
          ? (this.Rt(), (this.xt = !1), (this.Pe = !1))
          : (this.Pe &&= (this.Ae(), !1)),
        this.Xt
      );
    }
    Rt() {
      this.Xt.ht(null);
      let e = this.Re.Qt().At(),
        t = e.Ee(),
        n = this.Re.Lt();
      if (t === null || n === null) return;
      let r = this.Re.Le(!0);
      if (r.Oe || !t.ze(r.$n)) return;
      let i = { x: e.jt(r.$n), y: this.Re.Ft().Nt(r.Mt, n.Wt) },
        a = r.R,
        o = this.Re.N().lineWidth,
        s = this.Ne(this.Fe(), a);
      this.Xt.ht({ fe: a, pe: o, ve: s.ve, me: s.me, ft: s.ft, de: i });
    }
    Ae() {
      let e = this.Xt.ce();
      if (e !== null) {
        let t = this.Ne(this.Fe(), e.fe);
        ((e.ve = t.ve), (e.me = t.me), (e.ft = t.ft));
      }
    }
    Fe() {
      return this.Be() ? performance.now() - this.ke : 2599;
    }
    We(e, t, n, r) {
      let i = n + (r - n) * t;
      return this.Re.Qt().Xi().Y(e, i);
    }
    Ne(e, t) {
      let n = (e % 2600) / 2600,
        r;
      for (let e of Cn)
        if (n >= e.we && n <= e.Me) {
          r = e;
          break;
        }
      X(r !== void 0, `Last price animation internal logic error`);
      let i = (n - r.we) / (r.Me - r.we);
      return {
        ve: this.We(t, i, r.Se, r.xe),
        me: this.We(t, i, r.Ce, r.ye),
        ft: ((a = i), (o = r.ge), (s = r.be), o + (s - o) * a),
      };
      var a, o, s;
    }
  },
  Tn = class extends bn {
    constructor(e) {
      super(e);
    }
    _e() {
      let e = this.he;
      e.Vt = !1;
      let t = this.le.N();
      if (!t.priceLineVisible || !this.le.Vt()) return;
      let n = this.le.Le(t.priceLineSource === 0);
      n.Oe ||
        ((e.Vt = !0),
        (e.ut = n.Ai),
        (e.R = this.le.He(n.R)),
        (e.ct = t.priceLineWidth),
        (e.Zt = t.priceLineStyle));
    }
  },
  En = class extends Zt {
    constructor(e) {
      (super(), (this.Jt = e));
    }
    Yi(e, t, n) {
      ((e.Vt = !1), (t.Vt = !1));
      let r = this.Jt;
      if (!r.Vt()) return;
      let i = r.N(),
        a = i.lastValueVisible,
        o = r.Ue() !== ``,
        s = i.seriesLastValueMode === 0,
        c = r.Le(!1);
      if (c.Oe) return;
      (a && ((e.ri = this.$e(c, a, s)), (e.Vt = e.ri.length !== 0)),
        (o || s) && ((t.ri = this.je(c, a, o, s)), (t.Vt = t.ri.length > 0)));
      let l = r.He(c.R),
        u = this.Jt.Qt().Xi().Z(l);
      ((n.G = u.G),
        (n.Ai = c.Ai),
        (t.Ht = r.Qt().Ut(c.Ai / r.Ft().$t())),
        (e.Ht = l),
        (e.R = u.X),
        (t.R = u.X));
    }
    je(e, t, n, r) {
      let i = ``,
        a = this.Jt.Ue();
      return (
        n && a.length !== 0 && (i += `${a} `),
        t && r && (i += this.Jt.Ft().qe() ? e.Ye : e.Ke),
        i.trim()
      );
    }
    $e(e, t, n) {
      return t ? (n ? (this.Jt.Ft().qe() ? e.Ke : e.Ye) : e.ri) : ``;
    }
  };
function Dn(e, t, n, r) {
  let i = Number.isFinite(t),
    a = Number.isFinite(n);
  return i && a ? e(t, n) : i || a ? (i ? t : n) : r;
}
var On = class e {
    constructor(e, t) {
      ((this.Ze = e), (this.Ge = t));
    }
    Xe(e) {
      return e !== null && this.Ze === e.Ze && this.Ge === e.Ge;
    }
    Je() {
      return new e(this.Ze, this.Ge);
    }
    Qe() {
      return this.Ze;
    }
    tr() {
      return this.Ge;
    }
    ir() {
      return this.Ge - this.Ze;
    }
    Gi() {
      return (
        this.Ge === this.Ze || Number.isNaN(this.Ge) || Number.isNaN(this.Ze)
      );
    }
    Ss(t) {
      return t === null
        ? this
        : new e(
            Dn(Math.min, this.Qe(), t.Qe(), -1 / 0),
            Dn(Math.max, this.tr(), t.tr(), 1 / 0),
          );
    }
    nr(e) {
      if (!wt(e) || this.Ge - this.Ze === 0) return;
      let t = 0.5 * (this.Ge + this.Ze),
        n = this.Ge - t,
        r = this.Ze - t;
      ((n *= e), (r *= e), (this.Ge = t + n), (this.Ze = t + r));
    }
    sr(e) {
      wt(e) && ((this.Ge += e), (this.Ze += e));
    }
    er() {
      return { minValue: this.Ze, maxValue: this.Ge };
    }
    static rr(t) {
      return t === null ? null : new e(t.minValue, t.maxValue);
    }
  },
  kn = class e {
    constructor(e, t) {
      ((this.hr = e), (this.ar = t || null));
    }
    lr() {
      return this.hr;
    }
    _r() {
      return this.ar;
    }
    er() {
      return {
        priceRange: this.hr === null ? null : this.hr.er(),
        margins: this.ar || void 0,
      };
    }
    static rr(t) {
      return t === null ? null : new e(On.rr(t.priceRange), t.margins);
    }
  },
  An = [2, 4, 8, 16, 32, 64, 128, 256, 512],
  jn = `Custom series with conflation reducer must have a priceValueBuilder method`,
  Mn = class extends bn {
    constructor(e, t) {
      (super(e), (this.ur = t));
    }
    _e() {
      let e = this.he;
      e.Vt = !1;
      let t = this.ur.N();
      if (!this.le.Vt() || !t.lineVisible) return;
      let n = this.ur.cr();
      n !== null &&
        ((e.Vt = !0),
        (e.ut = n),
        (e.R = t.color),
        (e.ct = t.lineWidth),
        (e.Zt = t.lineStyle),
        (e.te = t.hitTestTolerance),
        (e.ie = this.ur.N().id));
    }
  },
  Nn = class extends Zt {
    constructor(e, t) {
      (super(), (this.Re = e), (this.ur = t));
    }
    Yi(e, t, n) {
      ((e.Vt = !1), (t.Vt = !1));
      let r = this.ur.N(),
        i = r.axisLabelVisible,
        a = r.title !== ``,
        o = this.Re;
      if (!i || !o.Vt()) return;
      let s = this.ur.cr();
      if (s === null) return;
      (a && ((t.ri = r.title), (t.Vt = !0)),
        (t.Ht = o.Qt().Ut(s / o.Ft().$t())),
        (e.ri = this.dr(r.price)),
        (e.Vt = !0));
      let c = this.Re.Qt()
        .Xi()
        .Z(r.axisLabelColor || r.color);
      n.G = c.G;
      let l = r.axisLabelTextColor || c.X;
      ((e.R = l), (t.R = l), (n.Ai = s));
    }
    dr(e) {
      let t = this.Re.Lt();
      return t === null ? `` : this.Re.Ft().Ji(e, t.Wt);
    }
  },
  Pn = class {
    constructor(e, t) {
      ((this.Re = e),
        (this.yn = t),
        (this.pr = new Mn(e, this)),
        (this.qs = new Nn(e, this)),
        (this.vr = new _n(this.qs, e, e.Qt())));
    }
    mr(e) {
      (Ct(this.yn, e), this.Pt(), this.Re.Qt().wr());
    }
    N() {
      return this.yn;
    }
    Mr() {
      return this.pr;
    }
    gr() {
      return this.vr;
    }
    br() {
      return this.qs;
    }
    Pt() {
      (this.pr.Pt(), this.qs.Pt());
    }
    cr() {
      let e = this.Re,
        t = e.Ft();
      if (e.Qt().At().Gi() || t.Gi()) return null;
      let n = e.Lt();
      return n === null ? null : t.Nt(this.yn.price, n.Wt);
    }
  },
  Fn = class {
    constructor() {
      this.Sr = new WeakMap();
    }
    Cr(e, t, n) {
      let r = (1 / t) * n;
      if (e >= r) return 1;
      let i = r / e;
      return Math.min(2 ** Math.floor(Math.log2(i)), 512);
    }
    yr(e, t, n, r = !1, i) {
      if (e.length === 0 || t <= 1) return e;
      let a = this.Pr(t);
      if (a <= 1) return e;
      let o = this.kr(e),
        s = o.Tr.get(a);
      return (
        s !== void 0 || ((s = this.Rr(e, a, n, r, i, o.Tr)), o.Tr.set(a, s)),
        s
      );
    }
    Dr(e, t, n, r, i = !1, a) {
      if (n < 1 || e.length === 0) return e;
      let o = this.kr(e),
        s = o.Tr.get(n);
      if (!s) return this.yr(e, n, r, i, a);
      let c = this.Vr(e, t, n, s, i, r, a);
      return (o.Tr.set(n, c), c);
    }
    Pr(e) {
      if (e <= 2) return 2;
      for (let t of An) if (e <= t) return t;
      return 512;
    }
    Ir(e) {
      if (e.length === 0) return 0;
      let t = e[0],
        n = e[e.length - 1];
      return 31 * e.length + 17 * t.$n + 13 * n.$n;
    }
    Rr(e, t, n, r = !1, i, a = new Map()) {
      if (t === 2) return this.Br(e, 2, n, r, i);
      let o = t / 2,
        s = a.get(o);
      return (
        s || ((s = this.Rr(e, o, n, r, i, a)), a.set(o, s)),
        this.Ar(s, n, r, i)
      );
    }
    Br(e, t, n, r = !1, i) {
      let a = this.Er(e, t, n, r, i);
      return this.Lr(a, r);
    }
    Ar(e, t, n = !1, r) {
      let i = this.Er(e, 2, t, n, r);
      return this.Lr(i, n);
    }
    Er(e, t, n, r = !1, i) {
      let a = [];
      for (let o = 0; o < e.length; o += t)
        if (e.length - o >= t) {
          let t = this.Or(e[o], e[o + 1], n, r, i);
          ((t.zr = !1), a.push(t));
        } else if (a.length === 0) a.push(this.Nr(e[o], !0));
        else {
          let t = a[a.length - 1];
          a[a.length - 1] = this.Fr(t, e[o], n, r, i);
        }
      return a;
    }
    Wr(e, t) {
      return (e ?? 1) + (t ?? 1);
    }
    Or(e, t, n, r = !1, i) {
      if (!r || !n || !i) {
        let n = e.Wt[1] > t.Wt[1] ? e.Wt[1] : t.Wt[1],
          r = e.Wt[2] < t.Wt[2] ? e.Wt[2] : t.Wt[2];
        return {
          Hr: e.$n,
          Ur: t.$n,
          $r: e.wt,
          jr: t.wt,
          qr: e.Wt[0],
          Yr: n,
          Kr: r,
          Zr: t.Wt[3],
          Gr: this.Wr(e.Gr, t.Gr),
          Xr: void 0,
          zr: !1,
        };
      }
      let a = n(this.Jr(e, i), this.Jr(t, i)),
        o = i(a),
        s = o.length ? o[o.length - 1] : 0;
      return {
        Hr: e.$n,
        Ur: t.$n,
        $r: e.wt,
        jr: t.wt,
        qr: e.Wt[0],
        Yr: Math.max(e.Wt[1], s),
        Kr: Math.min(e.Wt[2], s),
        Zr: s,
        Gr: this.Wr(e.Gr, t.Gr),
        Xr: a,
        zr: !1,
      };
    }
    Fr(e, t, n, r = !1, i) {
      if (!r || !n || !i)
        return {
          Hr: e.Hr,
          Ur: t.$n,
          $r: e.$r,
          jr: t.wt,
          qr: e.qr,
          Yr: e.Yr > t.Wt[1] ? e.Yr : t.Wt[1],
          Kr: e.Kr < t.Wt[2] ? e.Kr : t.Wt[2],
          Zr: t.Wt[3],
          Gr: e.Gr + (t.Gr ?? 1),
          Xr: e.Xr,
          zr: !1,
        };
      let a = e.Xr,
        o = this.Jr(t, i),
        s = a
          ? {
              data: a,
              index: e.Hr,
              originalTime: e.$r,
              time: e.$r,
              priceValues: i(a),
            }
          : null,
        c = s ? n(s, o) : o.data,
        l = s ? i(c) : o.priceValues,
        u = l.length ? l[l.length - 1] : 0;
      return {
        Hr: e.Hr,
        Ur: t.$n,
        $r: e.$r,
        jr: t.wt,
        qr: e.qr,
        Yr: Math.max(e.Yr, u),
        Kr: Math.min(e.Kr, u),
        Zr: u,
        Gr: e.Gr + (t.Gr ?? 1),
        Xr: c,
        zr: !1,
      };
    }
    Qr(e, t, n, r, i, a, o = !1, s) {
      let c = t === r ? i : e[t];
      if (n - t === 1) return this.Nr(c, !0);
      let l = t + 1 === r ? i : e[t + 1],
        u = this.Or(c, l, a, o, s);
      for (let c = t + 2; c < n; c++) {
        let t = c === r ? i : e[c];
        u = this.Fr(u, t, a, o, s);
      }
      return u;
    }
    Jr(e, t) {
      let n = e.ce ?? {};
      return {
        data: e.ce,
        index: e.$n,
        originalTime: e.th,
        time: e.wt,
        priceValues: t(n),
      };
    }
    ih(e, t = !1) {
      let n = !0 === t,
        r = !!e.Xr;
      return {
        $n: e.Hr,
        wt: e.$r,
        th: e.$r,
        Wt: [n ? e.Zr : e.qr, e.Yr, e.Kr, e.Zr],
        Gr: e.Gr,
        ce: n ? (r ? e.Xr : { wt: e.$r }) : void 0,
      };
    }
    Lr(e, t = !1) {
      return e.map((e) => this.ih(e, t));
    }
    Vr(e, t, n, r, i = !1, a, o) {
      if (r.length === 0) return r;
      let s = e.length - 1,
        c = Math.floor(s / n) * n;
      if (Math.min(c + n, e.length) - c < n && e.length > n) {
        let r = e.slice();
        return ((r[r.length - 1] = t), this.yr(r, n, a, i, o));
      }
      if (Math.floor((s - 1) / n) === Math.floor(s / n) || r.length === 1) {
        let l = Math.min(c + n, e.length),
          u = l - c;
        if (u <= 0) return r;
        let d =
          u === 1
            ? this.Nr(c === s ? t : e[c], !0)
            : this.Qr(e, c, l, s, t, a, i, o);
        return ((r[r.length - 1] = this.ih(d, i)), r);
      }
      {
        let r = e.slice();
        return ((r[r.length - 1] = t), this.yr(r, n, a, i, o));
      }
    }
    Nr(e, t = !1) {
      return {
        Hr: e.$n,
        Ur: e.$n,
        $r: e.wt,
        jr: e.wt,
        qr: e.Wt[0],
        Yr: e.Wt[1],
        Kr: e.Wt[2],
        Zr: e.Wt[3],
        Gr: e.Gr ?? 1,
        Xr: e.ce,
        zr: t,
      };
    }
    kr(e) {
      let t = this.nh(e),
        n = this.Ir(e);
      return (t.sh !== n && (t.Tr.clear(), (t.sh = n)), t);
    }
    nh(e) {
      let t = this.Sr.get(e);
      return (
        t === void 0 &&
          ((t = { sh: this.Ir(e), Tr: new Map() }), this.Sr.set(e, t)),
        t
      );
    }
  },
  In = class extends nn {
    constructor(e) {
      (super(), (this.sn = e));
    }
    Qt() {
      return this.sn;
    }
  },
  Ln = {
    Bar: (e, t, n, r) => {
      let i = t.upColor,
        a = t.downColor,
        o = Q(e(n, r)),
        s = xt(o.Wt[0]) <= xt(o.Wt[3]);
      return { eh: o.R ?? (s ? i : a) };
    },
    Candlestick: (e, t, n, r) => {
      let i = t.upColor,
        a = t.downColor,
        o = t.borderUpColor,
        s = t.borderDownColor,
        c = t.wickUpColor,
        l = t.wickDownColor,
        u = Q(e(n, r)),
        d = xt(u.Wt[0]) <= xt(u.Wt[3]);
      return {
        eh: u.R ?? (d ? i : a),
        rh: u.Ht ?? (d ? o : s),
        hh: u.ah ?? (d ? c : l),
      };
    },
    Custom: (e, t, n, r) => ({ eh: Q(e(n, r)).R ?? t.color }),
    Area: (e, t, n, r) => {
      let i = Q(e(n, r));
      return {
        eh: i.vt ?? t.lineColor,
        vt: i.vt ?? t.lineColor,
        oh: i.oh ?? t.topColor,
        _h: i._h ?? t.bottomColor,
      };
    },
    Baseline: (e, t, n, r) => {
      let i = Q(e(n, r));
      return {
        eh: i.Wt[3] >= t.baseValue.price ? t.topLineColor : t.bottomLineColor,
        uh: i.uh ?? t.topLineColor,
        dh: i.dh ?? t.bottomLineColor,
        fh: i.fh ?? t.topFillColor1,
        ph: i.ph ?? t.topFillColor2,
        mh: i.mh ?? t.bottomFillColor1,
        wh: i.wh ?? t.bottomFillColor2,
      };
    },
    Line: (e, t, n, r) => {
      let i = Q(e(n, r));
      return { eh: i.R ?? t.color, vt: i.R ?? t.color };
    },
    Histogram: (e, t, n, r) => ({ eh: Q(e(n, r)).R ?? t.color }),
  },
  Rn = class {
    constructor(e) {
      ((this.Mh = (e, t) => (t === void 0 ? this.Re.Un().gh(e) : t.Wt)),
        (this.Re = e),
        (this.bh = Ln[e.Sh()]));
    }
    xh(e, t) {
      return this.bh(this.Mh, this.Re.N(), e, t);
    }
  };
function zn(e, t, n, r, i = 0, a = t.length) {
  let o = a - i;
  for (; 0 < o;) {
    let a = o >> 1,
      s = i + a;
    r(t[s], n) === e ? ((i = s + 1), (o -= a + 1)) : (o = a);
  }
  return i;
}
var Bn = zn.bind(null, !0),
  Vn = zn.bind(null, !1),
  Hn;
(function (e) {
  ((e[(e.NearestLeft = -1)] = `NearestLeft`),
    (e[(e.None = 0)] = `None`),
    (e[(e.NearestRight = 1)] = `NearestRight`));
})((Hn ||= {}));
var Un = 30,
  Wn = class {
    constructor() {
      ((this.Ch = []),
        (this.yh = new Map()),
        (this.Ph = new Map()),
        (this.kh = []));
    }
    Th() {
      return this.Rh() > 0 ? this.Ch[this.Ch.length - 1] : null;
    }
    Dh() {
      return this.Rh() > 0 ? this.Vh(0) : null;
    }
    Qn() {
      return this.Rh() > 0 ? this.Vh(this.Ch.length - 1) : null;
    }
    Rh() {
      return this.Ch.length;
    }
    Gi() {
      return this.Rh() === 0;
    }
    ze(e) {
      return this.Ih(e, 0) !== null;
    }
    gh(e) {
      return this.Hn(e);
    }
    Hn(e, t = 0) {
      let n = this.Ih(e, t);
      return n === null ? null : { ...this.Bh(n), $n: this.Vh(n) };
    }
    Ah() {
      return this.Ch;
    }
    Eh(e, t, n) {
      if (this.Gi()) return null;
      let r = null;
      for (let i of n) r = Gn(r, this.Lh(e, t, i));
      return r;
    }
    ht(e) {
      (this.Ph.clear(),
        this.yh.clear(),
        (this.Ch = e),
        (this.kh = e.map((e) => e.$n)));
    }
    Oh() {
      return this.kh;
    }
    Vh(e) {
      return this.Ch[e].$n;
    }
    Bh(e) {
      return this.Ch[e];
    }
    Ih(e, t) {
      let n = this.zh(e);
      if (n === null && t !== 0)
        switch (t) {
          case -1:
            return this.Nh(e);
          case 1:
            return this.Fh(e);
          default:
            throw TypeError(`Unknown search mode`);
        }
      return n;
    }
    Nh(e) {
      let t = this.Wh(e);
      return (t > 0 && --t, t !== this.Ch.length && this.Vh(t) < e ? t : null);
    }
    Fh(e) {
      let t = this.Hh(e);
      return t !== this.Ch.length && e < this.Vh(t) ? t : null;
    }
    zh(e) {
      let t = this.Wh(e);
      return t === this.Ch.length || e < this.Ch[t].$n ? null : t;
    }
    Wh(e) {
      return Bn(this.Ch, e, (e, t) => e.$n < t);
    }
    Hh(e) {
      return Vn(this.Ch, e, (e, t) => e.$n > t);
    }
    Uh(e, t, n) {
      let r = null;
      for (let i = e; i < t; i++) {
        let e = this.Ch[i].Wt[n];
        Number.isNaN(e) ||
          (r === null
            ? (r = { $h: e, jh: e })
            : (e < r.$h && (r.$h = e), e > r.jh && (r.jh = e)));
      }
      return r;
    }
    Lh(e, t, n) {
      if (this.Gi()) return null;
      let r = null,
        i = Q(this.Dh()),
        a = Q(this.Qn()),
        o = Math.max(e, i),
        s = Math.min(t, a),
        c = Math.ceil(o / Un) * Un,
        l = Math.max(c, Math.floor(s / Un) * Un);
      {
        let e = this.Wh(o),
          i = this.Hh(Math.min(s, c, t));
        r = Gn(r, this.Uh(e, i, n));
      }
      let u = this.yh.get(n);
      u === void 0 && ((u = new Map()), this.yh.set(n, u));
      for (let e = Math.max(c + 1, o); e < l; e += Un) {
        let t = Math.floor(e / Un),
          i = u.get(t);
        if (i === void 0) {
          let e = this.Wh(t * Un),
            r = this.Hh((t + 1) * Un - 1);
          ((i = this.Uh(e, r, n)), u.set(t, i));
        }
        r = Gn(r, i);
      }
      {
        let e = this.Wh(l),
          t = this.Hh(s);
        r = Gn(r, this.Uh(e, t, n));
      }
      return r;
    }
  };
function Gn(e, t) {
  return e === null
    ? t
    : t === null
      ? e
      : { $h: Math.min(e.$h, t.$h), jh: Math.max(e.jh, t.jh) };
}
function Kn() {
  return new Wn();
}
var qn = { setLineStyle: yt },
  Jn = class {
    constructor(e) {
      this.qh = e;
    }
    st(e, t, n) {
      this.qh.draw(e, qn);
    }
    Yh(e, t, n) {
      this.qh.drawBackground?.(e, qn);
    }
  },
  Yn = class {
    constructor(e) {
      ((this.Ls = null), (this.Kh = e));
    }
    Tt() {
      let e = this.Kh.renderer();
      if (e === null) return null;
      if (this.Ls?.Zh === e) return this.Ls.Gh;
      let t = new Jn(e);
      return ((this.Ls = { Zh: e, Gh: t }), t);
    }
    Xh() {
      return this.Kh.zOrder?.() ?? `normal`;
    }
  },
  Xn = class {
    constructor(e) {
      ((this.Jh = null), (this.Qh = e));
    }
    ta() {
      return this.Qh;
    }
    Nn() {
      this.Qh.updateAllViews?.();
    }
    ia() {
      let e = this.Qh.paneViews?.() ?? [];
      if (this.Jh?.Zh === e) return this.Jh.Gh;
      let t = e.map((e) => new Yn(e));
      return ((this.Jh = { Zh: e, Gh: t }), t);
    }
    Qs(e, t) {
      return this.Qh.hitTest?.(e, t) ?? null;
    }
  },
  Zn = class extends Xn {
    cn() {
      return [];
    }
    jn() {
      return this.na(`normal`);
    }
    sa() {
      return this.na(`top`);
    }
    ea() {
      return this.na(`bottom`);
    }
    na(e) {
      return this.ia().filter((t) => t.Xh() === e);
    }
  },
  Qn = class {
    constructor(e) {
      this.qh = e;
    }
    st(e, t, n) {
      this.qh.draw(e, qn);
    }
    Yh(e, t, n) {
      this.qh.drawBackground?.(e, qn);
    }
  },
  $n = class {
    constructor(e) {
      ((this.Ls = null), (this.Kh = e));
    }
    Tt() {
      let e = this.Kh.renderer();
      if (e === null) return null;
      if (this.Ls?.Zh === e) return this.Ls.Gh;
      let t = new Qn(e);
      return ((this.Ls = { Zh: e, Gh: t }), t);
    }
    Xh() {
      return this.Kh.zOrder?.() ?? `normal`;
    }
  };
function er(e) {
  return {
    ri: e.text(),
    Ai: e.coordinate(),
    Ii: e.fixedCoordinate?.(),
    R: e.textColor(),
    G: e.backColor(),
    Vt: e.visible?.() ?? !0,
    pi: e.tickVisible?.() ?? !0,
  };
}
var tr = class {
    constructor(e, t) {
      ((this.Xt = new en()), (this.ra = e), (this.ha = t));
    }
    Tt() {
      return (this.Xt.ht({ nn: this.ha.nn(), ...er(this.ra) }), this.Xt);
    }
  },
  nr = class extends Zt {
    constructor(e, t) {
      (super(), (this.ra = e), (this.Ki = t));
    }
    Yi(e, t, n) {
      let r = er(this.ra);
      ((n.G = r.G), (e.R = r.R));
      let i = (2 / 12) * this.Ki.P();
      ((n.Ti = i),
        (n.Ri = i),
        (n.Ai = r.Ai),
        (n.Ii = r.Ii),
        (e.ri = r.ri),
        (e.Vt = r.Vt),
        (e.pi = r.pi));
    }
  },
  rr = class extends Xn {
    constructor(e, t) {
      (super(e),
        (this.aa = null),
        (this.la = null),
        (this.oa = null),
        (this._a = null),
        (this.Re = t));
    }
    dn() {
      let e = this.Qh.timeAxisViews?.() ?? [];
      if (this.aa?.Zh === e) return this.aa.Gh;
      let t = this.Re.Qt().At(),
        n = e.map((e) => new tr(e, t));
      return ((this.aa = { Zh: e, Gh: n }), n);
    }
    qn() {
      let e = this.Qh.priceAxisViews?.() ?? [];
      if (this.la?.Zh === e) return this.la.Gh;
      let t = this.Re.Ft(),
        n = e.map((e) => new nr(e, t));
      return ((this.la = { Zh: e, Gh: n }), n);
    }
    ua() {
      let e = this.Qh.priceAxisPaneViews?.() ?? [];
      if (this.oa?.Zh === e) return this.oa.Gh;
      let t = e.map((e) => new $n(e));
      return ((this.oa = { Zh: e, Gh: t }), t);
    }
    ca() {
      let e = this.Qh.timeAxisPaneViews?.() ?? [];
      if (this._a?.Zh === e) return this._a.Gh;
      let t = e.map((e) => new $n(e));
      return ((this._a = { Zh: e, Gh: t }), t);
    }
    da(e, t) {
      return this.Qh.autoscaleInfo?.(e, t) ?? null;
    }
  };
function ir(e, t, n, r) {
  e.forEach((e) => {
    t(e).forEach((e) => {
      e.Xh() === n && r.push(e);
    });
  });
}
function ar(e) {
  return e.ia();
}
function or(e) {
  return e.ua();
}
function sr(e) {
  return e.ca();
}
var cr = [`Area`, `Line`, `Baseline`],
  lr = class extends In {
    constructor(e, t, n, r, i) {
      (super(e),
        (this.qt = Kn()),
        (this.pr = new Tn(this)),
        (this.fa = []),
        (this.pa = new xn(this)),
        (this.va = null),
        (this.ma = null),
        (this.wa = null),
        (this.Ma = []),
        (this.ga = new Fn()),
        (this.ba = new Map()),
        (this.Sa = null),
        (this.yn = n),
        (this.xa = t));
      let a = new En(this);
      if (
        ((this.mn = [a]),
        (this.vr = new _n(a, this, e)),
        cr.includes(this.xa) && (this.va = new wn(this)),
        this.Ca(),
        (this.Kh = r(this, this.Qt(), i)),
        this.xa === `Custom`)
      ) {
        let e = this.Kh;
        e.ya && this.Pa(e.ya);
      }
    }
    m() {
      this.wa !== null && clearTimeout(this.wa);
    }
    He(e) {
      return this.yn.priceLineColor || e;
    }
    Le(e) {
      let t = { Oe: !0 },
        n = this.Ft();
      if (this.Qt().At().Gi() || n.Gi() || this.qt.Gi()) return t;
      let r = this.Qt().At().Ee(),
        i = this.Lt();
      if (r === null || i === null) return t;
      let a, o;
      if (e) {
        let e = this.qt.Th();
        if (e === null) return t;
        ((a = e), (o = e.$n));
      } else {
        let e = this.qt.Hn(r.bi(), -1);
        if (e === null || ((a = this.qt.gh(e.$n)), a === null)) return t;
        o = e.$n;
      }
      let s = a.Wt[3],
        c = this.ka().xh(o, { Wt: a }),
        l = n.Nt(s, i.Wt);
      return {
        Oe: !1,
        Mt: s,
        ri: n.Ji(s, i.Wt),
        Ye: n.Ta(s),
        Ke: n.Ra(s, i.Wt),
        R: c.eh,
        Ai: l,
        $n: o,
      };
    }
    ka() {
      return (this.ma !== null || (this.ma = new Rn(this)), this.ma);
    }
    N() {
      return this.yn;
    }
    mr(e) {
      let t = this.Qt(),
        { priceScaleId: n, visible: r, priceFormat: i } = e;
      (n !== void 0 && n !== this.yn.priceScaleId && t.Da(this, n),
        r !== void 0 && r !== this.yn.visible && t.Va());
      let a = e.conflationThresholdFactor !== void 0;
      (Ct(this.yn, e),
        Object.prototype.hasOwnProperty.call(e, `autoscaleInfoProvider`) &&
          e.autoscaleInfoProvider === void 0 &&
          (this.yn.autoscaleInfoProvider = void 0),
        a && (this.ba.clear(), this.Qt().wr()),
        i !== void 0 && (this.Ca(), t.Ia()),
        t.Ba(this),
        t.Aa(),
        this.Kh.Pt(`options`));
    }
    ht(e, t) {
      (this.qt.ht(e), this.ba.clear());
      let n = this.Qt().At().N();
      (n.enableConflation &&
        n.precomputeConflationOnInit &&
        this.Ea(n.precomputeConflationPriority),
        this.La(),
        this.va !== null &&
          (t && t.Oa ? this.va.Ve() : e.length === 0 && this.va.De()));
      let r = this.Qt().Ks(this);
      (this.Qt().za(r), this.Qt().Ba(this), this.Qt().Aa(), this.Qt().wr());
    }
    La() {
      this.Kh.Pt(`data`);
    }
    Na(e) {
      let t = new Pn(this, e);
      return (this.fa.push(t), this.Qt().Ba(this), t);
    }
    Fa(e) {
      let t = this.fa.indexOf(e);
      (t !== -1 && this.fa.splice(t, 1), this.Qt().Ba(this));
    }
    Wa() {
      return this.fa;
    }
    Sh() {
      return this.xa;
    }
    Lt() {
      let e = this.Ha();
      return e === null ? null : { Wt: e.Wt[3], Ua: e.wt };
    }
    Ha() {
      let e = this.Qt().At().Ee();
      if (e === null) return null;
      let t = e.$a();
      return this.qt.Hn(t, 1);
    }
    Un() {
      return this.qt;
    }
    Pa(e) {
      ((this.Sa = e), this.ba.clear());
    }
    ja() {
      return !!this.Qt().At().N().enableConflation && this.qa() > 1;
    }
    Dr(e) {
      if (!this.ja()) return;
      let t = this.qa();
      if (!this.ba.has(t)) return;
      let n = this.xa === `Custom`,
        r = (n && this.Sa) || void 0,
        i =
          n && this.Kh.Ya
            ? (e) => {
                let t = e,
                  n = this.Kh.Ya(t);
                return Array.isArray(n) ? n : [typeof n == `number` ? n : 0];
              }
            : void 0,
        a = this.ga.Dr(this.qt.Ah(), e, t, r, n, i),
        o = Kn();
      (o.ht(a), this.ba.set(t, o));
    }
    Ka() {
      let e = this.Qt().At().N().enableConflation;
      if ((this.xa === `Custom` && this.Sa === null) || !e) return this.qt;
      let t = this.qa();
      return this.ba.get(t) || (this.Za(t), this.ba.get(t) ?? this.qt);
    }
    Ga(e) {
      let t = this.qt.gh(e);
      return t === null
        ? null
        : this.xa === `Bar` || this.xa === `Candlestick` || this.xa === `Custom`
          ? { qr: t.Wt[0], Yr: t.Wt[1], Kr: t.Wt[2], Zr: t.Wt[3] }
          : t.Wt[3];
    }
    sa(e) {
      let t = [];
      ir(this.Ma, ar, `top`, t);
      let n = this.va;
      return n !== null && n.Vt()
        ? (this.wa === null &&
            n.Be() &&
            (this.wa = setTimeout(() => {
              ((this.wa = null), this.Qt().Xa());
            }, 0)),
          n.Ie(),
          t.unshift(n),
          t)
        : t;
    }
    jn() {
      let e = [];
      (this.Ja() || e.push(this.pa), e.push(this.Kh, this.pr));
      let t = this.fa.map((e) => e.Mr());
      return (e.push(...t), ir(this.Ma, ar, `normal`, e), e);
    }
    Qa() {
      let e = this.Kh.Qa?.() ?? null;
      if (e === null) return null;
      let t = [];
      (this.Ja() || t.push(this.pa),
        t.push(...e.tl),
        ir(this.Ma, ar, `normal`, t));
      let n = [];
      n.push(...e.sa, this.pr);
      let r = this.fa.map((e) => e.Mr());
      return (n.push(...r), { tl: t, sa: n });
    }
    ea() {
      return this.il(ar, `bottom`);
    }
    nl(e) {
      return this.il(or, e);
    }
    sl(e) {
      return this.il(sr, e);
    }
    el(e, t) {
      return this.Ma.map((n) => n.Qs(e, t)).filter((e) => e !== null);
    }
    cn() {
      return [this.vr, ...this.fa.map((e) => e.gr())];
    }
    qn(e, t) {
      if (t !== this.hn && !this.Ja()) return [];
      let n = [...this.mn];
      for (let e of this.fa) n.push(e.br());
      return (
        this.Ma.forEach((e) => {
          n.push(...e.qn());
        }),
        n
      );
    }
    dn() {
      let e = [];
      return (
        this.Ma.forEach((t) => {
          e.push(...t.dn());
        }),
        e
      );
    }
    da(e, t) {
      if (this.yn.autoscaleInfoProvider != null) {
        let n = this.yn.autoscaleInfoProvider(() => {
          let n = this.rl(e, t);
          return n === null ? null : n.er();
        });
        return kn.rr(n);
      }
      return this.rl(e, t);
    }
    Zh() {
      let e = this.yn.priceFormat;
      return e.base ?? 1 / e.minMove;
    }
    hl() {
      return this.al;
    }
    Nn() {
      this.Kh.Pt();
      for (let e of this.mn) e.Pt();
      for (let e of this.fa) e.Pt();
      (this.pr.Pt(),
        this.pa.Pt(),
        this.va?.Pt(),
        this.Ma.forEach((e) => e.Nn()));
    }
    Ft() {
      return Q(super.Ft());
    }
    Et(e) {
      if (!(
        (this.xa === `Line` || this.xa === `Area` || this.xa === `Baseline`) &&
        this.yn.crosshairMarkerVisible
      ))
        return null;
      let t = this.qt.gh(e);
      return t === null
        ? null
        : {
            Mt: t.Wt[3],
            ft: this.ll(),
            Ht: this.ol(),
            zt: this._l(),
            Ot: this.ul(e),
          };
    }
    Ue() {
      return this.yn.title;
    }
    Vt() {
      return this.yn.visible;
    }
    cl(e) {
      this.Ma.push(new rr(e, this));
    }
    dl(e) {
      this.Ma = this.Ma.filter((t) => t.ta() !== e);
    }
    fl() {
      if (this.xa === `Custom`) return (e) => this.Kh.Ya(e);
    }
    pl() {
      if (this.xa === `Custom`) return (e) => this.Kh.vl(e);
    }
    ml() {
      return this.qt.Oh();
    }
    Ja() {
      return !on(this.Ft().wl());
    }
    rl(e, t) {
      if (!Tt(e) || !Tt(t) || this.qt.Gi()) return null;
      let n =
          this.xa === `Line` ||
          this.xa === `Area` ||
          this.xa === `Baseline` ||
          this.xa === `Histogram`
            ? [3]
            : [2, 1],
        r = this.qt.Eh(e, t, n),
        i = r === null ? null : new On(r.$h, r.jh),
        a = null;
      if (this.Sh() === `Histogram`) {
        let e = this.yn.base,
          t = new On(e, e);
        i = i === null ? t : i.Ss(t);
      }
      return (
        this.Ma.forEach((n) => {
          let r = n.da(e, t);
          if (r?.priceRange) {
            let e = new On(r.priceRange.minValue, r.priceRange.maxValue);
            i = i === null ? e : i.Ss(e);
          }
          r?.margins && (a = r.margins);
        }),
        new kn(i, a)
      );
    }
    ll() {
      switch (this.xa) {
        case `Line`:
        case `Area`:
        case `Baseline`:
          return this.yn.crosshairMarkerRadius;
      }
      return 0;
    }
    ol() {
      switch (this.xa) {
        case `Line`:
        case `Area`:
        case `Baseline`: {
          let e = this.yn.crosshairMarkerBorderColor;
          if (e.length !== 0) return e;
        }
      }
      return null;
    }
    _l() {
      switch (this.xa) {
        case `Line`:
        case `Area`:
        case `Baseline`:
          return this.yn.crosshairMarkerBorderWidth;
      }
      return 0;
    }
    ul(e) {
      switch (this.xa) {
        case `Line`:
        case `Area`:
        case `Baseline`: {
          let e = this.yn.crosshairMarkerBackgroundColor;
          if (e.length !== 0) return e;
        }
      }
      return this.ka().xh(e).eh;
    }
    Ca() {
      switch (this.yn.priceFormat.type) {
        case `custom`: {
          let e = this.yn.priceFormat.formatter;
          this.al = {
            format: e,
            formatTickmarks:
              this.yn.priceFormat.tickmarksFormatter ?? ((t) => t.map(e)),
          };
          break;
        }
        case `volume`:
          this.al = new pn(this.yn.priceFormat.precision);
          break;
        case `percent`:
          this.al = new fn(10 ** this.yn.priceFormat.precision);
          break;
        default: {
          let e = 10 ** this.yn.priceFormat.precision;
          this.al = new dn(e, this.yn.priceFormat.minMove * e);
        }
      }
      this.hn !== null && this.hn.Ml();
    }
    il(e, t) {
      let n = [];
      return (ir(this.Ma, e, t, n), n);
    }
    qa() {
      let { gl: e, bl: t, Sl: n } = this.xl();
      return this.ga.Cr(e, t, n);
    }
    xl() {
      let e = this.Qt().At(),
        t = e.gl(),
        n = window.devicePixelRatio || 1,
        r = e.N().conflationThresholdFactor;
      return { gl: t, bl: n, Sl: this.yn.conflationThresholdFactor ?? r ?? 1 };
    }
    Cl(e) {
      let t = this.qt.Ah(),
        n;
      if (this.xa === `Custom` && this.Sa !== null) {
        let r = this.fl();
        if (!r) throw Error(jn);
        n = this.ga.yr(t, e, this.Sa, !0, (e) => r(e));
      } else n = this.ga.yr(t, e);
      let r = Kn();
      return (r.ht(n), r);
    }
    Za(e) {
      let t = this.Cl(e);
      this.ba.set(e, t);
    }
    Ea(e) {
      if (this.xa === `Custom` && (this.Sa === null || !this.fl())) return;
      this.ba.clear();
      let t = this.Qt().At().yl();
      for (let n of t) {
        let t = () => {
            this.Pl(n);
          },
          r = window || (typeof self == `object` && self) || void 0;
        r?.scheduler?.postTask
          ? r.scheduler.postTask(
              () => {
                t();
              },
              { priority: e },
            )
          : Promise.resolve().then(() => t());
      }
    }
    Pl(e) {
      if (this.ba.has(e) || this.qt.Ah().length === 0) return;
      let t = this.Cl(e);
      this.ba.set(e, t);
    }
  },
  ur = [3],
  dr = [0, 1, 2, 3],
  fr = class {
    constructor(e) {
      this.yn = e;
    }
    kl(e, t, n) {
      let r = e;
      if (this.yn.mode === 0) return r;
      let i = n.kn(),
        a = i.Lt();
      if (a === null) return r;
      let o = i.Nt(e, a),
        s = n
          .Tl()
          .filter((e) => e instanceof lr)
          .reduce((e, r) => {
            if (n.Zs(r) || !r.Vt()) return e;
            let i = r.Ft(),
              a = r.Un();
            if (i.Gi() || !a.ze(t)) return e;
            let o = a.gh(t);
            if (o === null) return e;
            let s = xt(r.Lt()),
              c = this.yn.mode === 3 ? dr : ur;
            return e.concat(c.map((e) => i.Nt(o.Wt[e], s.Wt)));
          }, []);
      if (s.length === 0) return r;
      s.sort((e, t) => Math.abs(e - o) - Math.abs(t - o));
      let c = s[0];
      return ((r = i.Tn(c, a)), r);
    }
  };
function pr(e, t, n) {
  return Math.min(Math.max(e, t), n);
}
function mr(e, t, n) {
  return t - e <= n;
}
var hr = class extends Rt {
    constructor() {
      (super(...arguments), (this.qt = null));
    }
    ht(e) {
      this.qt = e;
    }
    et({
      context: e,
      bitmapSize: t,
      horizontalPixelRatio: n,
      verticalPixelRatio: r,
    }) {
      if (this.qt === null) return;
      let i = Math.max(1, Math.floor(n));
      ((e.lineWidth = i),
        (function (e, t) {
          (e.save(),
            e.lineWidth % 2 && e.translate(0.5, 0.5),
            t(),
            e.restore());
        })(e, () => {
          let a = Q(this.qt);
          if (a.Rl) {
            ((e.strokeStyle = a.Dl), yt(e, a.Vl), e.beginPath());
            for (let r of a.Il) {
              let a = Math.round(r.Bl * n);
              (e.moveTo(a, -i), e.lineTo(a, t.height + i));
            }
            e.stroke();
          }
          if (a.Al) {
            ((e.strokeStyle = a.El), yt(e, a.Ll), e.beginPath());
            for (let n of a.Ol) {
              let a = Math.round(n.Bl * r);
              (e.moveTo(-i, a), e.lineTo(t.width + i, a));
            }
            e.stroke();
          }
        }));
    }
  },
  gr = class {
    constructor(e) {
      ((this.Xt = new hr()), (this.xt = !0), (this.yt = e));
    }
    Pt() {
      this.xt = !0;
    }
    Tt() {
      if (this.xt) {
        let e = this.yt.Qt().N().grid,
          t = {
            Al: e.horzLines.visible,
            Rl: e.vertLines.visible,
            El: e.horzLines.color,
            Dl: e.vertLines.color,
            Ll: e.horzLines.style,
            Vl: e.vertLines.style,
            Ol: this.yt.kn().zl(),
            Il: (this.yt.Qt().At().zl() || []).map((e) => ({ Bl: e.coord })),
          };
        (this.Xt.ht(t), (this.xt = !1));
      }
      return this.Xt;
    }
  },
  _r = class {
    constructor(e) {
      this.Kh = new gr(e);
    }
    Mr() {
      return this.Kh;
    }
  },
  vr = { Nl: 4, Fl: 1e-4 };
function yr(e, t) {
  let n = (100 * (e - t)) / t;
  return t < 0 ? -n : n;
}
function br(e, t) {
  return new On(yr(e.Qe(), t), yr(e.tr(), t));
}
function xr(e, t) {
  let n = (100 * (e - t)) / t + 100;
  return t < 0 ? -n : n;
}
function Sr(e, t) {
  return new On(xr(e.Qe(), t), xr(e.tr(), t));
}
function Cr(e, t) {
  let n = Math.abs(e);
  if (n < 1e-15) return 0;
  let r = Math.log10(n + t.Fl) + t.Nl;
  return e < 0 ? -r : r;
}
function wr(e, t) {
  let n = Math.abs(e);
  if (n < 1e-15) return 0;
  let r = 10 ** (n - t.Nl) - t.Fl;
  return e < 0 ? -r : r;
}
function Tr(e, t) {
  return e === null ? null : new On(Cr(e.Qe(), t), Cr(e.tr(), t));
}
function Er(e, t) {
  return e === null ? null : new On(wr(e.Qe(), t), wr(e.tr(), t));
}
function Dr(e) {
  if (e === null) return vr;
  let t = Math.abs(e.tr() - e.Qe());
  if (t >= 1 || t < 1e-15) return vr;
  let n = Math.ceil(Math.abs(Math.log10(t))),
    r = vr.Nl + n;
  return { Nl: r, Fl: 1 / 10 ** r };
}
var Or = class {
    constructor(e, t) {
      if (
        ((this.Wl = e),
        (this.Hl = t),
        (function (e) {
          if (e < 0) return !1;
          if (e > 0xde0b6b3a7640000) return !0;
          for (let t = e; t > 1; t /= 10) if (t % 10 != 0) return !1;
          return !0;
        })(this.Wl))
      )
        this.Ul = [2, 2.5, 2];
      else {
        this.Ul = [];
        for (let e = this.Wl; e !== 1;) {
          if (e % 2 == 0) (this.Ul.push(2), (e /= 2));
          else {
            if (e % 5 != 0) throw Error(`unexpected base`);
            (this.Ul.push(2, 2.5), (e /= 5));
          }
          if (this.Ul.length > 100) throw Error(`something wrong with base`);
        }
      }
    }
    $l(e, t, n) {
      let r = this.Wl === 0 ? 0 : 1 / this.Wl,
        i = 10 ** Math.max(0, Math.ceil(Math.log10(e - t))),
        a = 0,
        o = this.Hl[0];
      for (;;) {
        let e = mr(i, r, 1e-14) && i > r + 1e-14,
          t = mr(i, n * o, 1e-14),
          s = mr(i, 1, 1e-14);
        if (!(e && t && s)) break;
        ((i /= o), (o = this.Hl[++a % this.Hl.length]));
      }
      if (
        (i <= r + 1e-14 && (i = r),
        (i = Math.max(1, i)),
        this.Ul.length > 0 &&
          ((s = i), (c = 1), (l = 1e-14), Math.abs(s - c) < l))
      )
        for (a = 0, o = this.Ul[0]; mr(i, n * o, 1e-14) && i > r + 1e-14;)
          ((i /= o), (o = this.Ul[++a % this.Ul.length]));
      var s, c, l;
      return i;
    }
  },
  kr = class {
    constructor(e, t, n, r) {
      ((this.jl = []),
        (this.Ki = e),
        (this.Wl = t),
        (this.ql = n),
        (this.Yl = r));
    }
    $l(e, t) {
      if (e < t) throw Error(`high < low`);
      let n = this.Ki.$t(),
        r = ((e - t) * this.Kl()) / n,
        i = new Or(this.Wl, [2, 2.5, 2]),
        a = new Or(this.Wl, [2, 2, 2.5]),
        o = new Or(this.Wl, [2.5, 2, 2]),
        s = [];
      return (
        s.push(i.$l(e, t, r), a.$l(e, t, r), o.$l(e, t, r)),
        (function (e) {
          if (e.length < 1) throw Error(`array is empty`);
          let t = e[0];
          for (let n = 1; n < e.length; ++n) e[n] < t && (t = e[n]);
          return t;
        })(s)
      );
    }
    Zl() {
      let e = this.Ki,
        t = e.Lt();
      if (t === null) return void (this.jl = []);
      let n = e.$t(),
        r = this.ql(n - 1, t),
        i = this.ql(0, t),
        a = this.Ki.N().entireTextOnly ? this.Gl() / 2 : 0,
        o = a,
        s = n - 1 - a,
        c = Math.max(r, i),
        l = Math.min(r, i);
      if (c === l) return void (this.jl = []);
      let u = this.$l(c, l);
      if ((this.Xl(t, u, c, l, o, s), e.Jl() && this.Ql(u, l, c))) {
        let e = this.Ki.io();
        this.no(t, u, o, s, e, 2 * e);
      }
      let d = this.jl.map((e) => e.so),
        f = this.Ki.eo(d);
      for (let e = 0; e < this.jl.length; e++) this.jl[e].ro = f[e];
    }
    zl() {
      return this.jl;
    }
    Gl() {
      return this.Ki.P();
    }
    Kl() {
      return Math.ceil(this.Gl() * this.Ki.N().tickMarkDensity);
    }
    Xl(e, t, n, r, i, a) {
      let o = this.jl,
        s = this.Ki,
        c = n % t;
      c += c < 0 ? t : 0;
      let l = n >= r ? 1 : -1,
        u = null,
        d = 0;
      for (let f = n - c; f > r; f -= t) {
        let n = this.Yl(f, e, !0);
        (u !== null && Math.abs(n - u) < this.Kl()) ||
          n < i ||
          n > a ||
          (d < o.length
            ? ((o[d].Bl = n), (o[d].ro = s.ho(f)), (o[d].so = f))
            : o.push({ Bl: n, ro: s.ho(f), so: f }),
          d++,
          (u = n),
          s.ao() && (t = this.$l(f * l, r)));
      }
      o.length = d;
    }
    no(e, t, n, r, i, a) {
      let o = this.jl,
        s = this.lo(e, n, i, a),
        c = this.lo(e, r, -a, -i),
        l = this.Yl(0, e, !0) - this.Yl(t, e, !0);
      (o.length > 0 && o[0].Bl - s.Bl < l / 2 && o.shift(),
        o.length > 0 && c.Bl - o[o.length - 1].Bl < l / 2 && o.pop(),
        o.unshift(s),
        o.push(c));
    }
    lo(e, t, n, r) {
      let i = (n + r) / 2,
        a = this.ql(t + n, e),
        o = this.ql(t + r, e),
        s = Math.min(a, o),
        c = Math.max(a, o),
        l = Math.max(0.1, this.$l(c, s)),
        u = this.ql(t + i, e),
        d = u - (u % l),
        f = this.Yl(d, e, !0);
      return { ro: this.Ki.ho(d), Bl: f, so: d };
    }
    Ql(e, t, n) {
      let r = xt(this.Ki.lr());
      return (
        this.Ki.ao() && (r = Er(r, this.Ki.oo())),
        r.Qe() - t < e && n - r.tr() < e
      );
    }
  };
function Ar(e) {
  return e.slice().sort((e, t) => Q(e.ln()) - Q(t.ln()));
}
var jr;
(function (e) {
  ((e[(e.Normal = 0)] = `Normal`),
    (e[(e.Logarithmic = 1)] = `Logarithmic`),
    (e[(e.Percentage = 2)] = `Percentage`),
    (e[(e.IndexedTo100 = 3)] = `IndexedTo100`));
})((jr ||= {}));
var Mr = new fn(),
  Nr = new dn(100, 1);
function Pr(e) {
  return { visible: !0, autoScale: !0, ...Ot(e) };
}
var Fr = class {
  constructor(e, t, n, r, i) {
    ((this._o = 0),
      (this.uo = null),
      (this.hr = null),
      (this.co = null),
      (this.do = { fo: !1, po: null }),
      (this.vo = !1),
      (this.mo = 0),
      (this.wo = 0),
      (this.Mo = new $()),
      (this.bo = new $()),
      (this.So = []),
      (this.xo = null),
      (this.Co = null),
      (this.yo = null),
      (this.Po = null),
      (this.ko = null),
      (this.al = Nr),
      (this.To = Dr(null)),
      (this.Ro = e),
      (this.yn = t),
      (this.Do = n),
      (this.Vo = r),
      (this.Io = i),
      (this.Bo = new kr(this, 100, this.Ao.bind(this), this.Eo.bind(this))));
  }
  wl() {
    return this.Ro;
  }
  N() {
    return this.yn;
  }
  mr(e) {
    if (
      (Ct(this.yn, e),
      this.Ml(),
      e.mode !== void 0 && this.Lo({ ue: e.mode }),
      e.scaleMargins !== void 0)
    ) {
      let t = Z(e.scaleMargins.top),
        n = Z(e.scaleMargins.bottom);
      if (t < 0 || t > 1)
        throw Error(
          `Invalid top margin - expect value between 0 and 1, given=${t}`,
        );
      if (n < 0 || n > 1)
        throw Error(
          `Invalid bottom margin - expect value between 0 and 1, given=${n}`,
        );
      if (t + n > 1)
        throw Error(
          `Invalid margins - sum of margins must be less than 1, given=${t + n}`,
        );
      (this.Oo(), (this.yo = null));
    }
  }
  zo() {
    return this.yn.autoScale;
  }
  No() {
    return this.vo;
  }
  ao() {
    return this.yn.mode === 1;
  }
  qe() {
    return this.yn.mode === 2;
  }
  Fo() {
    return this.yn.mode === 3;
  }
  oo() {
    return this.To;
  }
  ue() {
    return { hs: this.yn.autoScale, Wo: this.yn.invertScale, ue: this.yn.mode };
  }
  Lo(e) {
    let t = this.ue(),
      n = null;
    (e.hs !== void 0 && (this.yn.autoScale = e.hs),
      e.ue !== void 0 &&
        ((this.yn.mode = e.ue),
        (e.ue !== 2 && e.ue !== 3) || (this.yn.autoScale = !0),
        (this.do.fo = !1)),
      t.ue === 1 &&
        e.ue !== t.ue &&
        ((function (e, t) {
          if (e === null) return !1;
          let n = wr(e.Qe(), t),
            r = wr(e.tr(), t);
          return isFinite(n) && isFinite(r);
        })(this.hr, this.To)
          ? ((n = Er(this.hr, this.To)), n !== null && this.Ho(n))
          : (this.yn.autoScale = !0)),
      e.ue === 1 &&
        e.ue !== t.ue &&
        ((n = Tr(this.hr, this.To)), n !== null && this.Ho(n)));
    let r = t.ue !== this.yn.mode;
    (r && (t.ue === 2 || this.qe()) && this.Ml(),
      r && (t.ue === 3 || this.Fo()) && this.Ml(),
      e.Wo !== void 0 &&
        t.Wo !== e.Wo &&
        ((this.yn.invertScale = e.Wo), this.Uo()),
      this.bo.p(t, this.ue()));
  }
  $o() {
    return this.bo;
  }
  P() {
    return this.Do.fontSize;
  }
  $t() {
    return this._o;
  }
  jo(e) {
    this._o !== e && ((this._o = e), this.Oo(), (this.yo = null));
  }
  qo() {
    if (this.uo) return this.uo;
    let e = this.$t() - this.Yo() - this.Ko();
    return ((this.uo = e), e);
  }
  lr() {
    return (this.Zo(), this.hr);
  }
  Ho(e, t) {
    let n = this.hr;
    (t || (n === null && e !== null) || (n !== null && !n.Xe(e))) &&
      ((this.yo = null), (this.hr = e));
  }
  Go(e) {
    (this.Ho(e), this.Xo(e !== null));
  }
  Gi() {
    return (this.Zo(), this._o === 0 || !this.hr || this.hr.Gi());
  }
  Jo(e) {
    return this.Wo() ? e : this.$t() - 1 - e;
  }
  Nt(e, t) {
    return (
      this.qe() ? (e = yr(e, t)) : this.Fo() && (e = xr(e, t)),
      this.Eo(e, t)
    );
  }
  Qo(e, t, n) {
    this.Zo();
    let r = this.Ko(),
      i = Q(this.lr()),
      a = i.Qe(),
      o = i.tr(),
      s = this.qo() - 1,
      c = this.Wo(),
      l = s / (o - a),
      u = n === void 0 ? 0 : n.from,
      d = n === void 0 ? e.length : n.to,
      f = this.t_();
    for (let n = u; n < d; n++) {
      let i = e[n],
        o = i.Mt;
      if (isNaN(o)) continue;
      let s = o;
      f !== null && (s = f(i.Mt, t));
      let u = r + l * (s - a);
      i.ut = c ? u : this._o - 1 - u;
    }
  }
  i_(e, t, n) {
    this.Zo();
    let r = this.Ko(),
      i = Q(this.lr()),
      a = i.Qe(),
      o = i.tr(),
      s = this.qo() - 1,
      c = this.Wo(),
      l = s / (o - a),
      u = n === void 0 ? 0 : n.from,
      d = n === void 0 ? e.length : n.to,
      f = this.t_();
    for (let n = u; n < d; n++) {
      let i = e[n],
        o = i.qr,
        s = i.Yr,
        u = i.Kr,
        d = i.Zr;
      f !== null &&
        ((o = f(i.qr, t)),
        (s = f(i.Yr, t)),
        (u = f(i.Kr, t)),
        (d = f(i.Zr, t)));
      let p = r + l * (o - a),
        m = c ? p : this._o - 1 - p;
      ((i.n_ = m),
        (p = r + l * (s - a)),
        (m = c ? p : this._o - 1 - p),
        (i.s_ = m),
        (p = r + l * (u - a)),
        (m = c ? p : this._o - 1 - p),
        (i.e_ = m),
        (p = r + l * (d - a)),
        (m = c ? p : this._o - 1 - p),
        (i.r_ = m));
    }
  }
  Tn(e, t) {
    let n = this.Ao(e, t);
    return this.h_(n, t);
  }
  h_(e, t) {
    let n = e;
    return (
      this.qe()
        ? (n = (function (e, t) {
            return (t < 0 && (e = -e), (e / 100) * t + t);
          })(n, t))
        : this.Fo() &&
          (n = (function (e, t) {
            return ((e -= 100), t < 0 && (e = -e), (e / 100) * t + t);
          })(n, t)),
      n
    );
  }
  Tl() {
    return this.So;
  }
  Dt() {
    return ((this.Co ||= Ar(this.So)), this.Co);
  }
  a_(e) {
    this.So.indexOf(e) === -1 && (this.So.push(e), this.Ml(), this.l_());
  }
  o_(e) {
    let t = this.So.indexOf(e);
    if (t === -1) throw Error(`source is not attached to scale`);
    (this.So.splice(t, 1),
      this.So.length === 0 && (this.Lo({ hs: !0 }), this.Ho(null)),
      this.Ml(),
      this.l_());
  }
  Lt() {
    let e = null;
    for (let t of this.So) {
      let n = t.Lt();
      n !== null && (e === null || n.Ua < e.Ua) && (e = n);
    }
    return e === null ? null : e.Wt;
  }
  Wo() {
    return this.yn.invertScale;
  }
  zl() {
    let e = this.Lt() === null;
    if (this.yo !== null && (e || this.yo.__ === e)) return this.yo.zl;
    this.Bo.Zl();
    let t = this.Bo.zl();
    return ((this.yo = { zl: t, __: e }), this.Mo.p(), t);
  }
  u_() {
    return this.Mo;
  }
  c_(e) {
    this.qe() ||
      this.Fo() ||
      (this.Po === null &&
        this.co === null &&
        (this.Gi() ||
          ((this.Po = this._o - e), (this.co = Q(this.lr()).Je()))));
  }
  d_(e) {
    if (this.qe() || this.Fo() || this.Po === null) return;
    (this.Lo({ hs: !1 }), (e = this._o - e) < 0 && (e = 0));
    let t = (this.Po + 0.2 * (this._o - 1)) / (e + 0.2 * (this._o - 1)),
      n = Q(this.co).Je();
    ((t = Math.max(t, 0.1)), n.nr(t), this.Ho(n));
  }
  f_() {
    this.qe() || this.Fo() || ((this.Po = null), (this.co = null));
  }
  p_(e) {
    this.zo() ||
      (this.ko === null &&
        this.co === null &&
        (this.Gi() || ((this.ko = e), (this.co = Q(this.lr()).Je()))));
  }
  v_(e) {
    if (this.zo() || this.ko === null) return;
    let t = Q(this.lr()).ir() / (this.qo() - 1),
      n = e - this.ko;
    this.Wo() && (n *= -1);
    let r = n * t,
      i = Q(this.co).Je();
    (i.sr(r), this.Ho(i, !0), (this.yo = null));
  }
  m_() {
    this.zo() || (this.ko !== null && ((this.ko = null), (this.co = null)));
  }
  hl() {
    return (this.al || this.Ml(), this.al);
  }
  Ji(e, t) {
    switch (this.yn.mode) {
      case 2:
        return this.w_(yr(e, t));
      case 3:
        return this.hl().format(xr(e, t));
      default:
        return this.dr(e);
    }
  }
  ho(e) {
    switch (this.yn.mode) {
      case 2:
        return this.w_(e);
      case 3:
        return this.hl().format(e);
      default:
        return this.dr(e);
    }
  }
  eo(e) {
    switch (this.yn.mode) {
      case 2:
        return this.M_(e);
      case 3:
        return this.hl().formatTickmarks(e);
      default:
        return this.g_(e);
    }
  }
  Ta(e) {
    return this.dr(e, Q(this.xo).hl());
  }
  Ra(e, t) {
    return ((e = yr(e, t)), this.w_(e, Mr));
  }
  b_() {
    return this.So;
  }
  S_(e) {
    this.do = { po: e, fo: !1 };
  }
  Nn() {
    this.So.forEach((e) => e.Nn());
  }
  Jl() {
    return this.yn.ensureEdgeTickMarksVisible && this.zo();
  }
  io() {
    return this.P() / 2;
  }
  Ml() {
    this.yo = null;
    let e = 1 / 0;
    this.xo = null;
    for (let t of this.So) t.ln() < e && ((e = t.ln()), (this.xo = t));
    let t = 100;
    (this.xo !== null && (t = Math.round(this.xo.Zh())),
      (this.al = Nr),
      this.qe()
        ? ((this.al = Mr), (t = 100))
        : this.Fo()
          ? ((this.al = new dn(100, 1)), (t = 100))
          : this.xo !== null && (this.al = this.xo.hl()),
      (this.Bo = new kr(this, t, this.Ao.bind(this), this.Eo.bind(this))),
      this.Bo.Zl());
  }
  l_() {
    this.Co = null;
  }
  x_() {
    return this.xo === null || this.qe() || this.Fo() ? 1 : 1 / this.xo.Zh();
  }
  Xi() {
    return this.Io;
  }
  Xo(e) {
    this.vo = e;
  }
  Yo() {
    return this.Wo()
      ? this.yn.scaleMargins.bottom * this.$t() + this.wo
      : this.yn.scaleMargins.top * this.$t() + this.mo;
  }
  Ko() {
    return this.Wo()
      ? this.yn.scaleMargins.top * this.$t() + this.mo
      : this.yn.scaleMargins.bottom * this.$t() + this.wo;
  }
  Zo() {
    this.do.fo || ((this.do.fo = !0), this.C_());
  }
  Oo() {
    this.uo = null;
  }
  Eo(e, t) {
    if ((this.Zo(), this.Gi())) return 0;
    e = this.ao() && e ? Cr(e, this.To) : e;
    let n = Q(this.lr()),
      r = this.Ko() + ((this.qo() - 1) * (e - n.Qe())) / n.ir();
    return this.Jo(r);
  }
  Ao(e, t) {
    if ((this.Zo(), this.Gi())) return 0;
    let n = this.Jo(e),
      r = Q(this.lr()),
      i = r.Qe() + r.ir() * ((n - this.Ko()) / (this.qo() - 1));
    return this.ao() ? wr(i, this.To) : i;
  }
  Uo() {
    ((this.yo = null), this.Bo.Zl());
  }
  C_() {
    if (this.No() && !this.zo()) return;
    let e = this.do.po;
    if (e === null) return;
    let t = null,
      n = this.b_(),
      r = 0,
      i = 0;
    for (let a of n) {
      if (!a.Vt()) continue;
      let n = a.Lt();
      if (n === null) continue;
      let o = a.da(e.$a(), e.bi()),
        s = o && o.lr();
      if (s !== null) {
        switch (this.yn.mode) {
          case 1:
            s = Tr(s, this.To);
            break;
          case 2:
            s = br(s, n.Wt);
            break;
          case 3:
            s = Sr(s, n.Wt);
        }
        if (((t = t === null ? s : t.Ss(Q(s))), o !== null)) {
          let e = o._r();
          e !== null &&
            ((r = Math.max(r, e.above)), (i = Math.max(i, e.below)));
        }
      }
    }
    if (
      (this.Jl() &&
        ((r = Math.max(r, this.io())), (i = Math.max(i, this.io()))),
      (r === this.mo && i === this.wo) ||
        ((this.mo = r), (this.wo = i), (this.yo = null), this.Oo()),
      t !== null)
    ) {
      if (t.Qe() === t.tr()) {
        this.ao() && (t = Er(t, this.To));
        let e = this.ao() ? 1e-8 : 1e-14,
          n = Math.max(5 * this.x_(), Math.abs(t.Qe()) * e);
        ((t = new On(t.Qe() - n, t.tr() + n)),
          this.ao() && (t = Tr(t, this.To)));
      }
      if (this.ao()) {
        let e = Er(t, this.To),
          n = Dr(e);
        if (((a = n), (o = this.To), a.Nl !== o.Nl || a.Fl !== o.Fl)) {
          let r = this.co === null ? null : Er(this.co, this.To);
          ((this.To = n), (t = Tr(e, n)), r !== null && (this.co = Tr(r, n)));
        }
      }
      this.Ho(t);
    } else
      this.hr === null && (this.Ho(new On(-0.5, 0.5)), (this.To = Dr(null)));
    var a, o;
  }
  t_() {
    return this.qe()
      ? yr
      : this.Fo()
        ? xr
        : this.ao()
          ? (e) => Cr(e, this.To)
          : null;
  }
  y_(e, t, n) {
    return t == null ? (n === void 0 && (n = this.hl()), n.format(e)) : t(e);
  }
  P_(e, t, n) {
    return t == null
      ? (n === void 0 && (n = this.hl()), n.formatTickmarks(e))
      : t(e);
  }
  dr(e, t) {
    return this.y_(e, this.Vo.priceFormatter, t);
  }
  g_(e, t) {
    let n = this.Vo.priceFormatter;
    return this.P_(
      e,
      this.Vo.tickmarksPriceFormatter ?? (n ? (e) => e.map(n) : void 0),
      t,
    );
  }
  w_(e, t) {
    return this.y_(e, this.Vo.percentageFormatter, t);
  }
  M_(e, t) {
    let n = this.Vo.percentageFormatter;
    return this.P_(
      e,
      this.Vo.tickmarksPercentageFormatter ?? (n ? (e) => e.map(n) : void 0),
      t,
    );
  }
};
function Ir(e) {
  return e instanceof lr;
}
var Lr = class {
  constructor(e, t) {
    ((this.So = []),
      (this.k_ = new Map()),
      (this._o = 0),
      (this.T_ = 0),
      (this.R_ = 1),
      (this.Co = null),
      (this.D_ = null),
      (this.V_ = !1),
      (this.vn = !0),
      (this.I_ = new $()),
      (this.Ma = []),
      (this.ha = e),
      (this.sn = t),
      (this.B_ = new _r(this)));
    let n = t.N();
    ((this.A_ = this.E_(`left`, n.leftPriceScale)),
      (this.L_ = this.E_(`right`, n.rightPriceScale)),
      this.A_.$o().i(this.O_.bind(this, this.A_), this),
      this.L_.$o().i(this.O_.bind(this, this.L_), this),
      this.z_(n));
  }
  z_(e) {
    if (
      (e.leftPriceScale && this.A_.mr(e.leftPriceScale),
      e.rightPriceScale && this.L_.mr(e.rightPriceScale),
      e.localization && (this.A_.Ml(), this.L_.Ml()),
      e.overlayPriceScales)
    ) {
      let t = Array.from(this.k_.values());
      for (let n of t) {
        let t = Q(n[0].Ft());
        (t.mr(e.overlayPriceScales), e.localization && t.Ml());
      }
    }
  }
  N_(e) {
    switch (e) {
      case `left`:
        return this.A_;
      case `right`:
        return this.L_;
    }
    return this.k_.has(e) ? Z(this.k_.get(e))[0].Ft() : null;
  }
  m() {
    (this.Qt().F_().u(this),
      this.A_.$o().u(this),
      this.L_.$o().u(this),
      this.So.forEach((e) => {
        e.m && e.m();
      }),
      (this.Ma = this.Ma.filter((e) => {
        let t = e.ta();
        return (t.detached && t.detached(), !1);
      })),
      this.I_.p());
  }
  W_() {
    return this.R_;
  }
  H_(e) {
    this.R_ = e;
  }
  Qt() {
    return this.sn;
  }
  nn() {
    return this.T_;
  }
  $t() {
    return this._o;
  }
  U_(e) {
    ((this.T_ = e), this.j_());
  }
  jo(e) {
    ((this._o = e),
      this.A_.jo(e),
      this.L_.jo(e),
      this.So.forEach((t) => {
        if (this.Zs(t)) {
          let n = t.Ft();
          n !== null && n.jo(e);
        }
      }),
      this.j_());
  }
  q_(e) {
    this.V_ = e;
  }
  Y_() {
    return this.V_;
  }
  K_(e) {
    this.vn = e;
  }
  Vt() {
    return this.vn;
  }
  Z_() {
    return this.So.filter(Ir);
  }
  Tl() {
    return this.So;
  }
  Zs(e) {
    let t = e.Ft();
    return t === null || (this.A_ !== t && this.L_ !== t);
  }
  a_(e, t, n) {
    this.G_(e, t, n ? e.ln() : this.So.length);
  }
  o_(e, t) {
    let n = this.So.indexOf(e);
    (X(n !== -1, `removeDataSource: invalid data source`),
      this.So.splice(n, 1),
      t || this.So.forEach((e, t) => e._n(t)));
    let r = Q(e.Ft()).wl();
    if (this.k_.has(r)) {
      let t = Z(this.k_.get(r)),
        n = t.indexOf(e);
      n !== -1 && (t.splice(n, 1), t.length === 0 && this.k_.delete(r));
    }
    let i = e.Ft();
    (i && i.Tl().indexOf(e) >= 0 && (i.o_(e), this.X_(i)), this.J_());
  }
  Xs(e) {
    return e === this.A_ ? `left` : e === this.L_ ? `right` : `overlay`;
  }
  Q_() {
    return this.A_;
  }
  tu() {
    return this.L_;
  }
  iu(e, t) {
    e.c_(t);
  }
  nu(e, t) {
    (e.d_(t), this.j_());
  }
  su(e) {
    e.f_();
  }
  eu(e, t) {
    e.p_(t);
  }
  ru(e, t) {
    (e.v_(t), this.j_());
  }
  hu(e) {
    e.m_();
  }
  j_() {
    this.So.forEach((e) => {
      e.Nn();
    });
  }
  kn() {
    let [e, t] = this.au(),
      n = null;
    return (
      e.N().visible && e.Tl().length !== 0
        ? (n = e)
        : t.N().visible && t.Tl().length !== 0
          ? (n = t)
          : this.So.length !== 0 && (n = this.So[0].Ft()),
      n === null && (n = this.Gs() ?? e),
      n
    );
  }
  Gs() {
    let [e, t] = this.au();
    return e.N().visible ? e : t.N().visible ? t : null;
  }
  X_(e) {
    e !== null && e.zo() && this.lu(e);
  }
  ou(e) {
    let t = this.ha.Ee();
    (e.Lo({ hs: !0 }), t !== null && e.S_(t), this.j_());
  }
  _u() {
    (this.lu(this.A_), this.lu(this.L_));
  }
  uu() {
    (this.X_(this.A_),
      this.X_(this.L_),
      this.So.forEach((e) => {
        this.Zs(e) && this.X_(e.Ft());
      }),
      this.j_(),
      this.sn.wr());
  }
  Dt() {
    return (this.Co === null && (this.Co = Ar(this.So)), this.Co);
  }
  cu() {
    let e = this.Dt(),
      t = this.sn.fu()?.du,
      n = this.sn.N().hoveredSeriesOnTop,
      r = this.D_;
    if (r !== null && r.Zh === e && r.pu === t && r.vu === n) return r.mu;
    let i = (function (e, t, n) {
      if (!n) return e;
      let r = e.indexOf(t);
      if (r === -1 || r === e.length - 1) return e;
      let i = [];
      for (let t = 0; t < e.length; t++) t !== r && i.push(e[t]);
      return (i.push(e[r]), i);
    })(e, t, n);
    return ((this.D_ = { Zh: e, pu: t, vu: n, mu: i }), i);
  }
  wu(e, t) {
    t = pr(t, 0, this.So.length - 1);
    let n = this.So.indexOf(e);
    (X(n !== -1, `setSeriesOrder: invalid data source`),
      this.So.splice(n, 1),
      this.So.splice(t, 0, e),
      this.So.forEach((e, t) => e._n(t)),
      this.J_());
    for (let e of [this.A_, this.L_]) (e.l_(), e.Ml());
    this.sn.wr();
  }
  It() {
    return this.Dt().filter(Ir);
  }
  Mu() {
    return this.I_;
  }
  gu() {
    return this.B_;
  }
  cl(e) {
    this.Ma.push(new Zn(e));
  }
  dl(e) {
    ((this.Ma = this.Ma.filter((t) => t.ta() !== e)),
      e.detached && e.detached(),
      this.sn.wr());
  }
  bu() {
    return this.Ma;
  }
  el(e, t) {
    return this.Ma.map((n) => n.Qs(e, t)).filter((e) => e !== null);
  }
  lu(e) {
    let t = e.b_();
    if (t && t.length > 0 && !this.ha.Gi()) {
      let t = this.ha.Ee();
      t !== null && e.S_(t);
    }
    e.Nn();
  }
  G_(e, t, n) {
    let r = this.N_(t);
    if (
      (r === null && (r = this.E_(t, this.sn.N().overlayPriceScales)),
      this.So.splice(n, 0, e),
      !on(t))
    ) {
      let n = this.k_.get(t) || [];
      (n.push(e), this.k_.set(t, n));
    }
    (e._n(n), r.a_(e), e.un(r), this.X_(r), this.J_());
  }
  J_() {
    ((this.Co = null), (this.D_ = null));
  }
  au() {
    return this.sn.N().defaultVisiblePriceScaleId === `left`
      ? [this.A_, this.L_]
      : [this.L_, this.A_];
  }
  O_(e, t, n) {
    t.ue !== n.ue && this.lu(e);
  }
  E_(e, t) {
    let n = new Fr(
      e,
      Pr(t),
      this.sn.N().layout,
      this.sn.N().localization,
      this.sn.Xi(),
    );
    return (n.jo(this.$t()), n);
  }
};
function Rr(e, t) {
  return (
    t === null ||
    (e.ee === 2 && t.ee !== 2) ||
    ((t.ee !== 2 || e.ee === 2) && e.se !== t.se && e.se < t.se)
  );
}
function zr(e) {
  return { ie: e.ie, ne: e.ne };
}
function Br(e, t) {
  return (
    !t || (e === `top` && t !== `top`) || (e === `normal` && t === `bottom`)
  );
}
function Vr(e) {
  return {
    se: e.distance ?? 0,
    ee: e.hitTestPriority ?? (e.itemType === `marker` ? 2 : 0),
    re: e.itemType ?? `primitive`,
    Su: e.cursorStyle,
    ie: e.externalId,
  };
}
function Hr(e) {
  return { du: e.du, xu: zr(e.Cu), Su: e.Cu.Su, re: e.Cu.re ?? `primitive` };
}
function Ur(e, t, n, r) {
  let i = null;
  for (let a of e) {
    let e = a.Qs?.(t, n, r) ?? null;
    if (e === null) {
      let i = a.Tt(r);
      e = i !== null && i.Qs ? i.Qs(t, n) : null;
    }
    if (e !== null) {
      let t = { yu: a, Cu: e };
      (i === null || Rr(t.Cu, i.Cu)) && (i = t);
    }
  }
  return i;
}
function Wr(e) {
  return e.jn !== void 0;
}
function Gr(e, t, n) {
  let r = [e, ...e.Dt()].reverse(),
    i = (function (e, t, n) {
      let r, i, a;
      for (let o of e) {
        let e = o.el?.(t, n) ?? [];
        for (let t of e) {
          let e = Vr(t);
          (Br(t.zOrder, r?.zOrder) ||
            (t.zOrder === r?.zOrder && i !== void 0 && Rr(e, i)) ||
            (t.zOrder === r?.zOrder && i === void 0)) &&
            ((r = t), (i = e), (a = o));
        }
      }
      return r && a && i ? { Cu: i, Pu: r, du: a } : null;
    })(r, t, n);
  if (i?.Pu.zOrder === `top`) return Hr(i);
  let a = null,
    o = null;
  for (let s of r) {
    if (i && i.du === s && i.Pu.zOrder !== `bottom` && !i.Pu.isBackground)
      return a ?? Hr(i);
    if (Wr(s)) {
      let r = Ur(s.jn(e), t, n, e);
      if (r !== null) {
        let e = {
          du: s,
          yu: r.yu,
          xu: zr(r.Cu),
          Su: r.Cu.Su,
          re: r.Cu.re ?? `primitive`,
        };
        (a === null || Rr(r.Cu, o)) && ((a = e), (o = r.Cu));
      }
    }
    if (i && i.du === s && i.Pu.zOrder !== `bottom` && i.Pu.isBackground)
      return a ?? Hr(i);
  }
  return a === null ? (i?.Pu ? Hr(i) : null) : a;
}
var Kr = class {
    constructor(e, t, n = 50) {
      ((this.Is = 0),
        (this.Bs = 1),
        (this.As = 1),
        (this.Ls = new Map()),
        (this.Es = new Map()),
        (this.ku = e),
        (this.Tu = t),
        (this.Os = n));
    }
    Ru(e) {
      let t = e.time,
        n = this.Tu.cacheKey(t),
        r = this.Ls.get(n);
      if (r !== void 0) return r.Du;
      if (this.Is === this.Os) {
        let e = this.Es.get(this.As);
        (this.Es.delete(this.As), this.Ls.delete(Z(e)), this.As++, this.Is--);
      }
      let i = this.ku(e);
      return (
        this.Ls.set(n, { Du: i, Ws: this.Bs }),
        this.Es.set(this.Bs, n),
        this.Is++,
        this.Bs++,
        i
      );
    }
  },
  qr = class {
    constructor(e, t) {
      (X(e <= t, `right should be >= left`), (this.Vu = e), (this.Iu = t));
    }
    $a() {
      return this.Vu;
    }
    bi() {
      return this.Iu;
    }
    Bu() {
      return this.Iu - this.Vu + 1;
    }
    ze(e) {
      return this.Vu <= e && e <= this.Iu;
    }
    Xe(e) {
      return this.Vu === e.$a() && this.Iu === e.bi();
    }
  };
function Jr(e, t) {
  return e === null || t === null ? e === t : e.Xe(t);
}
var Yr = class {
    constructor() {
      ((this.Au = new Map()), (this.Ls = null), (this.Eu = !1));
    }
    Lu(e) {
      ((this.Eu = e), (this.Ls = null));
    }
    Ou(e, t) {
      (this.zu(t), (this.Ls = null));
      for (let n = t; n < e.length; ++n) {
        let t = e[n],
          r = this.Au.get(t.timeWeight);
        (r === void 0 && ((r = []), this.Au.set(t.timeWeight, r)),
          r.push({
            index: n,
            time: t.time,
            weight: t.timeWeight,
            originalTime: t.originalTime,
          }));
      }
    }
    Nu(e, t, n, r, i) {
      let a = Math.ceil(t / e);
      return (
        (this.Ls !== null &&
          this.Ls.Fu === a &&
          i === this.Ls.Wu &&
          n === this.Ls.Hu) ||
          (this.Ls = { Wu: i, Hu: n, zl: this.Uu(a, n, r), Fu: a }),
        this.Ls.zl
      );
    }
    zu(e) {
      if (e === 0) return void this.Au.clear();
      let t = [];
      this.Au.forEach((n, r) => {
        e <= n[0].index
          ? t.push(r)
          : n.splice(
              Bn(n, e, (t) => t.index < e),
              1 / 0,
            );
      });
      for (let e of t) this.Au.delete(e);
    }
    Uu(e, t, n) {
      let r = [],
        i = (e) => !t || n.has(e.index);
      for (let t of Array.from(this.Au.keys()).sort((e, t) => t - e)) {
        if (!this.Au.get(t)) continue;
        let n = r;
        r = [];
        let a = n.length,
          o = 0,
          s = Z(this.Au.get(t)),
          c = s.length,
          l = 1 / 0,
          u = -1 / 0;
        for (let t = 0; t < c; t++) {
          let c = s[t],
            d = c.index;
          for (; o < a;) {
            let e = n[o],
              t = e.index;
            if (!(t < d && i(e))) {
              l = t;
              break;
            }
            (o++, r.push(e), (u = t), (l = 1 / 0));
          }
          if (l - d >= e && d - u >= e && i(c)) (r.push(c), (u = d));
          else if (this.Eu) return n;
        }
        for (; o < a; o++) i(n[o]) && r.push(n[o]);
      }
      return r;
    }
  },
  Xr = class e {
    constructor(e) {
      this.$u = e;
    }
    ju() {
      return this.$u === null
        ? null
        : new qr(Math.floor(this.$u.$a()), Math.ceil(this.$u.bi()));
    }
    qu() {
      return this.$u;
    }
    static Yu() {
      return new e(null);
    }
  };
function Zr(e, t) {
  return e.weight > t.weight ? e : t;
}
var Qr = class {
    constructor(e, t, n, r) {
      ((this.T_ = 0),
        (this.Ku = null),
        (this.Zu = []),
        (this.ko = null),
        (this.Po = null),
        (this.Gu = new Yr()),
        (this.Xu = new Map()),
        (this.Ju = Xr.Yu()),
        (this.Qu = !0),
        (this.tc = new $()),
        (this.nc = new $()),
        (this.sc = new $()),
        (this.ec = null),
        (this.rc = 0),
        (this.hc = null),
        (this.ac = new Map()),
        (this.lc = -1),
        (this.oc = []),
        (this._c = 1),
        (this.yn = t),
        (this.Vo = n),
        (this.uc = t.rightOffset),
        (this.cc = t.barSpacing),
        (this.sn = e),
        this.dc(t),
        (this.Tu = r),
        this.fc(),
        this.Gu.Lu(t.uniformDistribution),
        this.vc(),
        this.mc());
    }
    N() {
      return this.yn;
    }
    wc(e) {
      (Ct(this.Vo, e), this.Mc(), this.fc());
    }
    mr(e) {
      (Ct(this.yn, e),
        this.yn.fixLeftEdge && this.gc(),
        this.yn.fixRightEdge && this.bc(),
        e.barSpacing !== void 0 && this.sn.Ms(e.barSpacing),
        e.rightOffset !== void 0 && this.sn.gs(e.rightOffset),
        this.dc(e),
        (e.minBarSpacing === void 0 && e.maxBarSpacing === void 0) ||
          this.sn.Ms(e.barSpacing ?? this.cc),
        e.ignoreWhitespaceIndices !== void 0 &&
          e.ignoreWhitespaceIndices !== this.yn.ignoreWhitespaceIndices &&
          this.mc(),
        this.Mc(),
        this.fc(),
        (e.enableConflation === void 0 &&
          e.conflationThresholdFactor === void 0) ||
          this.vc(),
        this.sc.p());
    }
    Rn(e) {
      return this.Zu[e]?.time ?? null;
    }
    en(e) {
      return this.Zu[e] ?? null;
    }
    Sc(e, t) {
      if (this.Zu.length < 1) return null;
      if (this.Tu.key(e) > this.Tu.key(this.Zu[this.Zu.length - 1].time))
        return t ? this.Zu.length - 1 : null;
      let n = Bn(this.Zu, this.Tu.key(e), (e, t) => this.Tu.key(e.time) < t);
      return this.Tu.key(e) < this.Tu.key(this.Zu[n].time) ? (t ? n : null) : n;
    }
    Gi() {
      return this.T_ === 0 || this.Zu.length === 0 || this.Ku === null;
    }
    xc() {
      return this.Zu.length > 0;
    }
    Ee() {
      return (this.Cc(), this.Ju.ju());
    }
    yc() {
      return (this.Cc(), this.Ju.qu());
    }
    Pc() {
      let e = this.Ee();
      if (e === null) return null;
      let t = { from: e.$a(), to: e.bi() };
      return this.kc(t);
    }
    kc(e) {
      let t = Math.round(e.from),
        n = Math.round(e.to),
        r = Q(this.Tc()),
        i = Q(this.Rc());
      return {
        from: Q(this.en(Math.max(r, t))),
        to: Q(this.en(Math.min(i, n))),
      };
    }
    Dc(e) {
      return { from: Q(this.Sc(e.from, !0)), to: Q(this.Sc(e.to, !0)) };
    }
    nn() {
      return this.T_;
    }
    U_(e) {
      if (!isFinite(e) || e <= 0 || this.T_ === e) return;
      let t = this.yc(),
        n = this.T_;
      if (
        ((this.T_ = e),
        (this.Qu = !0),
        this.yn.lockVisibleTimeRangeOnResize && n !== 0)
      ) {
        let t = (this.cc * e) / n;
        this.cc = t;
      }
      if (this.yn.fixLeftEdge && t !== null && t.$a() <= 0) {
        let t = n - e;
        ((this.uc -= Math.round(t / this.cc) + 1), (this.Qu = !0));
      }
      (this.Vc(), this.Ic());
    }
    jt(e) {
      if (this.Gi() || !Tt(e)) return 0;
      let t = this.Bc() + this.uc - e;
      return this.T_ - (t + 0.5) * this.cc - 1;
    }
    Ac(e, t) {
      let n = this.Bc(),
        r = t === void 0 ? 0 : t.from,
        i = t === void 0 ? e.length : t.to;
      for (let t = r; t < i; t++) {
        let r = e[t].wt,
          i = n + this.uc - r,
          a = this.T_ - (i + 0.5) * this.cc - 1;
        e[t]._t = a;
      }
    }
    Ec(e, t) {
      let n = Math.ceil(this.Lc(e));
      return t && this.yn.ignoreWhitespaceIndices && !this.Oc(n)
        ? this.zc(n)
        : n;
    }
    gs(e) {
      ((this.Qu = !0), (this.uc = e), this.Ic(), this.sn.Nc(), this.sn.wr());
    }
    Fc(e) {
      this.ec !== null && (this.ec.Wc -= e);
      let t = this.uc;
      (this.gs(t - e), (this.rc += t - this.uc));
    }
    Hc() {
      return this.uc + this.rc;
    }
    gl() {
      return this.cc;
    }
    Ms(e) {
      let t = this.cc;
      if ((this.Uc(e), this.yn.rightOffsetPixels !== void 0 && t !== 0)) {
        let e = (this.uc * t) / this.cc;
        this.uc = e;
      }
      (this.Ic(), this.sn.Nc(), this.sn.wr());
    }
    Wc() {
      return this.uc;
    }
    zl() {
      if (this.Gi()) return null;
      if (this.hc !== null) return this.hc;
      let e = this.cc,
        t =
          ((5 * (this.sn.N().layout.fontSize + 4)) / 8) *
          (this.yn.tickMarkMaxCharacterLength || 8),
        n = Math.round(t / e),
        r = Q(this.Ee()),
        i = Math.max(r.$a(), r.$a() - n),
        a = Math.max(r.bi(), r.bi() - n),
        o = this.Gu.Nu(e, t, this.yn.ignoreWhitespaceIndices, this.ac, this.lc),
        s = this.Tc() + n,
        c = this.Rc() - n,
        l = this.$c(),
        u = this.yn.fixLeftEdge || l,
        d = this.yn.fixRightEdge || l,
        f = 0;
      for (let e of o) {
        if (!(i <= e.index && e.index <= a)) continue;
        let n;
        (f < this.oc.length
          ? ((n = this.oc[f]),
            (n.coord = this.jt(e.index)),
            (n.label = this.jc(e)),
            (n.weight = e.weight))
          : ((n = {
              needAlignCoordinate: !1,
              coord: this.jt(e.index),
              label: this.jc(e),
              weight: e.weight,
            }),
            this.oc.push(n)),
          this.cc > t / 2 && !l
            ? (n.needAlignCoordinate = !1)
            : (n.needAlignCoordinate =
                (u && e.index <= s) || (d && e.index >= c)),
          f++);
      }
      return ((this.oc.length = f), (this.hc = this.oc), this.oc);
    }
    qc() {
      let e;
      ((this.Qu = !0),
        this.Ms(this.yn.barSpacing),
        (e =
          this.yn.rightOffsetPixels === void 0
            ? this.yn.rightOffset
            : this.yn.rightOffsetPixels / this.gl()),
        this.gs(e));
    }
    Yc(e) {
      ((this.Qu = !0), (this.Ku = e), this.Ic(), this.gc());
    }
    Kc(e, t) {
      let n = this.Lc(e),
        r = this.gl(),
        i = r + (r / 10) * t;
      (this.Ms(i),
        this.yn.rightBarStaysOnScroll || this.gs(this.Wc() + (n - this.Lc(e))));
    }
    c_(e) {
      (this.ko && this.m_(),
        this.Po === null &&
          this.ec === null &&
          (this.Gi() || ((this.Po = e), this.Zc())));
    }
    d_(e) {
      if (this.ec === null) return;
      let t = pr(this.T_ - e, 0, this.T_),
        n = pr(this.T_ - Q(this.Po), 0, this.T_);
      t !== 0 && n !== 0 && this.Ms((this.ec.gl * t) / n);
    }
    f_() {
      this.Po !== null && ((this.Po = null), this.Gc());
    }
    p_(e) {
      this.ko === null &&
        this.ec === null &&
        (this.Gi() || ((this.ko = e), this.Zc()));
    }
    v_(e) {
      if (this.ko === null) return;
      let t = (this.ko - e) / this.gl();
      ((this.uc = Q(this.ec).Wc + t), (this.Qu = !0), this.Ic());
    }
    m_() {
      this.ko !== null && ((this.ko = null), this.Gc());
    }
    Xc() {
      this.Jc(this.yn.rightOffset);
    }
    Jc(e, t = 400) {
      if (!isFinite(e))
        throw RangeError(`offset is required and must be finite number`);
      if (!isFinite(t) || t <= 0)
        throw RangeError(
          `animationDuration (optional) must be finite positive number`,
        );
      let n = this.uc,
        r = performance.now();
      this.sn.ps({
        Qc: (e) => (e - r) / t >= 1,
        td: (i) => {
          let a = Math.max(0, (i - r) / t);
          return a >= 1 ? e : n + (e - n) * a;
        },
        sr: (e) => {
          let i = (performance.now() - r) / t;
          i < 1 && (n -= e / (1 - i));
        },
      });
    }
    Pt(e, t) {
      ((this.Qu = !0), (this.Zu = e), this.Gu.Ou(e, t), this.Ic());
    }
    nd() {
      return this.tc;
    }
    sd() {
      return this.nc;
    }
    ed() {
      return this.sc;
    }
    Bc() {
      return this.Ku || 0;
    }
    rd(e, t) {
      let n = e.Bu(),
        r = (t && this.yn.rightOffsetPixels) || 0;
      (this.Uc((this.T_ - r) / n),
        (this.uc = e.bi() - this.Bc()),
        t && (this.uc = r ? r / this.gl() : this.yn.rightOffset),
        this.Ic(),
        (this.Qu = !0),
        this.sn.Nc(),
        this.sn.wr());
    }
    hd() {
      let e = this.Tc(),
        t = this.Rc();
      if (e === null || t === null) return;
      let n = (!this.yn.rightOffsetPixels && this.yn.rightOffset) || 0;
      this.rd(new qr(e, t + n), !0);
    }
    ad(e) {
      let t = new qr(e.from, e.to);
      this.rd(t);
    }
    rn(e) {
      return this.Vo.timeFormatter == null
        ? this.Tu.formatHorzItem(e.time)
        : this.Vo.timeFormatter(e.originalTime);
    }
    mc() {
      if (!this.yn.ignoreWhitespaceIndices) return;
      this.ac.clear();
      let e = this.sn.Jn();
      for (let t of e) for (let e of t.ml()) this.ac.set(e, !0);
      this.lc++;
    }
    ld() {
      return this._c;
    }
    yl() {
      let e = 1 / (window.devicePixelRatio || 1),
        t = this.yn.minBarSpacing;
      if (t >= e) return [1];
      let n = [1],
        r = 2;
      for (; r <= 512;) (t < e / r && n.push(r), (r *= 2));
      return n;
    }
    $c() {
      let e = this.sn.N().handleScroll,
        t = this.sn.N().handleScale;
      return !(
        e.horzTouchDrag ||
        e.mouseWheel ||
        e.pressedMouseMove ||
        e.vertTouchDrag ||
        t.axisDoubleClickReset.time ||
        t.axisPressedMouseMove.time ||
        t.mouseWheel ||
        t.pinch
      );
    }
    Tc() {
      return this.Zu.length === 0 ? null : 0;
    }
    Rc() {
      return this.Zu.length === 0 ? null : this.Zu.length - 1;
    }
    od(e) {
      return (this.T_ - 1 - e) / this.cc;
    }
    Lc(e) {
      let t = this.od(e),
        n = this.Bc() + this.uc - t;
      return Math.round(1e6 * n) / 1e6;
    }
    Uc(e) {
      let t = this.cc;
      ((this.cc = e),
        this.Vc(),
        t !== this.cc && ((this.Qu = !0), this._d(), this.vc()));
    }
    Cc() {
      if (!this.Qu) return;
      if (((this.Qu = !1), this.Gi())) return void this.ud(Xr.Yu());
      let e = this.Bc(),
        t = this.T_ / this.cc,
        n = this.uc + e,
        r = new qr(n - t + 1, n);
      this.ud(new Xr(r));
    }
    Vc() {
      let e = pr(this.cc, this.dd(), this.fd());
      this.cc !== e && ((this.cc = e), (this.Qu = !0));
    }
    fd() {
      return this.yn.maxBarSpacing > 0 ? this.yn.maxBarSpacing : 0.5 * this.T_;
    }
    dd() {
      return this.yn.fixLeftEdge && this.yn.fixRightEdge && this.Zu.length !== 0
        ? this.T_ / this.Zu.length
        : this.yn.minBarSpacing;
    }
    vc() {
      if (!this.yn.enableConflation) return void (this._c = 1);
      let e =
        (1 / (window.devicePixelRatio || 1)) *
        (this.yn.conflationThresholdFactor ?? 1);
      if (this.cc >= e) return void (this._c = 1);
      let t = e / this.cc,
        n = 2 ** Math.floor(Math.log2(t));
      this._c = Math.min(n, 512);
    }
    Ic() {
      let e = this.pd();
      e !== null && this.uc < e && ((this.uc = e), (this.Qu = !0));
      let t = this.vd();
      this.uc > t && ((this.uc = t), (this.Qu = !0));
    }
    pd() {
      let e = this.Tc(),
        t = this.Ku;
      return e === null || t === null
        ? null
        : e -
            t -
            1 +
            (this.yn.fixLeftEdge
              ? this.T_ / this.cc
              : Math.min(2, this.Zu.length, this.T_ / this.cc));
    }
    vd() {
      return this.yn.fixRightEdge
        ? 0
        : this.T_ / this.cc - Math.min(2, this.Zu.length, this.T_ / this.cc);
    }
    Zc() {
      this.ec = { gl: this.gl(), Wc: this.Wc() };
    }
    Gc() {
      this.ec = null;
    }
    jc(e) {
      let t = this.Xu.get(e.weight);
      return (
        t === void 0 &&
          ((t = new Kr((e) => this.md(e), this.Tu)), this.Xu.set(e.weight, t)),
        t.Ru(e)
      );
    }
    md(e) {
      return this.Tu.formatTickmark(e, this.Vo);
    }
    ud(e) {
      let t = this.Ju;
      ((this.Ju = e),
        Jr(t.ju(), this.Ju.ju()) || this.tc.p(),
        Jr(t.qu(), this.Ju.qu()) || this.nc.p(),
        this._d());
    }
    _d() {
      this.hc = null;
    }
    Mc() {
      (this._d(), this.Xu.clear());
    }
    fc() {
      this.Tu.updateFormatter(this.Vo);
    }
    gc() {
      if (!this.yn.fixLeftEdge) return;
      let e = this.Tc();
      if (e === null) return;
      let t = this.Ee();
      if (t === null) return;
      let n = t.$a() - e;
      if (n < 0) {
        let e = this.uc - n - 1;
        this.gs(e);
      }
      this.Vc();
    }
    bc() {
      (this.Ic(), this.Vc());
    }
    Oc(e) {
      return !this.yn.ignoreWhitespaceIndices || this.ac.get(e) || !1;
    }
    zc(e) {
      let t = (function* (e) {
          let t = Math.round(e),
            n = t < e,
            r = 1;
          for (;;)
            (n ? (yield t + r, yield t - r) : (yield t - r, yield t + r), r++);
        })(e),
        n = this.Rc();
      for (; n;) {
        let e = t.next().value;
        if (this.ac.get(e)) return e;
        if (e < 0 || e > n) break;
      }
      return e;
    }
    dc(e) {
      if (e.rightOffsetPixels !== void 0) {
        let t = e.rightOffsetPixels / (e.barSpacing || this.cc);
        this.sn.gs(t);
      }
    }
  },
  $r,
  ei,
  ti,
  ni,
  ri;
(function (e) {
  ((e[(e.OnTouchEnd = 0)] = `OnTouchEnd`),
    (e[(e.OnNextTap = 1)] = `OnNextTap`));
})(($r ||= {}));
var ii = class {
  constructor(e, t, n) {
    ((this.wd = null),
      (this.Md = []),
      (this.gd = []),
      (this.bd = null),
      (this.T_ = 0),
      (this.Sd = null),
      (this.xd = new $()),
      (this.Cd = new $()),
      (this.yd = null),
      (this.Pd = e),
      (this.yn = t),
      (this.Tu = n),
      (this.Io = new It(this.yn.layout.colorParsers)),
      (this.kd = new Nt(this)),
      (this.ha = new Qr(this, t.timeScale, this.yn.localization, n)),
      (this.Ct = new an(this, t.crosshair)),
      (this.Td = new fr(t.crosshair)),
      t.addDefaultPane && (this.Rd(0), this.Md[0].H_(2)),
      (this.Dd = this.Vd(0)),
      (this.Id = this.Vd(1)));
  }
  Ia() {
    this.Bd(sn.ys());
  }
  wr() {
    this.Bd(sn.Cs());
  }
  Xa() {
    this.Bd(new sn(1));
  }
  Ba(e) {
    let t = this.Ad(e);
    this.Bd(t);
  }
  fu() {
    return this.Sd;
  }
  Ed(e) {
    if (
      this.Sd?.du === e?.du &&
      this.Sd?.xu?.ie === e?.xu?.ie &&
      this.Sd?.xu?.ne === e?.xu?.ne &&
      this.Sd?.Su === e?.Su &&
      this.Sd?.re === e?.re
    )
      return;
    let t = this.Sd;
    ((this.Sd = e),
      t !== null && this.Ba(t.du),
      e !== null && e.du !== t?.du && this.Ba(e.du));
  }
  N() {
    return this.yn;
  }
  mr(e) {
    (Ct(this.yn, e),
      this.Md.forEach((t) => t.z_(e)),
      e.timeScale !== void 0 && this.ha.mr(e.timeScale),
      e.localization !== void 0 && this.ha.wc(e.localization),
      (e.leftPriceScale || e.rightPriceScale) && this.xd.p(),
      (this.Dd = this.Vd(0)),
      (this.Id = this.Vd(1)),
      this.Ia());
  }
  Ld(e, t, n = 0) {
    let r = this.Md[n];
    if (r === void 0) return;
    if (e === `left`)
      return (
        Ct(this.yn, { leftPriceScale: t }),
        r.z_({ leftPriceScale: t }),
        this.xd.p(),
        void this.Ia()
      );
    if (e === `right`)
      return (
        Ct(this.yn, { rightPriceScale: t }),
        r.z_({ rightPriceScale: t }),
        this.xd.p(),
        void this.Ia()
      );
    let i = this.Od(e, n);
    i !== null && (i.Ft.mr(t), this.xd.p());
  }
  Od(e, t) {
    let n = this.Md[t];
    if (n === void 0) return null;
    let r = n.N_(e);
    return r === null ? null : { Kn: n, Ft: r };
  }
  At() {
    return this.ha;
  }
  Zn() {
    return this.Md;
  }
  zd() {
    return this.Ct;
  }
  Nd() {
    return this.Cd;
  }
  Fd(e, t) {
    (e.jo(t), this.Nc());
  }
  U_(e) {
    ((this.T_ = e),
      this.ha.U_(this.T_),
      this.Md.forEach((t) => t.U_(e)),
      this.Nc());
  }
  Wd(e) {
    this.Md.length !== 1 &&
      (X(e >= 0 && e < this.Md.length, `Invalid pane index`),
      this.Hd(this.Md[e]) || (this.Md.splice(e, 1), this.Ia()));
  }
  Hd(e) {
    return e.Vt() && this.Md.every((t) => t === e || !t.Vt());
  }
  Ud(e, t) {
    let n = this.Md.filter((e) => e.Vt());
    if (n.length < 2) return;
    X(e >= 0 && e < this.Md.length, `Invalid pane index`);
    let r = this.Md[e];
    if (!r.Vt()) return;
    let i = n.reduce((e, t) => e + t.W_(), 0),
      a = n.reduce((e, t) => e + t.$t(), 0),
      o = a - 30 * (n.length - 1);
    t = Math.min(o, Math.max(30, t));
    let s = i / a,
      c = r.$t();
    r.H_(t * s);
    let l = t - c,
      u = n.length - 1;
    for (let e of n)
      if (e !== r) {
        let t = Math.min(o, Math.max(30, e.$t() - l / u));
        ((l -= e.$t() - t), --u);
        let n = t * s;
        e.H_(n);
      }
    this.Ia();
  }
  $d(e, t) {
    X(
      e >= 0 && e < this.Md.length && t >= 0 && t < this.Md.length,
      `Invalid pane index`,
    );
    let n = this.Md[e],
      r = this.Md[t];
    ((this.Md[e] = r), (this.Md[t] = n), this.Ia());
  }
  jd(e, t) {
    if (
      (X(
        e >= 0 && e < this.Md.length && t >= 0 && t < this.Md.length,
        `Invalid pane index`,
      ),
      e === t)
    )
      return;
    let [n] = this.Md.splice(e, 1);
    (this.Md.splice(t, 0, n), this.Ia());
  }
  iu(e, t, n) {
    e.iu(t, n);
  }
  nu(e, t, n) {
    (e.nu(t, n), this.Aa(), this.Bd(this.qd(e, 2)));
  }
  su(e, t) {
    (e.su(t), this.Bd(this.qd(e, 2)));
  }
  eu(e, t, n) {
    t.zo() || e.eu(t, n);
  }
  ru(e, t, n) {
    t.zo() || (e.ru(t, n), this.Aa(), this.Bd(this.qd(e, 2)));
  }
  hu(e, t) {
    t.zo() || (e.hu(t), this.Bd(this.qd(e, 2)));
  }
  ou(e, t) {
    (e.ou(t), this.Bd(this.qd(e, 2)));
  }
  Yd(e) {
    this.ha.c_(e);
  }
  Kd(e, t) {
    let n = this.At();
    if (n.Gi() || t === 0) return;
    let r = n.nn();
    ((e = Math.max(1, Math.min(e, r))), n.Kc(e, t), this.Nc());
  }
  Zd(e) {
    (this.Gd(0), this.Xd(e), this.Jd());
  }
  Qd(e) {
    (this.ha.d_(e), this.Nc());
  }
  tf() {
    (this.ha.f_(), this.wr());
  }
  Gd(e) {
    this.ha.p_(e);
  }
  Xd(e) {
    (this.ha.v_(e), this.Nc());
  }
  Jd() {
    (this.ha.m_(), this.wr());
  }
  Jn() {
    return this.gd;
  }
  Wn() {
    return (
      this.bd === null && (this.bd = this.gd.filter((e) => e.Vt())),
      this.bd
    );
  }
  Va() {
    this.bd = null;
  }
  if(e, t, n, r, i) {
    this.Ct.Vn(e, t);
    let a = NaN,
      o = this.ha.Ec(e, !0),
      s = this.ha.Ee();
    (s !== null && (o = Math.min(Math.max(s.$a(), o), s.bi())),
      (o = this.Ct.Fn(o)));
    let c = r.kn(),
      l = c.Lt();
    if (
      (l !== null && (a = c.Tn(t, l)),
      (a = this.Td.kl(a, o, r)),
      this.Ct.En(o, a, r),
      this.Xa(),
      !i)
    ) {
      let i = Gr(r, e, t);
      (this.Ed(i && { du: i.du, xu: i.xu, Su: i.Su || null, re: i.re }),
        this.Cd.p(this.Ct.Bt(), { x: e, y: t }, n));
    }
  }
  nf(e, t, n) {
    let r = n.kn(),
      i = r.Lt(),
      a = r.Nt(e, Q(i)),
      o = this.ha.Sc(t, !0),
      s = this.ha.jt(Q(o));
    this.if(s, a, null, n, !0);
  }
  sf(e) {
    (this.zd().On(), this.Xa(), e || this.Cd.p(null, null, null));
  }
  Aa() {
    let e = this.Ct.Kn();
    if (e !== null) {
      let t = this.Ct.Bn(),
        n = this.Ct.An();
      this.if(t, n, null, e);
    }
    this.Ct.Nn();
  }
  ef(e, t, n) {
    let r = this.ha.Rn(0);
    t !== void 0 && n !== void 0 && this.ha.Pt(t, n);
    let i = this.ha.Rn(0),
      a = this.ha.Bc(),
      o = this.ha.Ee();
    if (o !== null && r !== null && i !== null) {
      let t = o.ze(a),
        s = this.Tu.key(r) > this.Tu.key(i),
        c = e !== null && e > a && !s,
        l = this.ha.N().allowShiftVisibleRangeOnWhitespaceReplacement,
        u = t && (n !== void 0 || l) && this.ha.N().shiftVisibleRangeOnNewBar;
      if (c && !u) {
        let t = e - a;
        (this.ha.Yc(e), this.ha.Fc(t), this.rf(t));
        return;
      }
    }
    this.ha.Yc(e);
  }
  za(e) {
    e !== null && e.uu();
  }
  Ks(e) {
    if (
      (function (e) {
        return e instanceof Lr;
      })(e)
    )
      return e;
    let t = this.Md.find((t) => t.Dt().includes(e));
    return t === void 0 ? null : t;
  }
  Nc() {
    (this.Md.forEach((e) => e.uu()), this.Aa());
  }
  m() {
    (this.Md.forEach((e) => e.m()),
      (this.Md.length = 0),
      (this.yn.localization.priceFormatter = void 0),
      (this.yn.localization.percentageFormatter = void 0),
      (this.yn.localization.timeFormatter = void 0));
  }
  hf() {
    return this.kd;
  }
  Js() {
    return this.kd.N();
  }
  F_() {
    return this.xd;
  }
  af(e, t) {
    let n = this.Rd(t);
    (this.lf(e, n),
      this.gd.push(e),
      this.Va(),
      this.gd.length === 1 ? this.Ia() : this.wr());
  }
  _f(e) {
    let t = this.Ks(e),
      n = this.gd.indexOf(e);
    X(n !== -1, `Series not found`);
    let r = Q(t);
    (this.gd.splice(n, 1),
      r.o_(e),
      e.m && e.m(),
      this.Va(),
      this.ha.mc(),
      this.uf(r));
  }
  Da(e, t) {
    let n = Q(this.Ks(e));
    (n.o_(e, !0), n.a_(e, t, !0));
  }
  hd() {
    let e = sn.Cs();
    (e.us(), this.Bd(e));
  }
  cf(e) {
    let t = sn.Cs();
    (t.fs(e), this.Bd(t));
  }
  ws() {
    let e = sn.Cs();
    (e.ws(), this.Bd(e));
  }
  Ms(e) {
    let t = sn.Cs();
    (t.Ms(e), this.Bd(t));
  }
  gs(e) {
    let t = sn.Cs();
    (t.gs(e), this.Bd(t));
  }
  ps(e) {
    this.wd = e;
    let t = sn.Cs();
    (t.ps(e), this.Bd(t));
  }
  cs() {
    this.wd = null;
    let e = sn.Cs();
    (e.cs(), this.Bd(e));
  }
  df() {
    let e = this.yn.defaultVisiblePriceScaleId,
      t = this.yn.leftPriceScale.visible;
    return t === this.yn.rightPriceScale.visible ? e : t ? `left` : `right`;
  }
  ff(e, t) {
    if ((X(t >= 0, `Index should be greater or equal to 0`), t === this.pf(e)))
      return;
    let n = Q(this.Ks(e));
    n.o_(e);
    let r = this.Rd(t);
    this.lf(e, r);
    let i = !1;
    (n.Tl().length === 0 && (i = this.uf(n)), i || this.Ia());
  }
  vf() {
    return this.Id;
  }
  $() {
    return this.Dd;
  }
  Ut(e) {
    let t = this.Id,
      n = this.Dd;
    if (t === n) return t;
    if (
      ((e = Math.max(0, Math.min(100, Math.round(100 * e)))),
      this.yd === null || this.yd.oh !== n || this.yd._h !== t)
    )
      this.yd = { oh: n, _h: t, mf: new Map() };
    else {
      let t = this.yd.mf.get(e);
      if (t !== void 0) return t;
    }
    let r = this.Io.tt(n, t, e / 100);
    return (this.yd.mf.set(e, r), r);
  }
  wf(e) {
    return this.Md.indexOf(e);
  }
  Xi() {
    return this.Io;
  }
  Mf() {
    return this.gf();
  }
  gf(e) {
    let t = new Lr(this.ha, this);
    this.Md.push(t);
    let n = e ?? this.Md.length - 1,
      r = sn.ys();
    return (r.es(n, { rs: 0, hs: !0 }), this.Bd(r), t);
  }
  Rd(e) {
    return (
      X(e >= 0, `Index should be greater or equal to 0`),
      (e = Math.min(this.Md.length, e)) < this.Md.length
        ? this.Md[e]
        : this.gf(e)
    );
  }
  pf(e) {
    return this.Md.findIndex((t) => t.Z_().includes(e));
  }
  qd(e, t) {
    let n = new sn(t);
    if (e !== null) {
      let r = this.Md.indexOf(e);
      n.es(r, { rs: t });
    }
    return n;
  }
  Ad(e, t) {
    return (t === void 0 && (t = 2), this.qd(this.Ks(e), t));
  }
  Bd(e) {
    (this.Pd && this.Pd(e), this.Md.forEach((e) => e.gu().Mr().Pt()));
  }
  lf(e, t) {
    let n = e.N().priceScaleId,
      r = n === void 0 ? this.df() : n;
    (t.a_(e, r), on(r) || e.mr(e.N()));
  }
  Vd(e) {
    let t = this.yn.layout;
    return t.background.type === `gradient`
      ? e === 0
        ? t.background.topColor
        : t.background.bottomColor
      : t.background.color;
  }
  uf(e) {
    return (
      !e.Y_() &&
      e.Tl().length === 0 &&
      this.Md.length > 1 &&
      !this.Hd(e) &&
      (this.Md.splice(this.wf(e), 1), this.Ia(), !0)
    );
  }
  rf(e) {
    this.wd !== null && this.wd.sr(e);
  }
};
function ai(e) {
  if (e >= 1) return 0;
  let t = 0;
  for (; t < 8; t++) {
    if (Math.abs(Math.round(e) - e) < 1e-8) return t;
    e *= 10;
  }
  return t;
}
function oi(e) {
  return !wt(e) && !Et(e);
}
function si(e) {
  return wt(e);
}
((function (e) {
  ((e[(e.Disabled = 0)] = `Disabled`),
    (e[(e.Continuous = 1)] = `Continuous`),
    (e[(e.OnDataUpdate = 2)] = `OnDataUpdate`));
})((ei ||= {})),
  (function (e) {
    ((e[(e.LastBar = 0)] = `LastBar`),
      (e[(e.LastVisible = 1)] = `LastVisible`));
  })((ti ||= {})),
  (function (e) {
    ((e.Solid = `solid`), (e.VerticalGradient = `gradient`));
  })((ni ||= {})),
  (function (e) {
    ((e[(e.Year = 0)] = `Year`),
      (e[(e.Month = 1)] = `Month`),
      (e[(e.DayOfMonth = 2)] = `DayOfMonth`),
      (e[(e.Time = 3)] = `Time`),
      (e[(e.TimeWithSeconds = 4)] = `TimeWithSeconds`));
  })((ri ||= {})));
var ci = (e) => e.getUTCFullYear();
function li(e, t, n) {
  return t
    .replace(/yyyy/g, ((e) => un(ci(e), 4))(e))
    .replace(/yy/g, ((e) => un(ci(e) % 100, 2))(e))
    .replace(
      /MMMM/g,
      ((e, t) =>
        new Date(e.getUTCFullYear(), e.getUTCMonth(), 1).toLocaleString(t, {
          month: `long`,
        }))(e, n),
    )
    .replace(
      /MMM/g,
      ((e, t) =>
        new Date(e.getUTCFullYear(), e.getUTCMonth(), 1).toLocaleString(t, {
          month: `short`,
        }))(e, n),
    )
    .replace(/MM/g, ((e) => un(((e) => e.getUTCMonth() + 1)(e), 2))(e))
    .replace(/dd/g, ((e) => un(((e) => e.getUTCDate())(e), 2))(e));
}
var ui = class {
    constructor(e = `yyyy-MM-dd`, t = `default`) {
      ((this.bf = e), (this.Sf = t));
    }
    Ru(e) {
      return li(e, this.bf, this.Sf);
    }
  },
  di = class {
    constructor(e) {
      this.xf = e || `%h:%m:%s`;
    }
    Ru(e) {
      return this.xf
        .replace(`%h`, un(e.getUTCHours(), 2))
        .replace(`%m`, un(e.getUTCMinutes(), 2))
        .replace(`%s`, un(e.getUTCSeconds(), 2));
    }
  },
  fi = { Cf: `yyyy-MM-dd`, yf: `%h:%m:%s`, Pf: ` `, kf: `default` },
  pi = class {
    constructor(e = {}) {
      let t = { ...fi, ...e };
      ((this.Tf = new ui(t.Cf, t.kf)),
        (this.Rf = new di(t.yf)),
        (this.Df = t.Pf));
    }
    Ru(e) {
      return `${this.Tf.Ru(e)}${this.Df}${this.Rf.Ru(e)}`;
    }
  };
function mi(e) {
  return 60 * e * 60 * 1e3;
}
function hi(e) {
  return 60 * e * 1e3;
}
var gi = [
    { Vf: ((_i = 1), 1e3 * _i), If: 10 },
    { Vf: hi(1), If: 20 },
    { Vf: hi(5), If: 21 },
    { Vf: hi(30), If: 22 },
    { Vf: mi(1), If: 30 },
    { Vf: mi(3), If: 31 },
    { Vf: mi(6), If: 32 },
    { Vf: mi(12), If: 33 },
  ],
  _i;
function vi(e, t) {
  if (e.getUTCFullYear() !== t.getUTCFullYear()) return 70;
  if (e.getUTCMonth() !== t.getUTCMonth()) return 60;
  if (e.getUTCDate() !== t.getUTCDate()) return 50;
  for (let n = gi.length - 1; n >= 0; --n)
    if (
      Math.floor(t.getTime() / gi[n].Vf) !== Math.floor(e.getTime() / gi[n].Vf)
    )
      return gi[n].If;
  return 0;
}
function yi(e) {
  return e;
}
function bi(e) {
  let t = e;
  if ((Et(e) && (t = Ci(e)), !oi(t)))
    throw Error(`time must be of type BusinessDay`);
  let n = new Date(Date.UTC(t.year, t.month - 1, t.day, 0, 0, 0, 0));
  return { Bf: Math.round(n.getTime() / 1e3), Af: t };
}
function xi(e) {
  if (!si(e)) throw Error(`time must be of type isUTCTimestamp`);
  return { Bf: e };
}
var Si = /^\d\d\d\d-\d\d-\d\d$/;
function Ci(e) {
  if (!Si.test(e))
    throw Error(`Invalid date string=${e}, expected format=yyyy-mm-dd`);
  let t = new Date(e);
  if (isNaN(t.getTime()))
    throw Error(`Invalid date string=${e}, expected format=yyyy-mm-dd`);
  return {
    day: t.getUTCDate(),
    month: t.getUTCMonth() + 1,
    year: t.getUTCFullYear(),
  };
}
function wi(e) {
  Et(e.time) && (e.time = Ci(e.time));
}
var Ti = class {
  options() {
    return this.yn;
  }
  setOptions(e) {
    ((this.yn = e), this.updateFormatter(e.localization));
  }
  preprocessData(e) {
    Array.isArray(e)
      ? (function (e) {
          e.forEach(wi);
        })(e)
      : wi(e);
  }
  createConverterToInternalObj(e) {
    return Q(
      (function (e) {
        return e.length === 0 ? null : oi(e[0].time) || Et(e[0].time) ? bi : xi;
      })(e),
    );
  }
  key(e) {
    return typeof e == `object` && `Bf` in e
      ? e.Bf
      : this.key(this.convertHorzItemToInternal(e));
  }
  cacheKey(e) {
    let t = e;
    return t.Af === void 0
      ? new Date(1e3 * t.Bf).getTime()
      : new Date(Date.UTC(t.Af.year, t.Af.month - 1, t.Af.day)).getTime();
  }
  convertHorzItemToInternal(e) {
    return si((t = e)) ? xi(t) : oi(t) ? bi(t) : bi(Ci(t));
    var t;
  }
  updateFormatter(e) {
    if (!this.yn) return;
    let t = e.dateFormat;
    this.yn.timeScale.timeVisible
      ? (this.Ef = new pi({
          Cf: t,
          yf: this.yn.timeScale.secondsVisible ? `%h:%m:%s` : `%h:%m`,
          Pf: `   `,
          kf: e.locale,
        }))
      : (this.Ef = new ui(t, e.locale));
  }
  formatHorzItem(e) {
    let t = e;
    return this.Ef.Ru(new Date(1e3 * t.Bf));
  }
  formatTickmark(e, t) {
    let n = (function (e, t, n) {
        switch (e) {
          case 0:
          case 10:
            return t ? (n ? 4 : 3) : 2;
          case 20:
          case 21:
          case 22:
          case 30:
          case 31:
          case 32:
          case 33:
            return t ? 3 : 2;
          case 50:
            return 2;
          case 60:
            return 1;
          case 70:
            return 0;
        }
      })(
        e.weight,
        this.yn.timeScale.timeVisible,
        this.yn.timeScale.secondsVisible,
      ),
      r = this.yn.timeScale;
    if (r.tickMarkFormatter !== void 0) {
      let i = r.tickMarkFormatter(e.originalTime, n, t.locale);
      if (i !== null) return i;
    }
    return (function (e, t, n) {
      let r = { timeZone: `UTC` };
      switch (t) {
        case 0:
          r.year = `numeric`;
          break;
        case 1:
          r.month = `short`;
          break;
        case 2:
          r.day = `numeric`;
          break;
        case 3:
          ((r.hour12 = !1), (r.hour = `2-digit`), (r.minute = `2-digit`));
          break;
        case 4:
          ((r.hour12 = !1),
            (r.hour = `2-digit`),
            (r.minute = `2-digit`),
            (r.second = `2-digit`));
      }
      return (
        e.Af === void 0
          ? new Date(1e3 * e.Bf)
          : new Date(Date.UTC(e.Af.year, e.Af.month - 1, e.Af.day))
      ).toLocaleString(n, r);
    })(e.time, n, t.locale);
  }
  maxTickMarkWeight(e) {
    let t = e.reduce(Zr, e[0]).weight;
    return (t > 30 && t < 50 && (t = 30), t);
  }
  fillWeightsForPoints(e, t) {
    (function (e, t = 0) {
      if (e.length === 0) return;
      let n = t === 0 ? null : e[t - 1].time.Bf,
        r = n === null ? null : new Date(1e3 * n),
        i = 0;
      for (let a = t; a < e.length; ++a) {
        let t = e[a],
          o = new Date(1e3 * yi(t.time).Bf);
        (r !== null && (t.timeWeight = vi(o, r)),
          (i += yi(t.time).Bf - (n || yi(t.time).Bf)),
          (n = yi(t.time).Bf),
          (r = o));
      }
      if (t === 0 && e.length > 1) {
        let t = Math.ceil(i / (e.length - 1)),
          n = new Date(1e3 * (e[0].time.Bf - t));
        e[0].timeWeight = vi(new Date(1e3 * e[0].time.Bf), n);
      }
    })(e, t);
  }
  static Lf(e) {
    return Ct({ localization: { dateFormat: `dd MMM 'yy` } }, e ?? {});
  }
};
function Ei() {
  return window.navigator.userAgent.toLowerCase().indexOf(`firefox`) > -1;
}
function Di() {
  return /iPhone|iPad|iPod/.test(window.navigator.platform);
}
function Oi(e, t) {
  switch (e) {
    case `custom`:
      return t === void 0 ? `series` : `custom-object`;
    case `price-line`:
      return `custom-price-line`;
    case `marker`:
      return `series-marker`;
    case `primitive`:
      return `primitive`;
    default:
      return `series`;
  }
}
function ki(e) {
  return e + (e % 2);
}
function Ai(e) {
  window.chrome !== void 0 &&
    e.addEventListener(`mousedown`, (e) => {
      if (e.button === 1) return (e.preventDefault(), !1);
    });
}
var ji = class {
  constructor(e, t, n) {
    ((this.Of = 0),
      (this.zf = null),
      (this.Nf = { _t: -1 / 0, ut: 1 / 0 }),
      (this.Ff = 0),
      (this.Wf = null),
      (this.Hf = { _t: -1 / 0, ut: 1 / 0 }),
      (this.Uf = null),
      (this.$f = !1),
      (this.jf = null),
      (this.qf = null),
      (this.Yf = !1),
      (this.Kf = !1),
      (this.Zf = !1),
      (this.Gf = null),
      (this.Xf = null),
      (this.Jf = null),
      (this.Qf = null),
      (this.tp = null),
      (this.ip = null),
      (this.np = null),
      (this.sp = 0),
      (this.ep = !1),
      (this.rp = !1),
      (this.hp = !1),
      (this.ap = 0),
      (this.lp = null),
      (this.op = !Di()),
      (this._p = (e) => {
        this.up(e);
      }),
      (this.cp = (e) => {
        if (this.dp(e)) {
          let t = this.fp(e);
          if ((++this.Ff, this.Wf && this.Ff > 1)) {
            let { pp: n } = this.vp(Pi(e), this.Hf);
            (n < 30 && !this.Zf && this.mp(t, this.Mp.wp), this.gp());
          }
        } else {
          let t = this.fp(e);
          if ((++this.Of, this.zf && this.Of > 1)) {
            let { pp: n } = this.vp(Pi(e), this.Nf);
            (n < 5 && !this.Kf && this.bp(t, this.Mp.Sp), this.xp());
          }
        }
      }),
      (this.Cp = e),
      (this.Mp = t),
      (this.yn = n),
      this.yp());
  }
  m() {
    (this.Gf !== null && (this.Gf(), (this.Gf = null)),
      this.Xf !== null && (this.Xf(), (this.Xf = null)),
      this.Qf !== null && (this.Qf(), (this.Qf = null)),
      this.tp !== null && (this.tp(), (this.tp = null)),
      this.ip !== null && (this.ip(), (this.ip = null)),
      this.Jf !== null && (this.Jf(), (this.Jf = null)),
      this.Pp(),
      this.xp());
  }
  kp(e) {
    this.Qf && this.Qf();
    let t = this.Tp.bind(this);
    if (
      ((this.Qf = () => {
        this.Cp.removeEventListener(`mousemove`, t);
      }),
      this.Cp.addEventListener(`mousemove`, t),
      this.dp(e))
    )
      return;
    let n = this.fp(e);
    (this.bp(n, this.Mp.Rp), (this.op = !0));
  }
  xp() {
    (this.zf !== null && clearTimeout(this.zf),
      (this.Of = 0),
      (this.zf = null),
      (this.Nf = { _t: -1 / 0, ut: 1 / 0 }));
  }
  gp() {
    (this.Wf !== null && clearTimeout(this.Wf),
      (this.Ff = 0),
      (this.Wf = null),
      (this.Hf = { _t: -1 / 0, ut: 1 / 0 }));
  }
  Tp(e) {
    if (this.hp || this.qf !== null || this.dp(e)) return;
    let t = this.fp(e);
    (this.bp(t, this.Mp.Dp), (this.op = !0));
  }
  Vp(e) {
    let t = Ii(e.changedTouches, Q(this.lp));
    if (t === null || ((this.ap = Fi(e)), this.np !== null) || this.rp) return;
    this.ep = !0;
    let { Ip: n, Bp: r, pp: i } = this.vp(Pi(t), Q(this.qf));
    if (this.Yf || !(i < 5)) {
      if (!this.Yf) {
        let e = 0.5 * n,
          t = r >= e && !this.yn.Ap(),
          i = e > r && !this.yn.Ep();
        (t || i || (this.rp = !0),
          (this.Yf = !0),
          (this.Zf = !0),
          this.Pp(),
          this.gp());
      }
      if (!this.rp) {
        let n = this.fp(e, t);
        (this.mp(n, this.Mp.Lp), Ni(e));
      }
    }
  }
  Op(e) {
    if (e.button !== 0) return;
    let { pp: t } = this.vp(Pi(e), Q(this.jf));
    if ((t >= 5 && ((this.Kf = !0), this.xp()), this.Kf)) {
      let t = this.fp(e);
      this.bp(t, this.Mp.zp);
    }
  }
  vp(e, t) {
    let n = Math.abs(t._t - e._t),
      r = Math.abs(t.ut - e.ut);
    return { Ip: n, Bp: r, pp: n + r };
  }
  Np(e) {
    let t = Ii(e.changedTouches, Q(this.lp));
    if (
      (t === null && e.touches.length === 0 && (t = e.changedTouches[0]),
      t === null)
    )
      return;
    ((this.lp = null),
      (this.ap = Fi(e)),
      this.Pp(),
      (this.qf = null),
      (this.ip &&= (this.ip(), null)));
    let n = this.fp(e, t);
    if ((this.mp(n, this.Mp.Fp), ++this.Ff, this.Wf && this.Ff > 1)) {
      let { pp: e } = this.vp(Pi(t), this.Hf);
      (e < 30 && !this.Zf && this.mp(n, this.Mp.wp), this.gp());
    } else this.Zf || (this.mp(n, this.Mp.Wp), this.Mp.Wp && Ni(e));
    (this.Ff === 0 && Ni(e),
      e.touches.length === 0 && this.$f && ((this.$f = !1), Ni(e)));
  }
  up(e) {
    if (e.button !== 0) return;
    let t = this.fp(e);
    if (
      ((this.jf = null),
      (this.hp = !1),
      (this.tp &&= (this.tp(), null)),
      Ei() &&
        this.Cp.ownerDocument.documentElement.removeEventListener(
          `mouseleave`,
          this._p,
        ),
      !this.dp(e))
    )
      if ((this.bp(t, this.Mp.Hp), ++this.Of, this.zf && this.Of > 1)) {
        let { pp: n } = this.vp(Pi(e), this.Nf);
        (n < 5 && !this.Kf && this.bp(t, this.Mp.Sp), this.xp());
      } else this.Kf || this.bp(t, this.Mp.Up);
  }
  Pp() {
    this.Uf !== null && (clearTimeout(this.Uf), (this.Uf = null));
  }
  $p(e) {
    if (this.lp !== null) return;
    let t = e.changedTouches[0];
    ((this.lp = t.identifier), (this.ap = Fi(e)));
    let n = this.Cp.ownerDocument.documentElement;
    ((this.Zf = !1),
      (this.Yf = !1),
      (this.rp = !1),
      (this.qf = Pi(t)),
      (this.ip &&= (this.ip(), null)));
    {
      let t = this.Vp.bind(this),
        r = this.Np.bind(this);
      ((this.ip = () => {
        (n.removeEventListener(`touchmove`, t),
          n.removeEventListener(`touchend`, r));
      }),
        n.addEventListener(`touchmove`, t, { passive: !1 }),
        n.addEventListener(`touchend`, r, { passive: !1 }),
        this.Pp(),
        (this.Uf = setTimeout(this.jp.bind(this, e), 240)));
    }
    let r = this.fp(e, t);
    (this.mp(r, this.Mp.qp),
      this.Wf ||
        ((this.Ff = 0),
        (this.Wf = setTimeout(this.gp.bind(this), 500)),
        (this.Hf = Pi(t))));
  }
  Yp(e) {
    if (e.button !== 0) return;
    let t = this.Cp.ownerDocument.documentElement;
    (Ei() && t.addEventListener(`mouseleave`, this._p),
      (this.Kf = !1),
      (this.jf = Pi(e)),
      (this.tp &&= (this.tp(), null)));
    {
      let e = this.Op.bind(this),
        n = this.up.bind(this);
      ((this.tp = () => {
        (t.removeEventListener(`mousemove`, e),
          t.removeEventListener(`mouseup`, n));
      }),
        t.addEventListener(`mousemove`, e),
        t.addEventListener(`mouseup`, n));
    }
    if (((this.hp = !0), this.dp(e))) return;
    let n = this.fp(e);
    (this.bp(n, this.Mp.Kp),
      this.zf ||
        ((this.Of = 0),
        (this.zf = setTimeout(this.xp.bind(this), 500)),
        (this.Nf = Pi(e))));
  }
  yp() {
    (this.Cp.addEventListener(`mouseenter`, this.kp.bind(this)),
      this.Cp.addEventListener(`touchcancel`, this.Pp.bind(this)));
    {
      let e = this.Cp.ownerDocument,
        t = (e) => {
          this.Mp.Zp &&
            ((e.composed && this.Cp.contains(e.composedPath()[0])) ||
              (e.target && this.Cp.contains(e.target)) ||
              this.Mp.Zp());
        };
      ((this.Xf = () => {
        e.removeEventListener(`touchstart`, t);
      }),
        (this.Gf = () => {
          e.removeEventListener(`mousedown`, t);
        }),
        e.addEventListener(`mousedown`, t),
        e.addEventListener(`touchstart`, t, { passive: !0 }));
    }
    (Di() &&
      ((this.Jf = () => {
        this.Cp.removeEventListener(`dblclick`, this.cp);
      }),
      this.Cp.addEventListener(`dblclick`, this.cp)),
      this.Cp.addEventListener(`mouseleave`, this.Gp.bind(this)),
      this.Cp.addEventListener(`touchstart`, this.$p.bind(this), {
        passive: !0,
      }),
      Ai(this.Cp),
      this.Cp.addEventListener(`mousedown`, this.Yp.bind(this)),
      this.Xp(),
      this.Cp.addEventListener(`touchmove`, () => {}, { passive: !1 }));
  }
  Xp() {
    (this.Mp.Jp === void 0 && this.Mp.Qp === void 0 && this.Mp.tv === void 0) ||
      (this.Cp.addEventListener(`touchstart`, (e) => this.iv(e.touches), {
        passive: !0,
      }),
      this.Cp.addEventListener(
        `touchmove`,
        (e) => {
          if (
            e.touches.length === 2 &&
            this.np !== null &&
            this.Mp.Qp !== void 0
          ) {
            let t = Mi(e.touches[0], e.touches[1]) / this.sp;
            (this.Mp.Qp(this.np, t), Ni(e));
          }
        },
        { passive: !1 },
      ),
      this.Cp.addEventListener(`touchend`, (e) => {
        this.iv(e.touches);
      }));
  }
  iv(e) {
    (e.length === 1 && (this.ep = !1),
      e.length !== 2 || this.ep || this.$f ? this.nv() : this.sv(e));
  }
  sv(e) {
    let t = this.Cp.getBoundingClientRect() || { left: 0, top: 0 };
    ((this.np = {
      _t: (e[0].clientX - t.left + (e[1].clientX - t.left)) / 2,
      ut: (e[0].clientY - t.top + (e[1].clientY - t.top)) / 2,
    }),
      (this.sp = Mi(e[0], e[1])),
      this.Mp.Jp !== void 0 && this.Mp.Jp(),
      this.Pp());
  }
  nv() {
    this.np !== null &&
      ((this.np = null), this.Mp.tv !== void 0 && this.Mp.tv());
  }
  Gp(e) {
    if ((this.Qf && this.Qf(), this.dp(e) || !this.op)) return;
    let t = this.fp(e);
    (this.bp(t, this.Mp.ev), (this.op = !Di()));
  }
  jp(e) {
    let t = Ii(e.touches, Q(this.lp));
    if (t === null) return;
    let n = this.fp(e, t);
    (this.mp(n, this.Mp.rv), (this.Zf = !0), (this.$f = !0));
  }
  dp(e) {
    return e.sourceCapabilities &&
      e.sourceCapabilities.firesTouchEvents !== void 0
      ? e.sourceCapabilities.firesTouchEvents
      : Fi(e) < this.ap + 500;
  }
  mp(e, t) {
    t && t.call(this.Mp, e);
  }
  bp(e, t) {
    t && t.call(this.Mp, e);
  }
  fp(e, t) {
    let n = t || e,
      r = this.Cp.getBoundingClientRect() || { left: 0, top: 0 };
    return {
      clientX: n.clientX,
      clientY: n.clientY,
      pageX: n.pageX,
      pageY: n.pageY,
      screenX: n.screenX,
      screenY: n.screenY,
      localX: n.clientX - r.left,
      localY: n.clientY - r.top,
      ctrlKey: e.ctrlKey,
      altKey: e.altKey,
      shiftKey: e.shiftKey,
      metaKey: e.metaKey,
      hv:
        !e.type.startsWith(`mouse`) &&
        e.type !== `contextmenu` &&
        e.type !== `click`,
      av: e.type,
      lv: n.target,
      yu: e.view,
      ov: () => {
        e.type !== `touchstart` && Ni(e);
      },
    };
  }
};
function Mi(e, t) {
  let n = e.clientX - t.clientX,
    r = e.clientY - t.clientY;
  return Math.sqrt(n * n + r * r);
}
function Ni(e) {
  e.cancelable && e.preventDefault();
}
function Pi(e) {
  return { _t: e.pageX, ut: e.pageY };
}
function Fi(e) {
  return e.timeStamp || performance.now();
}
function Ii(e, t) {
  for (let n = 0; n < e.length; ++n) if (e[n].identifier === t) return e[n];
  return null;
}
var Li = class {
  constructor(e, t, n) {
    ((this.vn = !0),
      (this._v = null),
      (this.uv = null),
      (this.cv = !0),
      (this.dv = null),
      (this.fv = e),
      (this.pv = e.vv()[t]),
      (this.mv = e.vv()[n]),
      (this.wv = document.createElement(`tr`)),
      (this.wv.style.height = `1px`),
      (this.Mv = document.createElement(`td`)),
      (this.Mv.style.position = `relative`),
      (this.Mv.style.padding = `0`),
      (this.Mv.style.margin = `0`),
      this.Mv.setAttribute(`colspan`, `3`),
      this.gv(),
      this.wv.appendChild(this.Mv),
      (this.cv = this.fv.N().layout.panes.enableResize),
      this.cv ? this.bv() : ((this._v = null), (this.uv = null)));
  }
  m() {
    this.uv !== null && this.uv.m();
  }
  Sv() {
    return this.wv;
  }
  K_(e) {
    ((this.vn = e), (this.wv.style.display = e ? `` : `none`));
  }
  Vt() {
    return this.vn;
  }
  xv() {
    return Y({ width: this.mv.xv().width, height: 1 });
  }
  Cv() {
    return Y({
      width: this.mv.Cv().width,
      height: 1 * window.devicePixelRatio,
    });
  }
  yv(e, t, n) {
    let r = this.Cv();
    ((e.fillStyle = this.fv.N().layout.panes.separatorColor),
      e.fillRect(t, n, r.width, r.height));
  }
  Pt() {
    (this.gv(),
      this.fv.N().layout.panes.enableResize !== this.cv &&
        ((this.cv = this.fv.N().layout.panes.enableResize),
        this.cv
          ? this.bv()
          : (this._v !== null &&
              (this.Mv.removeChild(this._v.Pv),
              this.Mv.removeChild(this._v.kv),
              (this._v = null)),
            this.uv !== null && (this.uv.m(), (this.uv = null)))));
  }
  bv() {
    let e = document.createElement(`div`),
      t = e.style;
    ((t.position = `fixed`),
      (t.display = `none`),
      (t.zIndex = `49`),
      (t.top = `0`),
      (t.left = `0`),
      (t.width = `100%`),
      (t.height = `100%`),
      (t.cursor = `row-resize`),
      this.Mv.appendChild(e));
    let n = document.createElement(`div`),
      r = n.style;
    ((r.position = `absolute`),
      (r.zIndex = `50`),
      (r.top = `-4px`),
      (r.height = `9px`),
      (r.width = `100%`),
      (r.backgroundColor = ``),
      (r.cursor = `row-resize`),
      this.Mv.appendChild(n));
    let i = {
      Rp: this.Tv.bind(this),
      ev: this.Rv.bind(this),
      Kp: this.Dv.bind(this),
      qp: this.Dv.bind(this),
      zp: this.Vv.bind(this),
      Lp: this.Vv.bind(this),
      Hp: this.Iv.bind(this),
      Fp: this.Iv.bind(this),
    };
    ((this.uv = new ji(n, i, { Ap: () => !1, Ep: () => !0 })),
      (this._v = { kv: n, Pv: e }));
  }
  Bv() {
    let e = this.fv.vv(),
      t = e.indexOf(this.pv);
    for (; t >= 0 && !e[t].Av().Vt();) t--;
    return t >= 0 ? e[t] : null;
  }
  gv() {
    this.Mv.style.backgroundColor = this.fv.N().layout.panes.separatorColor;
  }
  Tv(e) {
    this._v !== null &&
      (this._v.kv.style.backgroundColor =
        this.fv.N().layout.panes.separatorHoverColor);
  }
  Rv(e) {
    this._v !== null &&
      this.dv === null &&
      (this._v.kv.style.backgroundColor = ``);
  }
  Dv(e) {
    if (this._v === null) return;
    let t = this.Bv();
    if (t === null || !this.mv.Av().Vt()) return;
    let n = t.Av().W_() + this.mv.Av().W_(),
      r = n / (t.xv().height + this.mv.xv().height),
      i = 30 * r;
    n <= 2 * i ||
      ((this.dv = {
        Ev: e.pageY,
        Lv: t.Av().W_(),
        Ov: n - i,
        zv: n,
        Nv: r,
        Fv: i,
        Wv: t,
      }),
      (this._v.Pv.style.display = `block`));
  }
  Vv(e) {
    let t = this.dv;
    if (t === null) return;
    let n = (e.pageY - t.Ev) * t.Nv,
      r = pr(t.Lv + n, t.Fv, t.Ov);
    (t.Wv.Av().H_(r), this.mv.Av().H_(t.zv - r), this.fv.Qt().Ia());
  }
  Iv(e) {
    this.dv !== null &&
      this._v !== null &&
      ((this.dv = null), (this._v.Pv.style.display = `none`));
  }
};
function Ri(e, t) {
  return e.Hv - t.Hv;
}
function zi(e, t, n) {
  let r = (e.Hv - t.Hv) / (e.wt - t.wt);
  return Math.sign(r) * Math.min(Math.abs(r), n);
}
var Bi = class {
    constructor(e, t, n, r) {
      ((this.Uv = null),
        (this.$v = null),
        (this.jv = null),
        (this.qv = null),
        (this.Yv = null),
        (this.Kv = 0),
        (this.Zv = 0),
        (this.Gv = e),
        (this.Xv = t),
        (this.Jv = n),
        (this.Ps = r));
    }
    Qv(e, t) {
      if (this.Uv !== null) {
        if (this.Uv.wt === t) return void (this.Uv.Hv = e);
        if (Math.abs(this.Uv.Hv - e) < this.Ps) return;
      }
      ((this.qv = this.jv),
        (this.jv = this.$v),
        (this.$v = this.Uv),
        (this.Uv = { wt: t, Hv: e }));
    }
    we(e, t) {
      if (this.Uv === null || this.$v === null || t - this.Uv.wt > 50) return;
      let n = 0,
        r = zi(this.Uv, this.$v, this.Xv),
        i = Ri(this.Uv, this.$v),
        a = [r],
        o = [i];
      if (((n += i), this.jv !== null)) {
        let e = zi(this.$v, this.jv, this.Xv);
        if (Math.sign(e) === Math.sign(r)) {
          let t = Ri(this.$v, this.jv);
          if ((a.push(e), o.push(t), (n += t), this.qv !== null)) {
            let e = zi(this.jv, this.qv, this.Xv);
            if (Math.sign(e) === Math.sign(r)) {
              let t = Ri(this.jv, this.qv);
              (a.push(e), o.push(t), (n += t));
            }
          }
        }
      }
      let s = 0;
      for (let e = 0; e < a.length; ++e) s += (o[e] / n) * a[e];
      Math.abs(s) < this.Gv ||
        ((this.Yv = { Hv: e, wt: t }),
        (this.Zv = s),
        (this.Kv = (function (e, t) {
          let n = Math.log(t);
          return Math.log((1 * n) / -e) / n;
        })(Math.abs(s), this.Jv)));
    }
    td(e) {
      let t = Q(this.Yv),
        n = this.tm(e);
      return t.Hv + (this.Zv * (this.Jv ** +n - 1)) / Math.log(this.Jv);
    }
    sr(e) {
      this.Yv !== null && (this.Yv.Hv = this.Yv.Hv - e);
    }
    Qc(e) {
      return this.Yv === null || this.tm(e) === this.Kv;
    }
    tm(e) {
      let t = Q(this.Yv),
        n = Math.max(0, e - t.wt);
      return Math.min(n, this.Kv);
    }
  },
  Vi = class {
    constructor(e, t) {
      ((this.im = void 0),
        (this.nm = void 0),
        (this.sm = void 0),
        (this.vn = !1),
        (this.rm = e),
        (this.hm = t),
        this.am());
    }
    Pt() {
      this.am();
    }
    lm() {
      (this.im && this.rm.removeChild(this.im),
        this.nm && this.rm.removeChild(this.nm),
        (this.im = void 0),
        (this.nm = void 0));
    }
    om() {
      return this.vn !== this._m() || this.sm !== this.um();
    }
    um() {
      return this.hm.Qt().Xi().J(this.hm.N().layout.textColor) > 160
        ? `dark`
        : `light`;
    }
    _m() {
      return this.hm.N().layout.attributionLogo;
    }
    dm() {
      let e = new URL(location.href);
      return e.hostname ? `&utm_source=` + e.hostname + e.pathname : ``;
    }
    am() {
      this.om() &&
        (this.lm(),
        (this.vn = this._m()),
        this.vn &&
          ((this.sm = this.um()),
          (this.nm = document.createElement(`style`)),
          (this.nm.innerText = `a#tv-attr-logo{--fill:#131722;--stroke:#fff;position:absolute;left:10px;bottom:10px;height:19px;width:35px;margin:0;padding:0;border:0;z-index:3;}a#tv-attr-logo[data-dark]{--fill:#D1D4DC;--stroke:#131722;}`),
          (this.im = document.createElement(`a`)),
          (this.im.href = `https://www.tradingview.com/?utm_medium=lwc-link&utm_campaign=lwc-chart${this.dm()}&utm_content=lwc-5.4.0`),
          (this.im.title = `Charting by TradingView`),
          (this.im.id = `tv-attr-logo`),
          (this.im.target = `_blank`),
          (this.im.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="35" height="19" fill="none"><g fill-rule="evenodd" clip-path="url(#a)" clip-rule="evenodd"><path fill="var(--stroke)" d="M2 0H0v10h6v9h21.4l.5-1.3 6-15 1-2.7H23.7l-.5 1.3-.2.6a5 5 0 0 0-7-.9V0H2Zm20 17h4l5.2-13 .8-2h-7l-1 2.5-.2.5-1.5 3.8-.3.7V17Zm-.8-10a3 3 0 0 0 .7-2.7A3 3 0 1 0 16.8 7h4.4ZM14 7V2H2v6h6v9h4V7h2Z"/><path fill="var(--fill)" d="M14 2H2v6h6v9h6V2Zm12 15h-7l6-15h7l-6 15Zm-7-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/></g><defs><clipPath id="a"><path fill="var(--stroke)" d="M0 0h35v19H0z"/></clipPath></defs></svg>`),
          this.im.toggleAttribute(`data-dark`, this.sm === `dark`),
          this.rm.appendChild(this.nm),
          this.rm.appendChild(this.im)));
    }
  };
function Hi(e, t) {
  let n = Q(e.ownerDocument).createElement(`canvas`);
  e.appendChild(n);
  let r = ut(n, {
    type: `device-pixel-content-box`,
    options: { allowResizeObserver: !0 },
    transform: (e, t) =>
      (function (e, t, n) {
        let r =
          e.width === 0 && e.height === 0
            ? Y({
                width: Math.round(t.width * n),
                height: Math.round(t.height * n),
              })
            : e;
        return Y({
          width: Math.max(r.width, t.width),
          height: Math.max(r.height, t.height),
        });
      })(e, t, window.devicePixelRatio),
  });
  return (r.resizeCanvasElement(t), r);
}
function Ui(e) {
  ((e.width = 1), (e.height = 1), e.getContext(`2d`)?.clearRect(0, 0, 1, 1));
}
function Wi(e, t, n, r) {
  e.Yh && e.Yh(t, n, r);
}
function Gi(e, t, n, r) {
  e.st(t, n, r);
}
function Ki(e, t, n, r) {
  qi(e(n, r), t, r);
}
function qi(e, t, n) {
  for (let r of e) {
    let e = r.Tt(n);
    e !== null && t(e);
  }
}
function Ji(e, t) {
  return (n) =>
    (function (e) {
      return e.Ft !== void 0;
    })(n) && (n.Ft()?.wl() ?? ``) === t
      ? (n.nl?.(e) ?? [])
      : [];
}
function Yi(e, t, n, r) {
  if (!e.length) return;
  let i = 0,
    a = e[0].$t(r, !0),
    o = t === 1 ? n / 2 - (e[0].Hi() - a / 2) : e[0].Hi() - a / 2 - n / 2;
  o = Math.max(0, o);
  for (let a = 1; a < e.length; a++) {
    let s = e[a],
      c = e[a - 1],
      l = c.$t(r, !1),
      u = s.Hi(),
      d = c.Hi();
    if (t === 1 ? u > d - l : u < d + l) {
      let r = d - l * t;
      s.Ui(r);
      let a = r - (t * l) / 2;
      if ((t === 1 ? a < 0 : a > n) && o > 0) {
        let r = t === 1 ? -1 - a : a - n,
          s = Math.min(r, o);
        for (let n = i; n < e.length; n++) e[n].Ui(e[n].Hi() + t * s);
        o -= s;
      }
    } else ((i = a), (o = t === 1 ? d - l - u : u - (d + l)));
  }
}
var Xi = class {
  constructor(e, t, n, r) {
    ((this.Ki = null),
      (this.fm = null),
      (this.pm = !1),
      (this.vm = new hn(200)),
      (this.wm = null),
      (this.Mm = 0),
      (this.gm = !1),
      (this.bm = () => {
        this.gm || this.yt.Sm().Qt().wr();
      }),
      (this.xm = () => {
        this.gm || this.yt.Sm().Qt().wr();
      }),
      (this.yt = e),
      (this.yn = t),
      (this.Do = t.layout),
      (this.kd = n),
      (this.Cm = r === `left`),
      (this.ym = Ji(`normal`, r)),
      (this.Pm = Ji(`top`, r)),
      (this.km = Ji(`bottom`, r)),
      (this.Mv = document.createElement(`div`)),
      (this.Mv.style.height = `100%`),
      (this.Mv.style.overflow = `hidden`),
      (this.Mv.style.width = `25px`),
      (this.Mv.style.left = `0`),
      (this.Mv.style.position = `relative`),
      (this.Tm = Hi(this.Mv, Y({ width: 16, height: 16 }))),
      this.Tm.subscribeSuggestedBitmapSizeChanged(this.bm));
    let i = this.Tm.canvasElement;
    ((i.style.position = `absolute`),
      (i.style.zIndex = `1`),
      (i.style.left = `0`),
      (i.style.top = `0`),
      (this.Rm = Hi(this.Mv, Y({ width: 16, height: 16 }))),
      this.Rm.subscribeSuggestedBitmapSizeChanged(this.xm));
    let a = this.Rm.canvasElement;
    ((a.style.position = `absolute`),
      (a.style.zIndex = `2`),
      (a.style.left = `0`),
      (a.style.top = `0`));
    let o = {
      Kp: this.Dv.bind(this),
      qp: this.Dv.bind(this),
      zp: this.Vv.bind(this),
      Lp: this.Vv.bind(this),
      Zp: this.Dm.bind(this),
      Hp: this.Iv.bind(this),
      Fp: this.Iv.bind(this),
      Sp: this.Vm.bind(this),
      wp: this.Vm.bind(this),
      Rp: this.Im.bind(this),
      ev: this.Rv.bind(this),
    };
    this.uv = new ji(this.Rm.canvasElement, o, {
      Ap: () => !this.yn.handleScroll.vertTouchDrag,
      Ep: () => !0,
    });
  }
  m() {
    (this.uv.m(),
      this.Rm.unsubscribeSuggestedBitmapSizeChanged(this.xm),
      Ui(this.Rm.canvasElement),
      this.Rm.dispose(),
      this.Tm.unsubscribeSuggestedBitmapSizeChanged(this.bm),
      Ui(this.Tm.canvasElement),
      this.Tm.dispose(),
      this.Ki !== null && this.Ki.u_().u(this),
      (this.Ki = null));
  }
  Sv() {
    return this.Mv;
  }
  P() {
    return this.Do.fontSize;
  }
  Bm() {
    let e = this.kd.N();
    return (this.wm !== e.k && (this.vm.zs(), (this.wm = e.k)), e);
  }
  Am() {
    if (this.Ki === null) return 0;
    let e = 0,
      t = this.Bm(),
      n = Q(
        this.Tm.canvasElement.getContext(`2d`, {
          colorSpace: this.yt.Sm().N().layout.colorSpace,
        }),
      );
    n.save();
    let r = this.Ki.zl();
    ((n.font = this.Em()),
      r.length > 0 &&
        (e = Math.max(
          this.vm.Vi(n, r[0].ro),
          this.vm.Vi(n, r[r.length - 1].ro),
        )));
    let i = this.Lm();
    for (let t = i.length; t--;) {
      let r = this.vm.Vi(n, i[t].ri());
      r > e && (e = r);
    }
    let a = this.Ki.Lt();
    if (
      a !== null &&
      this.fm !== null &&
      (o = this.yn.crosshair).mode !== 2 &&
      o.horzLine.visible &&
      o.horzLine.labelVisible
    ) {
      let t = this.Ki.Tn(1, a),
        r = this.Ki.Tn(this.fm.height - 2, a);
      e = Math.max(
        e,
        this.vm.Vi(
          n,
          this.Ki.Ji(Math.floor(Math.min(t, r)) + 0.11111111111111, a),
        ),
        this.vm.Vi(
          n,
          this.Ki.Ji(Math.ceil(Math.max(t, r)) - 0.11111111111111, a),
        ),
      );
    }
    var o;
    n.restore();
    let s = e || 34;
    return ki(Math.ceil(t.S + t.C + t.I + t.B + 5 + s));
  }
  Om(e) {
    (this.fm !== null && ot(this.fm, e)) ||
      ((this.fm = e),
      (this.gm = !0),
      this.Tm.resizeCanvasElement(e),
      this.Rm.resizeCanvasElement(e),
      (this.gm = !1),
      (this.Mv.style.width = `${e.width}px`),
      (this.Mv.style.height = `${e.height}px`));
  }
  zm() {
    return Q(this.fm).width;
  }
  un(e) {
    this.Ki !== e &&
      (this.Ki !== null && this.Ki.u_().u(this),
      (this.Ki = e),
      e.u_().i(this.Mo.bind(this), this));
  }
  Ft() {
    return this.Ki;
  }
  zs() {
    let e = this.yt.Av();
    this.yt.Sm().Qt().ou(e, Q(this.Ft()));
  }
  Nm(e) {
    if (this.fm === null) return;
    let t = { colorSpace: this.yt.Sm().N().layout.colorSpace };
    if (e !== 1) {
      (this.Fm(), this.Tm.applySuggestedBitmapSize());
      let e = ht(this.Tm, t);
      e !== null &&
        (e.useBitmapCoordinateSpace((e) => {
          (this.Wm(e), this.Hm(e));
        }),
        this.yt.Um(e, this.km),
        this.$m(e),
        this.yt.Um(e, this.ym),
        this.jm(e));
    }
    this.Rm.applySuggestedBitmapSize();
    let n = ht(this.Rm, t);
    n !== null &&
      (n.useBitmapCoordinateSpace(({ context: e, bitmapSize: t }) => {
        e.clearRect(0, 0, t.width, t.height);
      }),
      this.qm(n),
      this.yt.Um(n, this.Pm));
  }
  Cv() {
    return this.Tm.bitmapSize;
  }
  yv(e, t, n, r) {
    let i = this.Cv();
    if (
      i.width > 0 &&
      i.height > 0 &&
      (e.drawImage(this.Tm.canvasElement, t, n), r)
    ) {
      let r = this.Rm.canvasElement;
      e.drawImage(r, t, n);
    }
  }
  Pt() {
    this.Ki?.zl();
  }
  Dv(e) {
    if (
      this.Ki === null ||
      this.Ki.Gi() ||
      !this.yn.handleScale.axisPressedMouseMove.price
    )
      return;
    let t = this.yt.Sm().Qt(),
      n = this.yt.Av();
    ((this.pm = !0), t.iu(n, this.Ki, e.localY));
  }
  Vv(e) {
    if (this.Ki === null || !this.yn.handleScale.axisPressedMouseMove.price)
      return;
    let t = this.yt.Sm().Qt(),
      n = this.yt.Av(),
      r = this.Ki;
    t.nu(n, r, e.localY);
  }
  Dm() {
    if (this.Ki === null || !this.yn.handleScale.axisPressedMouseMove.price)
      return;
    let e = this.yt.Sm().Qt(),
      t = this.yt.Av(),
      n = this.Ki;
    this.pm && ((this.pm = !1), e.su(t, n));
  }
  Iv(e) {
    if (this.Ki === null || !this.yn.handleScale.axisPressedMouseMove.price)
      return;
    let t = this.yt.Sm().Qt(),
      n = this.yt.Av();
    ((this.pm = !1), t.su(n, this.Ki));
  }
  Vm(e) {
    this.yn.handleScale.axisDoubleClickReset.price && this.zs();
  }
  Im(e) {
    this.Ki !== null &&
      (!this.yt.Sm().Qt().N().handleScale.axisPressedMouseMove.price ||
        this.Ki.qe() ||
        this.Ki.Fo() ||
        this.Ym(1));
  }
  Rv(e) {
    this.Ym(0);
  }
  Lm() {
    let e = [],
      t = this.Ki === null ? void 0 : this.Ki;
    return (
      ((n) => {
        for (let r = 0; r < n.length; ++r) {
          let i = n[r].qn(this.yt.Av(), t);
          for (let t = 0; t < i.length; t++) e.push(i[t]);
        }
      })(this.yt.Av().Dt()),
      e
    );
  }
  Wm({ context: e, bitmapSize: t }) {
    let { width: n, height: r } = t,
      i = this.yt.Av().Qt(),
      a = i.$(),
      o = i.vf();
    a === o ? Kt(e, 0, 0, n, r, a) : Yt(e, 0, 0, n, r, a, o);
  }
  Hm({ context: e, bitmapSize: t, horizontalPixelRatio: n }) {
    if (this.fm === null || this.Ki === null || !this.Ki.N().borderVisible)
      return;
    e.fillStyle = this.Ki.N().borderColor;
    let r = Math.max(1, Math.floor(this.Bm().S * n)),
      i;
    ((i = this.Cm ? t.width - r : 0), e.fillRect(i, 0, r, t.height));
  }
  $m(e) {
    if (this.fm === null || this.Ki === null) return;
    let t = this.Ki.zl(),
      n = this.Ki.N(),
      r = this.Bm(),
      i = this.Cm ? this.fm.width - r.C : 0;
    (n.borderVisible &&
      n.ticksVisible &&
      e.useBitmapCoordinateSpace(
        ({ context: e, horizontalPixelRatio: a, verticalPixelRatio: o }) => {
          e.fillStyle = n.borderColor;
          let s = Math.max(1, Math.floor(o)),
            c = Math.floor(0.5 * o),
            l = Math.round(r.C * a);
          e.beginPath();
          for (let n of t)
            e.rect(Math.floor(i * a), Math.round(n.Bl * o) - c, l, s);
          e.fill();
        },
      ),
      e.useMediaCoordinateSpace(({ context: e }) => {
        ((e.font = this.Em()),
          (e.fillStyle = n.textColor ?? this.Do.textColor),
          (e.textAlign = this.Cm ? `right` : `left`),
          (e.textBaseline = `middle`));
        let a = this.Cm ? Math.round(i - r.I) : Math.round(i + r.C + r.I),
          o = t.map((t) => this.vm.Di(e, t.ro));
        for (let n = t.length; n--;) {
          let r = t[n];
          e.fillText(r.ro, a, r.Bl + o[n]);
        }
      }));
  }
  Fm() {
    if (this.fm === null || this.Ki === null) return;
    let e = this.fm.height / 2,
      t = [],
      n = this.Ki.Dt().slice(),
      r = this.yt.Av(),
      i = this.Bm();
    this.Ki === r.Gs() &&
      this.yt
        .Av()
        .Dt()
        .forEach((e) => {
          r.Zs(e) && n.push(e);
        });
    let a = this.Ki.Tl()[0],
      o = this.Ki;
    (n.forEach((n) => {
      let i = n.qn(r, o);
      (i.forEach((e) => {
        e.$i() && e.Wi() === null && (e.Ui(null), t.push(e));
      }),
        a === n && i.length > 0 && (e = i[0].Ai()));
    }),
      this.Ki.N().alignLabels && this.Km(t, i, e));
  }
  Km(e, t, n) {
    if (this.fm === null) return;
    let r = e.filter((e) => e.Ai() <= n),
      i = e.filter((e) => e.Ai() > n);
    (r.sort((e, t) => t.Ai() - e.Ai()),
      r.length && i.length && i.push(r[0]),
      i.sort((e, t) => e.Ai() - t.Ai()));
    for (let n of e) {
      let e = Math.floor(n.$t(t) / 2),
        r = n.Ai();
      (r > -e && r < e && n.Ui(e),
        r > this.fm.height - e &&
          r < this.fm.height + e &&
          n.Ui(this.fm.height - e));
    }
    (Yi(r, 1, this.fm.height, t), Yi(i, -1, this.fm.height, t));
  }
  jm(e) {
    if (this.fm === null) return;
    let t = this.Lm(),
      n = this.Bm(),
      r = this.Cm ? `right` : `left`;
    t.forEach((t) => {
      t.ji() && t.Tt(Q(this.Ki)).st(e, n, this.vm, r);
    });
  }
  qm(e) {
    if (this.fm === null || this.Ki === null) return;
    let t = this.yt.Sm().Qt(),
      n = [],
      r = this.yt.Av(),
      i = t.zd().qn(r, this.Ki);
    i.length && n.push(i);
    let a = this.Bm(),
      o = this.Cm ? `right` : `left`;
    n.forEach((t) => {
      t.forEach((t) => {
        t.Tt(Q(this.Ki)).st(e, a, this.vm, o);
      });
    });
  }
  Ym(e) {
    this.Mv.style.cursor = e === 1 ? `ns-resize` : `default`;
  }
  Mo() {
    let e = this.Am();
    (this.Mm < e && this.yt.Sm().Qt().Ia(), (this.Mm = e));
  }
  Em() {
    return Mt(this.Do.fontSize, this.Do.fontFamily);
  }
};
function Zi(e, t) {
  return e.ea?.(t) ?? [];
}
function Qi(e, t) {
  return e.jn?.(t) ?? [];
}
function $i(e, t) {
  return e.cn?.(t) ?? [];
}
function ea(e, t) {
  return e.sa?.(t) ?? [];
}
var ta = class e {
    constructor(e, t) {
      ((this.fm = Y({ width: 0, height: 0 })),
        (this.Zm = null),
        (this.Gm = null),
        (this.Xm = null),
        (this.Jm = null),
        (this.Qm = !1),
        (this.tw = new $()),
        (this.iw = new $()),
        (this.nw = 0),
        (this.sw = !1),
        (this.ew = null),
        (this.rw = !1),
        (this.hw = null),
        (this.aw = null),
        (this.gm = !1),
        (this.bm = () => {
          this.gm || this.lw === null || this.sn().wr();
        }),
        (this.xm = () => {
          this.gm || this.lw === null || this.sn().wr();
        }),
        (this.hm = e),
        (this.lw = t),
        this.lw.Mu().i(this.ow.bind(this), this, !0),
        (this._w = document.createElement(`td`)),
        (this._w.style.padding = `0`),
        (this._w.style.position = `relative`));
      let n = document.createElement(`div`);
      ((n.style.width = `100%`),
        (n.style.height = `100%`),
        (n.style.position = `relative`),
        (n.style.overflow = `hidden`),
        (this.uw = document.createElement(`td`)),
        (this.uw.style.padding = `0`),
        (this.cw = document.createElement(`td`)),
        (this.cw.style.padding = `0`),
        this._w.appendChild(n),
        (this.Tm = Hi(n, Y({ width: 16, height: 16 }))),
        this.Tm.subscribeSuggestedBitmapSizeChanged(this.bm));
      let r = this.Tm.canvasElement;
      ((r.style.position = `absolute`),
        (r.style.zIndex = `1`),
        (r.style.left = `0`),
        (r.style.top = `0`),
        (this.Rm = Hi(n, Y({ width: 16, height: 16 }))),
        this.Rm.subscribeSuggestedBitmapSizeChanged(this.xm));
      let i = this.Rm.canvasElement;
      ((i.style.position = `absolute`),
        (i.style.zIndex = `2`),
        (i.style.left = `0`),
        (i.style.top = `0`),
        (this.wv = document.createElement(`tr`)),
        this.wv.appendChild(this.uw),
        this.wv.appendChild(this._w),
        this.wv.appendChild(this.cw),
        this.dw(),
        (this.uv = new ji(this.Rm.canvasElement, this, {
          Ap: () => this.ew === null && !this.hm.N().handleScroll.vertTouchDrag,
          Ep: () => this.ew === null && !this.hm.N().handleScroll.horzTouchDrag,
        })));
    }
    m() {
      (this.Zm !== null && this.Zm.m(),
        this.Gm !== null && this.Gm.m(),
        (this.Xm = null),
        this.Rm.unsubscribeSuggestedBitmapSizeChanged(this.xm),
        Ui(this.Rm.canvasElement),
        this.Rm.dispose(),
        this.Tm.unsubscribeSuggestedBitmapSizeChanged(this.bm),
        Ui(this.Tm.canvasElement),
        this.Tm.dispose(),
        this.lw !== null && (this.lw.Mu().u(this), this.lw.m()),
        this.uv.m());
    }
    Av() {
      return Q(this.lw);
    }
    fw(t) {
      (this.lw !== null && this.lw.Mu().u(this),
        (this.lw = t),
        this.lw !== null && this.lw.Mu().i(e.prototype.ow.bind(this), this, !0),
        this.dw());
    }
    pw(e) {
      e
        ? ((this.Xm = this.Xm ?? new Vi(this._w, this.hm)), this.Xm.Pt())
        : (this.Xm?.lm(), (this.Xm = null));
    }
    Sm() {
      return this.hm;
    }
    Sv() {
      return this.wv;
    }
    dw() {
      if (this.lw !== null && (this.mw(), this.sn().Jn().length !== 0)) {
        if (this.Zm !== null) {
          let e = this.lw.Q_();
          this.Zm.un(Q(e));
        }
        if (this.Gm !== null) {
          let e = this.lw.tu();
          this.Gm.un(Q(e));
        }
      }
    }
    ww() {
      (this.Zm !== null && this.Zm.Pt(), this.Gm !== null && this.Gm.Pt());
    }
    W_() {
      return this.lw === null ? 0 : this.lw.W_();
    }
    H_(e) {
      this.lw && this.lw.H_(e);
    }
    Rp(e) {
      if (!this.lw) return;
      this.Mw();
      let t = e.localX,
        n = e.localY;
      this.gw(t, n, e);
    }
    Kp(e) {
      (this.Mw(), this.bw(), this.gw(e.localX, e.localY, e));
    }
    Dp(e) {
      if (!this.lw) return;
      this.Mw();
      let t = e.localX,
        n = e.localY;
      this.gw(t, n, e);
    }
    Up(e) {
      this.lw !== null &&
        (this.Mw(), this.gw(e.localX, e.localY, e), this.Sw(e));
    }
    Sp(e) {
      this.lw !== null && this.xw(this.iw, e);
    }
    wp(e) {
      this.Sp(e);
    }
    zp(e) {
      (this.Mw(), this.Cw(e), this.gw(e.localX, e.localY, e));
    }
    Hp(e) {
      this.lw !== null && (this.Mw(), (this.sw = !1), this.yw(e));
    }
    Wp(e) {
      this.lw !== null && this.Sw(e);
    }
    rv(e) {
      if (((this.sw = !0), this.ew === null)) {
        let t = { x: e.localX, y: e.localY };
        this.Pw(t, t, e);
      }
    }
    ev(e) {
      this.lw !== null && (this.Mw(), this.lw.Qt().Ed(null), this.kw());
    }
    Tw() {
      return this.tw;
    }
    Rw() {
      return this.iw;
    }
    Jp() {
      ((this.nw = 1), this.sn().cs());
    }
    Qp(e, t) {
      if (!this.hm.N().handleScale.pinch) return;
      let n = 5 * (t - this.nw);
      ((this.nw = t), this.sn().Kd(e._t, n));
    }
    qp(e) {
      ((this.sw = !1), (this.rw = this.ew !== null), this.bw());
      let t = this.sn().zd();
      this.ew !== null &&
        t.Vt() &&
        ((this.hw = { x: t.ni(), y: t.si() }),
        (this.ew = { x: e.localX, y: e.localY }));
    }
    Lp(e) {
      if (this.lw === null) return;
      let t = e.localX,
        n = e.localY;
      if (this.ew !== null) {
        this.rw = !1;
        let r = Q(this.hw),
          i = r.x + (t - this.ew.x),
          a = r.y + (n - this.ew.y);
        this.gw(i, a, e);
        return;
      }
      this.Cw(e);
    }
    Fp(e) {
      (this.Sm().N().trackingMode.exitMode === 0 && (this.rw = !0),
        this.Dw(),
        this.yw(e));
    }
    Qs(e, t) {
      let n = this.lw;
      return n === null ? null : Gr(n, e, t);
    }
    Vw(e, t) {
      Q(t === `left` ? this.Zm : this.Gm).Om(
        Y({ width: e, height: this.fm.height }),
      );
    }
    xv() {
      return this.fm;
    }
    Om(e) {
      ot(this.fm, e) ||
        ((this.fm = e),
        (this.gm = !0),
        this.Tm.resizeCanvasElement(e),
        this.Rm.resizeCanvasElement(e),
        (this.gm = !1),
        (this._w.style.width = e.width + `px`),
        (this._w.style.height = e.height + `px`));
    }
    Iw() {
      let e = Q(this.lw);
      (e.X_(e.Q_()), e.X_(e.tu()));
      for (let t of e.Tl())
        if (e.Zs(t)) {
          let n = t.Ft();
          (n !== null && e.X_(n), t.Nn());
        }
      for (let t of e.bu()) t.Nn();
    }
    Cv() {
      return this.Tm.bitmapSize;
    }
    yv(e, t, n, r) {
      let i = this.Cv();
      if (
        i.width > 0 &&
        i.height > 0 &&
        (e.drawImage(this.Tm.canvasElement, t, n), r)
      ) {
        let r = this.Rm.canvasElement;
        e !== null && e.drawImage(r, t, n);
      }
    }
    Nm(e) {
      if (e === 0 || this.lw === null || (e > 1 && this.Iw(), !this.lw.Vt()))
        return;
      (this.Zm !== null && this.Zm.Nm(e), this.Gm !== null && this.Gm.Nm(e));
      let t = { colorSpace: this.hm.N().layout.colorSpace };
      if (e !== 1) {
        this.Tm.applySuggestedBitmapSize();
        let e = ht(this.Tm, t);
        e !== null &&
          (e.useBitmapCoordinateSpace((e) => {
            this.Wm(e);
          }),
          this.lw &&
            (this.Bw(e, Zi), this.Aw(e), this.Bw(e, Qi), this.Bw(e, $i)));
      }
      this.Rm.applySuggestedBitmapSize();
      let n = ht(this.Rm, t);
      n !== null &&
        (n.useBitmapCoordinateSpace(({ context: e, bitmapSize: t }) => {
          e.clearRect(0, 0, t.width, t.height);
        }),
        this.Ew(n),
        this.Bw(n, ea),
        this.Bw(n, $i));
    }
    Lw() {
      return this.Zm;
    }
    Ow() {
      return this.Gm;
    }
    Um(e, t) {
      this.Bw(e, t);
    }
    ow() {
      (this.lw !== null && this.lw.Mu().u(this), (this.lw = null));
    }
    Sw(e) {
      this.xw(this.tw, e);
    }
    xw(e, t) {
      let n = t.localX,
        r = t.localY;
      e.v() && e.p(this.sn().At().Ec(n), { x: n, y: r }, t);
    }
    Wm({ context: e, bitmapSize: t }) {
      let { width: n, height: r } = t,
        i = this.sn(),
        a = i.$(),
        o = i.vf();
      a === o ? Kt(e, 0, 0, n, r, o) : Yt(e, 0, 0, n, r, a, o);
    }
    Aw(e) {
      let t = Q(this.lw),
        n = t.gu().Mr().Tt(t);
      n !== null && n.st(e, !1);
    }
    Ew(e) {
      this.zw(e, Qi, Gi, this.sn().zd());
    }
    Bw(e, t) {
      let n = Q(this.lw),
        r = t === Qi ? this.Nw() : null,
        i = r === null ? null : this.Fw(r, n),
        a = n.bu();
      if (i === null || r === null) {
        let r = n.cu();
        (this.Ww(e, t, Wi, a, r), this.Ww(e, t, Gi, a, r));
        return;
      }
      let o = n.Dt(),
        s = (e) => (e === r ? i.tl : void 0);
      (this.Ww(e, t, Wi, a, o, s),
        this.Ww(e, t, Gi, a, o, s),
        this.zw(e, t, Wi, r, i.sa),
        this.zw(e, t, Gi, r, i.sa));
    }
    Ww(e, t, n, r, i, a) {
      for (let i of r) this.zw(e, t, n, i);
      if (a !== void 0) for (let r of i) this.zw(e, t, n, r, a(r));
      else for (let r of i) this.zw(e, t, n, r);
    }
    Nw() {
      let e = Q(this.lw),
        t = e.Qt().fu()?.du;
      if (!e.Qt().N().hoveredSeriesOnTop || t === void 0) return null;
      for (let n of e.Dt()) if (n === t) return n;
      return null;
    }
    Fw(e, t) {
      let n = e.Qa?.(t) ?? null;
      return n === null || n.sa.length === 0 ? null : n;
    }
    zw(e, t, n, r, i) {
      let a = Q(this.lw),
        o = a.Qt().fu(),
        s = o !== null && o.du === r,
        c = o !== null && s && o.xu !== void 0 ? o.xu.ne : void 0,
        l = (t) => n(t, e, s, c);
      i === void 0 ? Ki(t, l, r, a) : qi(i, l, a);
    }
    mw() {
      if (this.lw === null) return;
      let e = this.hm,
        t = this.lw.Q_().N().visible,
        n = this.lw.tu().N().visible;
      (t ||
        this.Zm === null ||
        (this.uw.removeChild(this.Zm.Sv()), this.Zm.m(), (this.Zm = null)),
        n ||
          this.Gm === null ||
          (this.cw.removeChild(this.Gm.Sv()), this.Gm.m(), (this.Gm = null)));
      let r = e.Qt().hf();
      (t &&
        this.Zm === null &&
        ((this.Zm = new Xi(this, e.N(), r, `left`)),
        this.uw.appendChild(this.Zm.Sv())),
        n &&
          this.Gm === null &&
          ((this.Gm = new Xi(this, e.N(), r, `right`)),
          this.cw.appendChild(this.Gm.Sv())));
    }
    Hw(e) {
      return (e.hv && this.sw) || this.ew !== null;
    }
    gw(e, t, n) {
      ((e = Math.max(0, Math.min(e, this.fm.width - 1))),
        (t = Math.max(0, Math.min(t, this.fm.height - 1))),
        this.sn().if(e, t, n, Q(this.lw)));
    }
    kw() {
      this.sn().sf();
    }
    Dw() {
      this.rw && ((this.ew = null), this.kw());
    }
    Pw(e, t, n) {
      ((this.ew = e), (this.rw = !1), this.gw(t.x, t.y, n));
      let r = this.sn().zd();
      this.hw = { x: r.ni(), y: r.si() };
    }
    sn() {
      return this.hm.Qt();
    }
    yw(e) {
      if (!this.Qm) return;
      let t = this.sn(),
        n = this.Av();
      if (
        (t.hu(n, n.kn()),
        (this.Jm = null),
        (this.Qm = !1),
        t.Jd(),
        this.aw !== null)
      ) {
        let e = performance.now(),
          n = t.At();
        (this.aw.we(n.Wc(), e), this.aw.Qc(e) || t.ps(this.aw));
      }
    }
    Mw() {
      this.ew = null;
    }
    bw() {
      if (this.lw) {
        if (
          (this.sn().cs(),
          document.activeElement !== document.body &&
            document.activeElement !== document.documentElement)
        )
          Q(document.activeElement).blur();
        else {
          let e = document.getSelection();
          e !== null && e.removeAllRanges();
        }
        !this.lw.kn().Gi() && this.sn().At().Gi();
      }
    }
    Cw(e) {
      if (this.lw === null) return;
      let t = this.sn(),
        n = t.At();
      if (n.Gi()) return;
      let r = this.hm.N(),
        i = r.handleScroll,
        a = r.kineticScroll;
      if (
        (!i.pressedMouseMove || e.hv) &&
        ((!i.horzTouchDrag && !i.vertTouchDrag) || !e.hv)
      )
        return;
      let o = this.lw.kn(),
        s = performance.now();
      if (
        (this.Jm !== null ||
          this.Hw(e) ||
          (this.Jm = {
            x: e.clientX,
            y: e.clientY,
            Bf: s,
            Uw: e.localX,
            $w: e.localY,
          }),
        this.Jm !== null &&
          !this.Qm &&
          (this.Jm.x !== e.clientX || this.Jm.y !== e.clientY))
      ) {
        if ((e.hv && a.touch) || (!e.hv && a.mouse)) {
          let e = n.gl();
          ((this.aw = new Bi(0.2 / e, 7 / e, 0.997, 15 / e)),
            this.aw.Qv(n.Hc(), this.Jm.Bf));
        } else this.aw = null;
        (o.Gi() || t.eu(this.lw, o, e.localY), t.Gd(e.localX), (this.Qm = !0));
      }
      this.Qm &&
        (o.Gi() || t.ru(this.lw, o, e.localY),
        t.Xd(e.localX),
        this.aw !== null && this.aw.Qv(n.Hc(), s));
    }
  },
  na = class {
    constructor(e, t, n, r, i) {
      ((this.xt = !0),
        (this.fm = Y({ width: 0, height: 0 })),
        (this.bm = () => this.Nm(3)),
        (this.Cm = e === `left`),
        (this.kd = n.hf),
        (this.yn = t),
        (this.jw = r),
        (this.qw = i),
        (this.Mv = document.createElement(`div`)),
        (this.Mv.style.width = `25px`),
        (this.Mv.style.height = `100%`),
        (this.Mv.style.overflow = `hidden`),
        (this.Tm = Hi(this.Mv, Y({ width: 16, height: 16 }))),
        this.Tm.subscribeSuggestedBitmapSizeChanged(this.bm));
    }
    m() {
      (this.Tm.unsubscribeSuggestedBitmapSizeChanged(this.bm),
        Ui(this.Tm.canvasElement),
        this.Tm.dispose());
    }
    Sv() {
      return this.Mv;
    }
    xv() {
      return this.fm;
    }
    Om(e) {
      ot(this.fm, e) ||
        ((this.fm = e),
        this.Tm.resizeCanvasElement(e),
        (this.Mv.style.width = `${e.width}px`),
        (this.Mv.style.height = `${e.height}px`),
        (this.xt = !0));
    }
    Nm(e) {
      if ((e < 3 && !this.xt) || this.fm.width === 0 || this.fm.height === 0)
        return;
      ((this.xt = !1), this.Tm.applySuggestedBitmapSize());
      let t = ht(this.Tm, { colorSpace: this.yn.layout.colorSpace });
      t !== null &&
        t.useBitmapCoordinateSpace((e) => {
          (this.Wm(e), this.Hm(e));
        });
    }
    Cv() {
      return this.Tm.bitmapSize;
    }
    yv(e, t, n) {
      let r = this.Cv();
      r.width > 0 && r.height > 0 && e.drawImage(this.Tm.canvasElement, t, n);
    }
    Hm({
      context: e,
      bitmapSize: t,
      horizontalPixelRatio: n,
      verticalPixelRatio: r,
    }) {
      if (!this.jw()) return;
      e.fillStyle = this.yn.timeScale.borderColor;
      let i = Math.floor(this.kd.N().S * n),
        a = Math.floor(this.kd.N().S * r),
        o = this.Cm ? t.width - i : 0;
      e.fillRect(o, 0, i, a);
    }
    Wm({ context: e, bitmapSize: t }) {
      Kt(e, 0, 0, t.width, t.height, this.qw());
    }
  };
function ra(e) {
  return (t) => t.sl?.(e) ?? [];
}
var ia = ra(`normal`),
  aa = ra(`top`),
  oa = ra(`bottom`),
  sa = class {
    constructor(e, t) {
      ((this.Yw = null),
        (this.Kw = null),
        (this.M = null),
        (this.Zw = !1),
        (this.fm = Y({ width: 0, height: 0 })),
        (this.Gw = new $()),
        (this.vm = new hn(5)),
        (this.gm = !1),
        (this.bm = () => {
          this.gm || this.hm.Qt().wr();
        }),
        (this.xm = () => {
          this.gm || this.hm.Qt().wr();
        }),
        (this.hm = e),
        (this.Tu = t),
        (this.yn = e.N().layout),
        (this.im = document.createElement(`tr`)),
        (this.Xw = document.createElement(`td`)),
        (this.Xw.style.padding = `0`),
        (this.Jw = document.createElement(`td`)),
        (this.Jw.style.padding = `0`),
        (this.Mv = document.createElement(`td`)),
        (this.Mv.style.height = `25px`),
        (this.Mv.style.padding = `0`),
        (this.Qw = document.createElement(`div`)),
        (this.Qw.style.width = `100%`),
        (this.Qw.style.height = `100%`),
        (this.Qw.style.position = `relative`),
        (this.Qw.style.overflow = `hidden`),
        this.Mv.appendChild(this.Qw),
        (this.Tm = Hi(this.Qw, Y({ width: 16, height: 16 }))),
        this.Tm.subscribeSuggestedBitmapSizeChanged(this.bm));
      let n = this.Tm.canvasElement;
      ((n.style.position = `absolute`),
        (n.style.zIndex = `1`),
        (n.style.left = `0`),
        (n.style.top = `0`),
        (this.Rm = Hi(this.Qw, Y({ width: 16, height: 16 }))),
        this.Rm.subscribeSuggestedBitmapSizeChanged(this.xm));
      let r = this.Rm.canvasElement;
      ((r.style.position = `absolute`),
        (r.style.zIndex = `2`),
        (r.style.left = `0`),
        (r.style.top = `0`),
        this.im.appendChild(this.Xw),
        this.im.appendChild(this.Mv),
        this.im.appendChild(this.Jw),
        this.tM(),
        this.hm.Qt().F_().i(this.tM.bind(this), this),
        (this.uv = new ji(this.Rm.canvasElement, this, {
          Ap: () => !0,
          Ep: () => !this.hm.N().handleScroll.horzTouchDrag,
        })));
    }
    m() {
      (this.uv.m(),
        this.Yw !== null && this.Yw.m(),
        this.Kw !== null && this.Kw.m(),
        this.Rm.unsubscribeSuggestedBitmapSizeChanged(this.xm),
        Ui(this.Rm.canvasElement),
        this.Rm.dispose(),
        this.Tm.unsubscribeSuggestedBitmapSizeChanged(this.bm),
        Ui(this.Tm.canvasElement),
        this.Tm.dispose());
    }
    Sv() {
      return this.im;
    }
    iM() {
      return this.Yw;
    }
    nM() {
      return this.Kw;
    }
    Kp(e) {
      if (this.Zw) return;
      this.Zw = !0;
      let t = this.hm.Qt();
      !t.At().Gi() &&
        this.hm.N().handleScale.axisPressedMouseMove.time &&
        t.Yd(e.localX);
    }
    qp(e) {
      this.Kp(e);
    }
    Zp() {
      let e = this.hm.Qt();
      !e.At().Gi() &&
        this.Zw &&
        ((this.Zw = !1),
        this.hm.N().handleScale.axisPressedMouseMove.time && e.tf());
    }
    zp(e) {
      let t = this.hm.Qt();
      !t.At().Gi() &&
        this.hm.N().handleScale.axisPressedMouseMove.time &&
        t.Qd(e.localX);
    }
    Lp(e) {
      this.zp(e);
    }
    Hp() {
      this.Zw = !1;
      let e = this.hm.Qt();
      (e.At().Gi() && !this.hm.N().handleScale.axisPressedMouseMove.time) ||
        e.tf();
    }
    Fp() {
      this.Hp();
    }
    Sp() {
      this.hm.N().handleScale.axisDoubleClickReset.time && this.hm.Qt().ws();
    }
    wp() {
      this.Sp();
    }
    Rp() {
      this.hm.Qt().N().handleScale.axisPressedMouseMove.time && this.Ym(1);
    }
    ev() {
      this.Ym(0);
    }
    xv() {
      return this.fm;
    }
    sM() {
      return this.Gw;
    }
    eM(e, t, n) {
      (ot(this.fm, e) ||
        ((this.fm = e),
        (this.gm = !0),
        this.Tm.resizeCanvasElement(e),
        this.Rm.resizeCanvasElement(e),
        (this.gm = !1),
        (this.Mv.style.width = `${e.width}px`),
        (this.Mv.style.height = `${e.height}px`),
        this.Gw.p(e)),
        this.Yw !== null && this.Yw.Om(Y({ width: t, height: e.height })),
        this.Kw !== null && this.Kw.Om(Y({ width: n, height: e.height })));
    }
    rM() {
      let e = this.hM();
      return Math.ceil(e.S + e.C + e.P + e.A + e.V + e.aM);
    }
    Pt() {
      this.hm.Qt().At().zl();
    }
    Cv() {
      return this.Tm.bitmapSize;
    }
    yv(e, t, n, r) {
      let i = this.Cv();
      if (
        i.width > 0 &&
        i.height > 0 &&
        (e.drawImage(this.Tm.canvasElement, t, n), r)
      ) {
        let r = this.Rm.canvasElement;
        e.drawImage(r, t, n);
      }
    }
    Nm(e) {
      if (e === 0) return;
      let t = { colorSpace: this.yn.colorSpace };
      if (e !== 1) {
        this.Tm.applySuggestedBitmapSize();
        let n = ht(this.Tm, t);
        (n !== null &&
          (n.useBitmapCoordinateSpace((e) => {
            (this.Wm(e), this.Hm(e), this.lM(n, oa));
          }),
          this.$m(n),
          this.lM(n, ia)),
          this.Yw !== null && this.Yw.Nm(e),
          this.Kw !== null && this.Kw.Nm(e));
      }
      this.Rm.applySuggestedBitmapSize();
      let n = ht(this.Rm, t);
      n !== null &&
        (n.useBitmapCoordinateSpace(({ context: e, bitmapSize: t }) => {
          e.clearRect(0, 0, t.width, t.height);
        }),
        this.oM([...this.hm.Qt().Jn(), this.hm.Qt().zd()], n),
        this.lM(n, aa));
    }
    lM(e, t) {
      let n = this.hm.Qt().Jn();
      for (let r of n) Ki(t, (t) => Wi(t, e, !1, void 0), r, void 0);
      for (let r of n) Ki(t, (t) => Gi(t, e, !1, void 0), r, void 0);
    }
    Wm({ context: e, bitmapSize: t }) {
      Kt(e, 0, 0, t.width, t.height, this.hm.Qt().vf());
    }
    Hm({ context: e, bitmapSize: t, verticalPixelRatio: n }) {
      if (this.hm.N().timeScale.borderVisible) {
        e.fillStyle = this._M();
        let r = Math.max(1, Math.floor(this.hM().S * n));
        e.fillRect(0, 0, t.width, r);
      }
    }
    $m(e) {
      let t = this.hm.Qt().At(),
        n = t.zl();
      if (!n || n.length === 0) return;
      let r = this.Tu.maxTickMarkWeight(n),
        i = this.hM(),
        a = t.N();
      (a.borderVisible &&
        a.ticksVisible &&
        e.useBitmapCoordinateSpace(
          ({ context: e, horizontalPixelRatio: t, verticalPixelRatio: r }) => {
            ((e.strokeStyle = this._M()), (e.fillStyle = this._M()));
            let a = Math.max(1, Math.floor(t)),
              o = Math.floor(0.5 * t);
            e.beginPath();
            let s = Math.round(i.C * r);
            for (let r = n.length; r--;) {
              let i = Math.round(n[r].coord * t);
              e.rect(i - o, 0, a, s);
            }
            e.fill();
          },
        ),
        e.useMediaCoordinateSpace(({ context: e }) => {
          let t = i.S + i.C + i.A + i.P / 2;
          ((e.textAlign = `center`),
            (e.textBaseline = `middle`),
            (e.fillStyle = this.H()),
            (e.font = this.Em()));
          for (let i of n)
            if (i.weight < r) {
              let n = i.needAlignCoordinate
                ? this.uM(e, i.coord, i.label)
                : i.coord;
              e.fillText(i.label, n, t);
            }
          this.hm.N().timeScale.allowBoldLabels && (e.font = this.cM());
          for (let i of n)
            if (i.weight >= r) {
              let n = i.needAlignCoordinate
                ? this.uM(e, i.coord, i.label)
                : i.coord;
              e.fillText(i.label, n, t);
            }
        }));
    }
    uM(e, t, n) {
      let r = this.vm.Vi(e, n),
        i = r / 2,
        a = Math.floor(t - i) + 0.5;
      return (
        a < 0
          ? (t += Math.abs(0 - a))
          : a + r > this.fm.width && (t -= Math.abs(this.fm.width - (a + r))),
        t
      );
    }
    oM(e, t) {
      let n = this.hM();
      for (let r of e) for (let e of r.dn()) e.Tt().st(t, n);
    }
    _M() {
      return this.hm.N().timeScale.borderColor;
    }
    H() {
      return this.yn.textColor;
    }
    F() {
      return this.yn.fontSize;
    }
    Em() {
      return Mt(this.F(), this.yn.fontFamily);
    }
    cM() {
      return Mt(this.F(), this.yn.fontFamily, `bold`);
    }
    hM() {
      this.M === null &&
        (this.M = {
          S: 1,
          L: NaN,
          A: NaN,
          V: NaN,
          tn: NaN,
          C: 5,
          P: NaN,
          k: ``,
          Qi: new hn(),
          aM: 0,
        });
      let e = this.M,
        t = this.Em();
      if (e.k !== t) {
        let n = this.F();
        ((e.P = n),
          (e.k = t),
          (e.A = (3 * n) / 12),
          (e.V = (3 * n) / 12),
          (e.tn = (9 * n) / 12),
          (e.L = 0),
          (e.aM = (4 * n) / 12),
          e.Qi.zs());
      }
      return this.M;
    }
    Ym(e) {
      this.Mv.style.cursor = e === 1 ? `ew-resize` : `default`;
    }
    tM() {
      let e = this.hm.Qt(),
        t = e.N();
      (t.leftPriceScale.visible ||
        this.Yw === null ||
        (this.Xw.removeChild(this.Yw.Sv()), this.Yw.m(), (this.Yw = null)),
        t.rightPriceScale.visible ||
          this.Kw === null ||
          (this.Jw.removeChild(this.Kw.Sv()), this.Kw.m(), (this.Kw = null)));
      let n = { hf: this.hm.Qt().hf() },
        r = () => t.leftPriceScale.borderVisible && e.At().N().borderVisible,
        i = () => e.vf();
      (t.leftPriceScale.visible &&
        this.Yw === null &&
        ((this.Yw = new na(`left`, t, n, r, i)),
        this.Xw.appendChild(this.Yw.Sv())),
        t.rightPriceScale.visible &&
          this.Kw === null &&
          ((this.Kw = new na(`right`, t, n, r, i)),
          this.Jw.appendChild(this.Kw.Sv())));
    }
  },
  ca =
    !(
      !navigator.userAgentData || !Array.isArray(navigator.userAgentData.brands)
    ) &&
    navigator.userAgentData.brands.some((e) => e.brand.includes(`Chromium`)) &&
    (navigator?.userAgentData?.platform
      ? navigator.userAgentData.platform === `Windows`
      : navigator.userAgent.toLowerCase().indexOf(`win`) >= 0),
  la = class {
    constructor(e, t, n) {
      var r;
      ((this.dM = []),
        (this.fM = []),
        (this.pM = 0),
        (this._o = 0),
        (this.T_ = 0),
        (this.vM = 0),
        (this.mM = 0),
        (this.wM = null),
        (this.MM = !1),
        (this.tw = new $()),
        (this.iw = new $()),
        (this.Cd = new $()),
        (this.gM = null),
        (this.bM = null),
        (this.rm = e),
        (this.yn = t),
        (this.Tu = n),
        (this.im = document.createElement(`div`)),
        this.im.classList.add(`tv-lightweight-charts`),
        (this.im.style.overflow = `hidden`),
        (this.im.style.direction = `ltr`),
        (this.im.style.width = `100%`),
        (this.im.style.height = `100%`),
        ((r = this.im).style.userSelect = `none`),
        (r.style.webkitUserSelect = `none`),
        (r.style.msUserSelect = `none`),
        (r.style.MozUserSelect = `none`),
        (r.style.webkitTapHighlightColor = `transparent`),
        (this.SM = document.createElement(`table`)),
        this.SM.setAttribute(`cellspacing`, `0`),
        this.im.appendChild(this.SM),
        (this.xM = this.CM.bind(this)),
        ua(this.yn) && this.yM(!0),
        (this.sn = new ii(this.Pd.bind(this), this.yn, n)),
        this.Qt().Nd().i(this.PM.bind(this), this),
        (this.kM = new sa(this, this.Tu)),
        this.SM.appendChild(this.kM.Sv()));
      let i = t.autoSize && this.TM(),
        a = this.yn.width,
        o = this.yn.height;
      if (i || a === 0 || o === 0) {
        let t = e.getBoundingClientRect();
        ((a ||= t.width), (o ||= t.height));
      }
      (this.RM(a, o),
        this.DM(),
        e.appendChild(this.im),
        this.VM(),
        this.sn.At().ed().i(this.sn.Ia.bind(this.sn), this),
        this.sn.F_().i(this.sn.Ia.bind(this.sn), this));
    }
    Qt() {
      return this.sn;
    }
    N() {
      return this.yn;
    }
    vv() {
      return this.dM;
    }
    IM() {
      return this.kM;
    }
    m() {
      (this.yM(!1),
        this.pM !== 0 && window.cancelAnimationFrame(this.pM),
        this.sn.Nd().u(this),
        this.sn.At().ed().u(this),
        this.sn.F_().u(this),
        this.sn.m());
      for (let e of this.dM)
        (this.SM.removeChild(e.Sv()), e.Tw().u(this), e.Rw().u(this), e.m());
      this.dM = [];
      for (let e of this.fM) this.BM(e);
      ((this.fM = []),
        Q(this.kM).m(),
        this.im.parentElement !== null &&
          this.im.parentElement.removeChild(this.im),
        this.Cd.m(),
        this.tw.m(),
        this.iw.m(),
        this.AM());
    }
    RM(e, t, n = !1) {
      if (this._o === t && this.T_ === e) return;
      let r = (function (e) {
        let t = Math.floor(e.width),
          n = Math.floor(e.height);
        return Y({ width: t - (t % 2), height: n - (n % 2) });
      })(Y({ width: e, height: t }));
      ((this._o = r.height), (this.T_ = r.width));
      let i = this._o + `px`,
        a = this.T_ + `px`;
      if (
        (this.EM() ||
          ((Q(this.im).style.height = i), (Q(this.im).style.width = a)),
        (this.SM.style.height = i),
        (this.SM.style.width = a),
        n)
      ) {
        (this.pM !== 0 && (window.cancelAnimationFrame(this.pM), (this.pM = 0)),
          (this.MM = !1));
        let e = sn.ys();
        (this.wM !== null && (e.Ss(this.wM), (this.wM = null)),
          this.LM(e, performance.now()));
      } else this.sn.Ia();
    }
    Nm(e) {
      e === void 0 && (e = sn.ys());
      for (let t = 0; t < this.dM.length; t++) this.dM[t].Nm(e._s(t).rs);
      this.yn.timeScale.visible && this.kM.Nm(e.ls());
    }
    mr(e) {
      let t = ua(this.yn);
      this.sn.mr(e);
      let n = ua(this.yn);
      (n !== t && this.yM(n),
        e.layout?.panes && this.OM(),
        this.VM(),
        this.zM(e));
    }
    Tw() {
      return this.tw;
    }
    Rw() {
      return this.iw;
    }
    Nd() {
      return this.Cd;
    }
    NM(e = !1) {
      this.wM !== null &&
        (this.LM(this.wM, performance.now()), (this.wM = null));
      let t = this.FM(null),
        n = document.createElement(`canvas`);
      ((n.width = t.width), (n.height = t.height));
      let r = Q(n.getContext(`2d`));
      return (this.FM(r, e), n);
    }
    WM(e) {
      return (e !== `left` || this.HM()) && (e !== `right` || this.UM())
        ? e === `left`
          ? this.vM
          : this.mM
        : 0;
    }
    EM() {
      return this.yn.autoSize && this.gM !== null;
    }
    kv() {
      return this.im;
    }
    $M(e) {
      ((this.bM = e),
        this.bM
          ? this.kv().style.setProperty(`cursor`, e)
          : this.kv().style.removeProperty(`cursor`));
    }
    jM() {
      return this.bM;
    }
    qM(e) {
      let t = Z(this.dM[e]);
      return t.Av().Vt()
        ? t.xv()
        : Y({ width: this.YM().xv().width, height: 0 });
    }
    OM() {
      this.fM.forEach((e) => {
        e.Pt();
      });
    }
    zM(e) {
      (e.autoSize !== void 0 ||
        !this.gM ||
        (e.width === void 0 && e.height === void 0)) &&
        (e.autoSize && !this.gM && this.TM(),
        !1 === e.autoSize && this.gM !== null && this.AM(),
        e.autoSize ||
          (e.width === void 0 && e.height === void 0) ||
          this.RM(e.width || this.T_, e.height || this._o));
    }
    FM(e, t) {
      let n = 0,
        r = 0,
        i = this.YM(),
        a = (n, r) => {
          let i = 0;
          for (let a = 0; a < this.dM.length; a++) {
            let o = this.dM[a];
            if (o.Av().Vt()) {
              let a = Q(n === `left` ? o.Lw() : o.Ow()),
                s = a.Cv();
              (e !== null && a.yv(e, r, i, t), (i += s.height));
            }
            if (a < this.dM.length - 1 && this.fM[a].Vt()) {
              let t = this.fM[a],
                n = t.Cv();
              (e !== null && t.yv(e, r, i), (i += n.height));
            }
          }
        };
      this.HM() && (a(`left`, 0), (n += Q(i.Lw()).Cv().width));
      for (let i = 0; i < this.dM.length; i++) {
        let a = this.dM[i];
        if (a.Av().Vt()) {
          let i = a.Cv();
          (e !== null && a.yv(e, n, r, t), (r += i.height));
        }
        if (i < this.dM.length - 1 && this.fM[i].Vt()) {
          let t = this.fM[i],
            a = t.Cv();
          (e !== null && t.yv(e, n, r), (r += a.height));
        }
      }
      ((n += i.Cv().width),
        this.UM() && (a(`right`, n), (n += Q(i.Ow()).Cv().width)));
      let o = (t, n, r) => {
        Q(t === `left` ? this.kM.iM() : this.kM.nM()).yv(Q(e), n, r);
      };
      if (this.yn.timeScale.visible) {
        let n = this.kM.Cv();
        if (e !== null) {
          let a = 0;
          (this.HM() && (o(`left`, a, r), (a = Q(i.Lw()).Cv().width)),
            this.kM.yv(e, a, r, t),
            (a += n.width),
            this.UM() && o(`right`, a, r));
        }
        r += n.height;
      }
      return Y({ width: n, height: r });
    }
    KM() {
      let e = 0,
        t = 0;
      for (let n of this.dM)
        n.Av().Vt() &&
          (this.HM() &&
            (e = Math.max(
              e,
              Q(n.Lw()).Am(),
              this.yn.leftPriceScale.minimumWidth,
            )),
          this.UM() &&
            (t = Math.max(
              t,
              Q(n.Ow()).Am(),
              this.yn.rightPriceScale.minimumWidth,
            )));
      ((e = ki(e)), (t = ki(t)));
      let n = this.T_,
        r = this._o,
        i = Math.max(n - e - t, 0),
        a = this.sn.Zn(),
        o = a.map((e) => e.Vt()).lastIndexOf(!0),
        s = 0,
        c = !1;
      this.fM.forEach((e, t) => {
        ((c ||= a[t].Vt()), e.K_(c && a[t + 1].Vt()), (s += +!!e.Vt()));
      });
      let l = 1 * s,
        u = this.yn.timeScale.visible,
        d = u ? Math.max(this.kM.rM(), this.yn.timeScale.minimumHeight) : 0;
      var f;
      d = (f = d) + (f % 2);
      let p = l + d,
        m = r < p ? 0 : r - p,
        h = m / a.reduce((e, t) => e + (t.Vt() ? t.W_() : 0), 0),
        g = 0,
        _ = window.devicePixelRatio || 1;
      for (let n = 0; n < this.dM.length; ++n) {
        let r = this.dM[n];
        if (
          (r.fw(this.sn.Zn()[n]),
          r.pw(n === o),
          (r.Sv().style.display = a[n].Vt() ? `` : `none`),
          !a[n].Vt())
        )
          continue;
        let s = 0,
          c = 0;
        ((c = n === o ? m - g : Math.round(r.W_() * h * _) / _),
          (s = Math.max(c, 2)),
          (g += s),
          r.Om(Y({ width: i, height: s })),
          this.HM() && r.Vw(e, `left`),
          this.UM() && r.Vw(t, `right`),
          r.Av() && this.sn.Fd(r.Av(), s));
      }
      (this.kM.eM(Y({ width: u ? i : 0, height: d }), u ? e : 0, u ? t : 0),
        this.sn.U_(i),
        this.vM !== e && (this.vM = e),
        this.mM !== t && (this.mM = t));
    }
    yM(e) {
      e
        ? this.im.addEventListener(`wheel`, this.xM, { passive: !1 })
        : this.im.removeEventListener(`wheel`, this.xM);
    }
    ZM(e) {
      switch (e.deltaMode) {
        case e.DOM_DELTA_PAGE:
          return 120;
        case e.DOM_DELTA_LINE:
          return 32;
      }
      return ca ? 1 / window.devicePixelRatio : 1;
    }
    CM(e) {
      if (!(
        (e.deltaX !== 0 && this.yn.handleScroll.mouseWheel) ||
        (e.deltaY !== 0 && this.yn.handleScale.mouseWheel)
      ))
        return;
      let t = this.ZM(e),
        n = (t * e.deltaX) / 100,
        r = (-t * e.deltaY) / 100;
      if (
        (e.cancelable && e.preventDefault(),
        r !== 0 && this.yn.handleScale.mouseWheel)
      ) {
        let t = Math.sign(r) * Math.min(1, Math.abs(r)),
          n = e.clientX - this.im.getBoundingClientRect().left;
        this.Qt().Kd(n, t);
      }
      n !== 0 && this.yn.handleScroll.mouseWheel && this.Qt().Zd(-80 * n);
    }
    LM(e, t) {
      let n = e.ls();
      (n === 3 && this.GM(),
        (n !== 3 && n !== 2) ||
          (this.XM(e),
          this.JM(e, t),
          this.kM.Pt(),
          this.dM.forEach((e) => {
            e.ww();
          }),
          this.wM?.ls() === 3 &&
            (this.wM.Ss(e),
            this.GM(),
            this.XM(this.wM),
            this.JM(this.wM, t),
            (e = this.wM),
            (this.wM = null))),
        this.Nm(e));
    }
    JM(e, t) {
      for (let n of e.bs()) this.xs(n, t);
    }
    XM(e) {
      let t = this.sn.Zn();
      for (let n = 0; n < t.length; n++) e._s(n).hs && t[n]._u();
    }
    xs(e, t) {
      let n = this.sn.At();
      switch (e.ds) {
        case 0:
          n.hd();
          break;
        case 1:
          n.ad(e.Wt);
          break;
        case 2:
          n.Ms(e.Wt);
          break;
        case 3:
          n.gs(e.Wt);
          break;
        case 4:
          n.qc();
          break;
        case 5:
          n.gs(e.Wt.td(t));
      }
    }
    Pd(e) {
      (this.wM === null ? (this.wM = e) : this.wM.Ss(e),
        this.MM ||
          ((this.MM = !0),
          (this.pM = window.requestAnimationFrame((e) => {
            if (((this.MM = !1), (this.pM = 0), this.wM !== null)) {
              let t = this.wM;
              ((this.wM = null), this.LM(t, e));
              for (let n of t.bs())
                if (n.ds === 5 && !n.Wt.Qc(e)) {
                  this.Qt().ps(n.Wt);
                  break;
                }
            }
          }))));
    }
    GM() {
      this.DM();
    }
    BM(e) {
      (this.SM.removeChild(e.Sv()), e.m());
    }
    DM() {
      let e = this.sn.Zn(),
        t = e.length,
        n = this.dM.length;
      for (let e = t; e < n; e++) {
        let e = Z(this.dM.pop());
        (this.SM.removeChild(e.Sv()), e.Tw().u(this), e.Rw().u(this), e.m());
        let t = this.fM.pop();
        t !== void 0 && this.BM(t);
      }
      for (let r = n; r < t; r++) {
        let t = new ta(this, e[r]);
        if (
          (t.Tw().i(this.QM.bind(this, t), this),
          t.Rw().i(this.tg.bind(this, t), this),
          this.dM.push(t),
          r > 0)
        ) {
          let e = new Li(this, r - 1, r);
          (this.fM.push(e), this.SM.insertBefore(e.Sv(), this.kM.Sv()));
        }
        this.SM.insertBefore(t.Sv(), this.kM.Sv());
      }
      for (let n = 0; n < t; n++) {
        let t = e[n],
          r = this.dM[n];
        r.Av() === t ? r.dw() : r.fw(t);
      }
      (this.VM(), this.KM());
    }
    ig(e, t, n, r) {
      let i = new Map();
      e !== null &&
        this.sn.Jn().forEach((t) => {
          let n = t.Un().Hn(e);
          n !== null && i.set(t, n);
        });
      let a;
      if (e !== null) {
        let t = this.sn.At().en(e)?.originalTime;
        t !== void 0 && (a = t);
      }
      let o = this.Qt().fu(),
        s = this.ng(r),
        c = (function (e, t) {
          let n = e !== null && e.du instanceof lr ? e.du : void 0,
            r = e?.xu?.ie,
            i = t !== void 0 && t !== -1 ? t : void 0;
          return e === null || e.re === void 0
            ? { sg: n, eg: r }
            : {
                sg: n,
                eg: r,
                rg: {
                  ds: e.re,
                  hg:
                    ((a = e.du),
                    (o = e.re),
                    a instanceof Lr
                      ? `pane-primitive`
                      : o === `marker` || o === `primitive`
                        ? `series-primitive`
                        : `series`),
                  ag: Oi(e.re, r),
                  Z_: n,
                  lg: r,
                  og: i,
                },
              };
          var a, o;
        })(o, s);
      return {
        th: a,
        $n: e ?? void 0,
        _g: t ?? void 0,
        og: s === -1 ? void 0 : s,
        sg: c.sg,
        ug: i,
        eg: c.eg,
        rg: c.rg,
        cg: n ?? void 0,
      };
    }
    ng(e) {
      let t = -1;
      if (e) t = this.dM.indexOf(e);
      else {
        let e = this.Qt().zd().Kn();
        e !== null && (t = this.Qt().Zn().indexOf(e));
      }
      return t;
    }
    QM(e, t, n, r) {
      this.tw.p(() => this.ig(t, n, r, e));
    }
    tg(e, t, n, r) {
      this.iw.p(() => this.ig(t, n, r, e));
    }
    PM(e, t, n) {
      (this.$M(this.Qt().fu()?.Su ?? null), this.Cd.p(() => this.ig(e, t, n)));
    }
    VM() {
      let e = this.yn.timeScale.visible ? `` : `none`;
      this.kM.Sv().style.display = e;
    }
    YM() {
      return this.dM.find((e) => e.Av().Vt()) ?? this.dM[0];
    }
    HM() {
      return this.dM[0].Av().Q_().N().visible;
    }
    UM() {
      return this.dM[0].Av().tu().N().visible;
    }
    TM() {
      return (
        `ResizeObserver` in window &&
        ((this.gM = new ResizeObserver((e) => {
          let t = e[e.length - 1];
          if (!t) return;
          let n = t.contentRect.width,
            r = t.contentRect.height;
          this.RM(n, r, !0);
        })),
        this.gM.observe(this.rm, { box: `border-box` }),
        !0)
      );
    }
    AM() {
      (this.gM !== null && this.gM.disconnect(), (this.gM = null));
    }
  };
function ua(e) {
  return !!(e.handleScroll.mouseWheel || e.handleScale.mouseWheel);
}
function da(e) {
  return e.open === void 0 && e.value === void 0;
}
function fa(e) {
  return (
    (function (e) {
      return e.open !== void 0;
    })(e) ||
    (function (e) {
      return e.value !== void 0;
    })(e)
  );
}
function pa(e, t, n, r) {
  let i = n.value,
    a = { $n: t, wt: e, Wt: [i, i, i, i], th: r };
  return (n.color !== void 0 && (a.R = n.color), a);
}
function ma(e, t, n, r) {
  let i = n.value,
    a = { $n: t, wt: e, Wt: [i, i, i, i], th: r };
  return (
    n.lineColor !== void 0 && (a.vt = n.lineColor),
    n.topColor !== void 0 && (a.oh = n.topColor),
    n.bottomColor !== void 0 && (a._h = n.bottomColor),
    a
  );
}
function ha(e, t, n, r) {
  let i = n.value,
    a = { $n: t, wt: e, Wt: [i, i, i, i], th: r };
  return (
    n.topLineColor !== void 0 && (a.uh = n.topLineColor),
    n.bottomLineColor !== void 0 && (a.dh = n.bottomLineColor),
    n.topFillColor1 !== void 0 && (a.fh = n.topFillColor1),
    n.topFillColor2 !== void 0 && (a.ph = n.topFillColor2),
    n.bottomFillColor1 !== void 0 && (a.mh = n.bottomFillColor1),
    n.bottomFillColor2 !== void 0 && (a.wh = n.bottomFillColor2),
    a
  );
}
function ga(e, t, n, r) {
  let i = { $n: t, wt: e, Wt: [n.open, n.high, n.low, n.close], th: r };
  return (n.color !== void 0 && (i.R = n.color), i);
}
function _a(e, t, n, r) {
  let i = { $n: t, wt: e, Wt: [n.open, n.high, n.low, n.close], th: r };
  return (
    n.color !== void 0 && (i.R = n.color),
    n.borderColor !== void 0 && (i.Ht = n.borderColor),
    n.wickColor !== void 0 && (i.ah = n.wickColor),
    i
  );
}
function va(e, t, n, r, i) {
  let a = Z(i)(n),
    o = Math.max(...a),
    s = Math.min(...a),
    c = a[a.length - 1],
    l = [c, o, s, c],
    { time: u, color: d, ...f } = n;
  return { $n: t, wt: e, Wt: l, th: r, ce: f, R: d };
}
function ya(e) {
  return e.Wt !== void 0;
}
function ba(e, t) {
  return (t.customValues !== void 0 && (e.dg = t.customValues), e);
}
function xa(e) {
  return (t, n, r, i, a, o) =>
    (function (e, t) {
      return t ? t(e) : da(e);
    })(r, o)
      ? ba({ wt: t, $n: n, th: i }, r)
      : ba(e(t, n, r, i, a), r);
}
function Sa(e) {
  return {
    Candlestick: xa(_a),
    Bar: xa(ga),
    Area: xa(ma),
    Baseline: xa(ha),
    Histogram: xa(pa),
    Line: xa(pa),
    Custom: xa(va),
  }[e];
}
function Ca(e) {
  return { $n: 0, fg: new Map(), Ua: e };
}
function wa(e, t) {
  if (e !== void 0 && e.length !== 0)
    return { pg: t.key(e[0].wt), vg: t.key(e[e.length - 1].wt) };
}
function Ta(e) {
  let t;
  return (
    e.forEach((e) => {
      t === void 0 && (t = e.th);
    }),
    Z(t)
  );
}
var Ea = class {
  constructor(e) {
    ((this.mg = new Map()),
      (this.wg = new Map()),
      (this.Mg = new Map()),
      (this.gg = []),
      (this.Tu = e));
  }
  m() {
    (this.mg.clear(), this.wg.clear(), this.Mg.clear(), (this.gg = []));
  }
  bg(e, t) {
    let n = this.mg.size !== 0,
      r = !1,
      i = this.wg.get(e);
    if (i !== void 0)
      if (this.wg.size === 1) ((n = !1), (r = !0), this.mg.clear());
      else for (let t of this.gg) t.pointData.fg.delete(e) && (r = !0);
    let a = [];
    if (t.length !== 0) {
      let n = t.map((e) => e.time),
        i = this.Tu.createConverterToInternalObj(t),
        o = Sa(e.Sh()),
        s = e.fl(),
        c = e.pl();
      a = t.map((t, a) => {
        let l = i(t.time),
          u = this.Tu.key(l),
          d = this.mg.get(u);
        d === void 0 && ((d = Ca(l)), this.mg.set(u, d), (r = !0));
        let f = o(l, d.$n, t, n[a], s, c);
        return (d.fg.set(e, f), f);
      });
    }
    (n && this.Sg(), this.xg(e, a));
    let o = -1;
    if (r) {
      let e = [];
      (this.mg.forEach((t) => {
        e.push({
          timeWeight: 0,
          time: t.Ua,
          pointData: t,
          originalTime: Ta(t.fg),
        });
      }),
        e.sort((e, t) => this.Tu.key(e.time) - this.Tu.key(t.time)),
        (o = this.Cg(e)));
    }
    return this.yg(
      e,
      o,
      (function (e, t, n) {
        let r = wa(e, n),
          i = wa(t, n);
        if (r !== void 0 && i !== void 0)
          return { Pg: !1, Oa: r.vg >= i.vg && r.pg >= i.pg };
      })(this.wg.get(e), i, this.Tu),
    );
  }
  _f(e) {
    return this.bg(e, []);
  }
  kg(e, t, n) {
    if (n && e.ja())
      throw Error(
        `Historical updates are not supported when conflation is enabled. Conflation requires data to be processed in order.`,
      );
    let r = t;
    ((function (e) {
      e.th === void 0 && (e.th = e.time);
    })(r),
      this.Tu.preprocessData(t));
    let i = this.Tu.createConverterToInternalObj([t])(t.time),
      a = this.Mg.get(e);
    if (!n && a !== void 0 && this.Tu.key(i) < this.Tu.key(a))
      throw Error(`Cannot update oldest data, last time=${a}, new time=${i}`);
    let o = this.mg.get(this.Tu.key(i));
    if (n && o === void 0)
      throw Error(
        `Cannot update non-existing data point when historicalUpdate is true`,
      );
    let s = o === void 0;
    o === void 0 && ((o = Ca(i)), this.mg.set(this.Tu.key(i), o));
    let c = Sa(e.Sh()),
      l = e.fl(),
      u = e.pl(),
      d = c(i, o.$n, t, r.th, l, u),
      f = !n && !s && a !== void 0 && this.Tu.key(i) === this.Tu.key(a);
    (o.fg.set(e, d),
      n
        ? this.Tg(e, d, o.$n)
        : (f && e.ja() && ya(d) && e.Dr(d), this.Rg(e, d)));
    let p = { Oa: ya(d), Pg: n };
    if (!s) return this.yg(e, -1, p);
    let m = { timeWeight: 0, time: o.Ua, pointData: o, originalTime: Ta(o.fg) },
      h = Bn(this.gg, this.Tu.key(m.time), (e, t) => this.Tu.key(e.time) < t);
    this.gg.splice(h, 0, m);
    for (let e = h; e < this.gg.length; ++e) Da(this.gg[e].pointData, e);
    return (this.Tu.fillWeightsForPoints(this.gg, h), this.yg(e, h, p));
  }
  Dg(e, t) {
    let n = this.wg.get(e);
    if (n === void 0 || t <= 0) return [[], this.Vg()];
    t = Math.min(t, n.length);
    let r = n.splice(-t).reverse();
    n.length === 0 ? this.Mg.delete(e) : this.Mg.set(e, n[n.length - 1].wt);
    for (let t of r) {
      let n = this.mg.get(this.Tu.key(t.wt));
      if (n && (n.fg.delete(e), n.fg.size === 0)) {
        (this.mg.delete(this.Tu.key(n.Ua)), this.gg.splice(n.$n, 1));
        for (let e = n.$n; e < this.gg.length; ++e) Da(this.gg[e].pointData, e);
      }
    }
    return [r, this.yg(e, this.gg.length - 1, { Pg: !1, Oa: !1 })];
  }
  Rg(e, t) {
    let n = this.wg.get(e);
    n === void 0 && ((n = []), this.wg.set(e, n));
    let r = n.length === 0 ? null : n[n.length - 1];
    (r === null || this.Tu.key(t.wt) > this.Tu.key(r.wt)
      ? ya(t) && n.push(t)
      : ya(t)
        ? (n[n.length - 1] = t)
        : n.splice(-1, 1),
      this.Mg.set(e, t.wt));
  }
  Tg(e, t, n) {
    let r = this.wg.get(e);
    r === void 0 && ((r = []), this.wg.set(e, r));
    let i = Bn(r, n, (e, t) => e.$n < t),
      a = i < r.length && r[i].$n === n,
      o = this.Mg.get(e);
    ((o === void 0 || this.Tu.key(t.wt) > this.Tu.key(o)) &&
      this.Mg.set(e, t.wt),
      ya(t) ? (a ? (r[i] = t) : r.splice(i, 0, t)) : a && r.splice(i, 1));
  }
  xg(e, t) {
    t.length === 0
      ? (this.wg.delete(e), this.Mg.delete(e))
      : (this.wg.set(e, t.filter(ya)), this.Mg.set(e, t[t.length - 1].wt));
  }
  Sg() {
    for (let e of this.gg)
      e.pointData.fg.size === 0 && this.mg.delete(this.Tu.key(e.time));
  }
  Cg(e) {
    let t = -1;
    for (let n = 0; n < this.gg.length && n < e.length; ++n) {
      let r = this.gg[n],
        i = e[n];
      if (this.Tu.key(r.time) !== this.Tu.key(i.time)) {
        t = n;
        break;
      }
      ((i.timeWeight = r.timeWeight), Da(i.pointData, n));
    }
    if (
      (t === -1 &&
        this.gg.length !== e.length &&
        (t = Math.min(this.gg.length, e.length)),
      t === -1)
    )
      return ((this.gg = e), -1);
    for (let n = t; n < e.length; ++n) Da(e[n].pointData, n);
    return (this.Tu.fillWeightsForPoints(e, t), (this.gg = e), t);
  }
  Ig() {
    if (this.wg.size === 0) return null;
    let e = 0;
    return (
      this.wg.forEach((t) => {
        t.length !== 0 && (e = Math.max(e, t[t.length - 1].$n));
      }),
      e
    );
  }
  yg(e, t, n) {
    let r = this.Vg();
    if (t !== -1)
      (this.wg.forEach((t, i) => {
        r.Z_.set(i, { ce: t, Bg: i === e ? n : void 0 });
      }),
        this.wg.has(e) || r.Z_.set(e, { ce: [], Bg: n }),
        (r.At.Ag = this.gg),
        (r.At.Eg = t));
    else {
      let t = this.wg.get(e);
      r.Z_.set(e, { ce: t || [], Bg: n });
    }
    return r;
  }
  Vg() {
    return { Z_: new Map(), At: { Bc: this.Ig() } };
  }
};
function Da(e, t) {
  ((e.$n = t),
    e.fg.forEach((e) => {
      e.$n = t;
    }));
}
function Oa(e, t) {
  return e._t < t;
}
function ka(e, t) {
  return t < e._t;
}
function Aa(e, t, n, r) {
  return Bn(e, t, Oa, n, r);
}
function ja(e, t, n, r) {
  return Vn(e, t, ka, n, r);
}
function Ma(e, t, n) {
  return { se: e, ee: t, re: n };
}
function Na(e, t, n, r) {
  return e >= t - r && e <= n + r;
}
function Pa(e, t, n, r, i, a) {
  let o = i - n,
    s = a - r;
  if (o === 0 && s === 0) return Math.hypot(e - n, t - r);
  let c = ((e - n) * o + (t - r) * s) / (o * o + s * s),
    l = Math.max(0, Math.min(1, c)),
    u = n + o * l,
    d = r + s * l;
  return Math.hypot(e - u, t - d);
}
var Fa = [0, 0];
function Ia(e, t, n) {
  return t === void 0 || t.wt !== e.wt - 1 ? e._t - n / 2 : (t._t + e._t) / 2;
}
function La(e, t, n) {
  return t === void 0 || t.wt !== e.wt + 1 ? e._t + n / 2 : (e._t + t._t) / 2;
}
function Ra(e, t, n, r, i, a, o) {
  if (t === null || t.from >= t.to || e.length === 0) return null;
  let s = i / 2 + a,
    c = Aa(e, n - s, t.from, t.to),
    l = ja(e, n + s, c, t.to);
  if (c >= l) return null;
  let u = 1 / 0;
  for (let s = c; s < l; s++) {
    let c = e[s],
      l = s > t.from ? e[s - 1] : void 0,
      d = s < t.to - 1 ? e[s + 1] : void 0,
      f = Ia(c, l, i) - a,
      p = La(c, d, i) + a;
    if (n < f || n > p) continue;
    o(c, Fa);
    let m = Fa[0],
      h = Fa[1],
      g = Math.min(m, h),
      _ = Math.max(m, h),
      v = g - a,
      y = _ + a;
    if (r >= g && r <= _) u = Math.min(u, 0);
    else if (r >= v && r <= y) {
      let e = Math.min(Math.abs(r - g), Math.abs(_ - r));
      u = Math.min(u, e);
    }
  }
  return Number.isFinite(u) ? Ma(u, 0, `series-range`) : null;
}
function za(e, t) {
  return e.wt < t;
}
function Ba(e, t) {
  return t < e.wt;
}
function Va(e, t, n) {
  let r = t.$a(),
    i = t.bi(),
    a = Bn(e, r, za),
    o = Vn(e, i, Ba);
  if (!n) return { from: a, to: o };
  let s = a,
    c = o;
  return (
    a > 0 && a < e.length && e[a].wt >= r && (s = a - 1),
    o > 0 && o < e.length && e[o - 1].wt <= i && (c = o + 1),
    { from: s, to: c }
  );
}
var Ha = class {
    constructor(e, t, n) {
      ((this.Lg = !0),
        (this.Og = !0),
        (this.zg = !0),
        (this.Ng = []),
        (this.Fg = null),
        (this.Wg = -1),
        (this.le = e),
        (this.oe = t),
        (this.Hg = n));
    }
    Pt(e) {
      ((this.Lg = !0),
        e === `data` && (this.Og = !0),
        e === `options` && (this.zg = !0));
    }
    Tt() {
      return this.le.Vt()
        ? (this.Ug(), this.Fg === null ? null : this.$g)
        : null;
    }
    Qs(e, t) {
      return this.le.Vt()
        ? (this.Ug(), this.Fg === null ? null : this.jg(e, t))
        : null;
    }
    jg(e, t) {
      return null;
    }
    qg() {
      this.Ng = this.Ng.map((e) => ({ ...e, ...this.le.ka().xh(e.wt) }));
    }
    Yg() {
      this.Fg = null;
    }
    Ug() {
      let e = this.oe.At(),
        t = e.N().enableConflation ? e.ld() : 0;
      (t !== this.Wg && ((this.Og = !0), (this.Wg = t)),
        (this.Og &&= (this.Kg(), !1)),
        (this.zg &&= (this.qg(), !1)),
        (this.Lg &&= (this.Zg(), !1)));
    }
    Zg() {
      let e = this.le.Ft(),
        t = this.oe.At();
      if ((this.Yg(), t.Gi() || e.Gi())) return;
      let n = t.Ee();
      if (n === null || this.le.Un().Rh() === 0) return;
      let r = this.le.Lt();
      r !== null &&
        ((this.Fg = Va(this.Ng, n, this.Hg)), this.Gg(e, t, r.Wt), this.Xg());
    }
  },
  Ua = class {
    constructor(e, t) {
      ((this.Jg = e), (this.Ki = t));
    }
    st(e, t, n) {
      this.Jg.draw(e, this.Ki, t, n);
    }
  };
function Wa(e) {
  switch (e) {
    case `point`:
      return 2;
    case `range`:
      return 0;
    default:
      return 1;
  }
}
var Ga = class extends Ha {
  constructor(e, t, n) {
    (super(e, t, !1),
      (this.Kh = n),
      (this.Jg = this.Kh.renderer()),
      (this.$g = new Ua(this.Jg, (e) => this.Qg(e))));
  }
  get ya() {
    return this.Kh.conflationReducer;
  }
  Ya(e) {
    return this.Kh.priceValueBuilder(e);
  }
  vl(e) {
    return this.Kh.isWhitespace(e);
  }
  jg(e, t) {
    let n = this.Jg.hitTest?.(e, t, (e) => this.Qg(e));
    if (n != null)
      return {
        se: (r = n).distance,
        ee: Wa(r.type),
        re: `custom`,
        Su: r.cursorStyle,
        ie: r.objectId,
        ne: r.hitTestData,
      };
    var r;
    let i = Ra(
      this.Ng,
      this.Fg,
      e,
      t,
      this.oe.At().gl(),
      this.le.N().hitTestTolerance,
      (e, t) => {
        let n = e.tb,
          r = NaN,
          i = NaN;
        if (n !== void 0 && !this.Kh.isWhitespace(n))
          for (let e of this.Kh.priceValueBuilder(n)) {
            let t = this.Qg(e);
            t !== null &&
              ((r = Number.isNaN(r) ? t : Math.min(r, t)),
              (i = Number.isNaN(i) ? t : Math.max(i, t)));
          }
        ((t[0] = r), (t[1] = i));
      },
    );
    return i === null ? null : { ...i, re: `custom` };
  }
  Kg() {
    let e = this.le.ka();
    this.Ng = this.le
      .Ka()
      .Ah()
      .map((t) => ({ wt: t.$n, _t: NaN, ...e.xh(t.$n), tb: t.ce }));
  }
  Gg(e, t) {
    t.Ac(this.Ng, At(this.Fg));
  }
  Xg() {
    this.Kh.update(
      {
        bars: this.Ng.map(Ka),
        barSpacing: this.oe.At().gl(),
        visibleRange: this.Fg,
        conflationFactor: this.oe.At().ld(),
      },
      this.le.N(),
    );
  }
  Qg(e) {
    let t = this.le.Lt();
    return t === null ? null : this.le.Ft().Nt(e, t.Wt);
  }
};
function Ka(e) {
  return { x: e._t, time: e.wt, originalData: e.tb, barColor: e.eh };
}
var qa = { color: `#2196f3` },
  Ja = (e, t, n) => new Ga(e, t, xt(n));
function Ya(e) {
  let t = { value: e.Wt[3], time: e.th };
  return (e.dg !== void 0 && (t.customValues = e.dg), t);
}
function Xa(e) {
  let t = Ya(e);
  return (e.R !== void 0 && (t.color = e.R), t);
}
function Za(e) {
  let t = Ya(e);
  return (
    e.vt !== void 0 && (t.lineColor = e.vt),
    e.oh !== void 0 && (t.topColor = e.oh),
    e._h !== void 0 && (t.bottomColor = e._h),
    t
  );
}
function Qa(e) {
  let t = Ya(e);
  return (
    e.uh !== void 0 && (t.topLineColor = e.uh),
    e.dh !== void 0 && (t.bottomLineColor = e.dh),
    e.fh !== void 0 && (t.topFillColor1 = e.fh),
    e.ph !== void 0 && (t.topFillColor2 = e.ph),
    e.mh !== void 0 && (t.bottomFillColor1 = e.mh),
    e.wh !== void 0 && (t.bottomFillColor2 = e.wh),
    t
  );
}
function $a(e) {
  let t = {
    open: e.Wt[0],
    high: e.Wt[1],
    low: e.Wt[2],
    close: e.Wt[3],
    time: e.th,
  };
  return (e.dg !== void 0 && (t.customValues = e.dg), t);
}
function eo(e) {
  let t = $a(e);
  return (e.R !== void 0 && (t.color = e.R), t);
}
function to(e) {
  let t = $a(e),
    { R: n, Ht: r, ah: i } = e;
  return (
    n !== void 0 && (t.color = n),
    r !== void 0 && (t.borderColor = r),
    i !== void 0 && (t.wickColor = i),
    t
  );
}
function no(e) {
  return {
    Area: Za,
    Line: Xa,
    Baseline: Qa,
    Histogram: Xa,
    Bar: eo,
    Candlestick: to,
    Custom: ro,
  }[e];
}
function ro(e) {
  let t = e.th;
  return { ...e.ce, time: t };
}
var io = {
    vertLine: {
      color: `#9598A1`,
      width: 1,
      style: 3,
      visible: !0,
      labelVisible: !0,
      labelBackgroundColor: `#131722`,
    },
    horzLine: {
      color: `#9598A1`,
      width: 1,
      style: 3,
      visible: !0,
      labelVisible: !0,
      labelBackgroundColor: `#131722`,
    },
    mode: 1,
    doNotSnapToHiddenSeriesIndices: !1,
  },
  ao = {
    vertLines: { color: `#D6DCDE`, style: 0, visible: !0 },
    horzLines: { color: `#D6DCDE`, style: 0, visible: !0 },
  },
  oo = {
    background: { type: `solid`, color: `#FFFFFF` },
    textColor: `#191919`,
    fontSize: 12,
    fontFamily: jt,
    panes: {
      enableResize: !0,
      separatorColor: `#E0E3EB`,
      separatorHoverColor: `rgba(178, 181, 189, 0.2)`,
    },
    attributionLogo: !0,
    colorSpace: `srgb`,
    colorParsers: [],
  },
  so = {
    autoScale: !0,
    mode: 0,
    invertScale: !1,
    alignLabels: !0,
    borderVisible: !0,
    borderColor: `#2B2B43`,
    entireTextOnly: !1,
    visible: !1,
    ticksVisible: !1,
    scaleMargins: { bottom: 0.1, top: 0.2 },
    minimumWidth: 0,
    ensureEdgeTickMarksVisible: !1,
    tickMarkDensity: 2.5,
  },
  co = {
    rightOffset: 0,
    barSpacing: 6,
    minBarSpacing: 0.5,
    maxBarSpacing: 0,
    fixLeftEdge: !1,
    fixRightEdge: !1,
    lockVisibleTimeRangeOnResize: !1,
    rightBarStaysOnScroll: !1,
    borderVisible: !0,
    borderColor: `#2B2B43`,
    visible: !0,
    timeVisible: !1,
    secondsVisible: !0,
    shiftVisibleRangeOnNewBar: !0,
    allowShiftVisibleRangeOnWhitespaceReplacement: !1,
    ticksVisible: !1,
    uniformDistribution: !1,
    minimumHeight: 0,
    allowBoldLabels: !0,
    ignoreWhitespaceIndices: !1,
    enableConflation: !1,
    conflationThresholdFactor: 1,
    precomputeConflationOnInit: !1,
    precomputeConflationPriority: `background`,
  };
function lo() {
  return {
    addDefaultPane: !0,
    hoveredSeriesOnTop: !0,
    width: 0,
    height: 0,
    autoSize: !1,
    layout: oo,
    crosshair: io,
    grid: ao,
    overlayPriceScales: { ...so },
    leftPriceScale: { ...so, visible: !1 },
    rightPriceScale: { ...so, visible: !0 },
    defaultVisiblePriceScaleId: `right`,
    timeScale: co,
    localization: { locale: navigator.language, dateFormat: `dd MMM 'yy` },
    handleScroll: {
      mouseWheel: !0,
      pressedMouseMove: !0,
      horzTouchDrag: !0,
      vertTouchDrag: !0,
    },
    handleScale: {
      axisPressedMouseMove: { time: !0, price: !0 },
      axisDoubleClickReset: { time: !0, price: !0 },
      mouseWheel: !0,
      pinch: !0,
    },
    kineticScroll: { mouse: !1, touch: !0 },
    trackingMode: { exitMode: 1 },
  };
}
var uo = class {
    constructor(e, t, n) {
      ((this.fv = e), (this.ib = t), (this.nb = n ?? 0));
    }
    applyOptions(e) {
      this.fv.Qt().Ld(this.ib, e, this.nb);
    }
    options() {
      let e = this.fv.Qt(),
        t = e.Od(this.ib, this.nb);
      return t == null ? Pr(e.N().overlayPriceScales) : t.Ft.N();
    }
    width() {
      return on(this.ib) ? this.fv.WM(this.ib) : 0;
    }
    setVisibleRange(e) {
      (this.setAutoScale(!1), this.Ki().Go(new On(e.from, e.to)));
    }
    getVisibleRange() {
      let e,
        t,
        n = this.Ki().lr();
      if (n === null) return null;
      if (this.Ki().ao()) {
        let r = this.Ki().x_(),
          i = ai(r);
        ((n = Er(n, this.Ki().oo())),
          (e = Number((Math.round(n.Qe() / r) * r).toFixed(i))),
          (t = Number((Math.round(n.tr() / r) * r).toFixed(i))));
      } else ((e = n.Qe()), (t = n.tr()));
      return { from: e, to: t };
    }
    setAutoScale(e) {
      this.applyOptions({ autoScale: e });
    }
    Ki() {
      return Q(this.fv.Qt().Od(this.ib, this.nb)).Ft;
    }
  },
  fo = class {
    constructor(e, t, n, r) {
      ((this.fv = e), (this.yt = n), (this.sb = t), (this.eb = r));
    }
    getHeight() {
      return this.yt.Vt() ? this.yt.$t() : 0;
    }
    setHeight(e) {
      let t = this.fv.Qt(),
        n = t.wf(this.yt);
      t.Ud(n, e);
    }
    getStretchFactor() {
      return this.yt.W_();
    }
    setStretchFactor(e) {
      (this.yt.H_(e), this.fv.Qt().Ia());
    }
    paneIndex() {
      return this.fv.Qt().wf(this.yt);
    }
    moveTo(e) {
      let t = this.paneIndex();
      t !== e &&
        (X(e >= 0 && e < this.fv.vv().length, `Invalid pane index`),
        this.fv.Qt().jd(t, e));
    }
    getSeries() {
      return this.yt.Z_().map((e) => this.sb(e)) ?? [];
    }
    getHTMLElement() {
      let e = this.fv.vv();
      return e && e.length !== 0 && e[this.paneIndex()]
        ? e[this.paneIndex()].Sv()
        : null;
    }
    attachPrimitive(e) {
      (this.yt.cl(e),
        e.attached &&
          e.attached({
            chart: this.eb,
            requestUpdate: () => this.yt.Qt().Ia(),
          }));
    }
    detachPrimitive(e) {
      this.yt.dl(e);
    }
    priceScale(e) {
      if (this.yt.N_(e) === null)
        throw Error(`Cannot find price scale with id: ${e}`);
      return new uo(this.fv, e, this.paneIndex());
    }
    setPreserveEmptyPane(e) {
      this.yt.q_(e);
    }
    preserveEmptyPane() {
      return this.yt.Y_();
    }
    setVisible(e) {
      if (e === this.yt.Vt()) return;
      let t = this.fv.Qt();
      (!e && t.Hd(this.yt)) ||
        (e || t.zd().Kn() !== this.yt || (t.Ed(null), t.sf()),
        this.yt.K_(e),
        t.Ia());
    }
    visible() {
      return this.yt.Vt();
    }
    addCustomSeries(e, t = {}, n = 0) {
      return this.eb.addCustomSeries(e, t, n);
    }
    addSeries(e, t = {}) {
      return this.eb.addSeries(e, t, this.paneIndex());
    }
  },
  po = {
    color: `#FF0000`,
    price: 0,
    lineStyle: 2,
    lineWidth: 1,
    hitTestTolerance: 7,
    lineVisible: !0,
    axisLabelVisible: !0,
    title: ``,
    axisLabelColor: ``,
    axisLabelTextColor: ``,
  },
  mo = class {
    constructor(e) {
      this.ur = e;
    }
    applyOptions(e) {
      this.ur.mr(e);
    }
    options() {
      return this.ur.N();
    }
    rb() {
      return this.ur;
    }
  },
  ho = class {
    constructor(e, t, n, r, i, a) {
      ((this.hb = new $()),
        (this.le = e),
        (this.ab = t),
        (this.lb = n),
        (this.Tu = i),
        (this.eb = r),
        (this.ob = a));
    }
    m() {
      this.hb.m();
    }
    priceFormatter() {
      return this.le.hl();
    }
    priceToCoordinate(e) {
      let t = this.le.Lt();
      return t === null ? null : this.le.Ft().Nt(e, t.Wt);
    }
    coordinateToPrice(e) {
      let t = this.le.Lt();
      return t === null ? null : this.le.Ft().Tn(e, t.Wt);
    }
    barsInLogicalRange(e) {
      if (e === null) return null;
      let t = new Xr(new qr(e.from, e.to)).ju(),
        n = this.le.Un();
      if (n.Gi()) return null;
      let r = n.Hn(t.$a(), 1),
        i = n.Hn(t.bi(), -1),
        a = Q(n.Dh()),
        o = Q(n.Qn());
      if (r !== null && i !== null && r.$n > i.$n)
        return { barsBefore: e.from - a, barsAfter: o - e.to };
      let s = {
        barsBefore: r === null || r.$n === a ? e.from - a : r.$n - a,
        barsAfter: i === null || i.$n === o ? o - e.to : o - i.$n,
      };
      return (r !== null && i !== null && ((s.from = r.th), (s.to = i.th)), s);
    }
    setData(e) {
      (this.Tu, this.le.Sh(), this.ab._b(this.le, e), this.ub(`full`));
    }
    update(e, t = !1) {
      (this.le.Sh(), this.ab.cb(this.le, e, t), this.ub(`update`));
    }
    pop(e = 1) {
      let t = this.ab.fb(this.le, e);
      t.length !== 0 && this.ub(`update`);
      let n = no(this.seriesType());
      return t.map((e) => n(e));
    }
    dataByIndex(e, t) {
      let n = this.le.Un().Hn(e, t);
      return n === null ? null : no(this.seriesType())(n);
    }
    data() {
      let e = no(this.seriesType());
      return this.le
        .Un()
        .Ah()
        .map((t) => e(t));
    }
    subscribeDataChanged(e) {
      this.hb.i(e);
    }
    unsubscribeDataChanged(e) {
      this.hb._(e);
    }
    applyOptions(e) {
      this.le.mr(e);
    }
    options() {
      return Ot(this.le.N());
    }
    priceScale() {
      return this.lb.priceScale(this.le.Ft().wl(), this.getPane().paneIndex());
    }
    createPriceLine(e) {
      let t = Ct(Ot(po), e);
      return new mo(this.le.Na(t));
    }
    removePriceLine(e) {
      this.le.Fa(e.rb());
    }
    priceLines() {
      return this.le.Wa().map((e) => new mo(e));
    }
    seriesType() {
      return this.le.Sh();
    }
    lastValueData(e) {
      let t = this.le.Le(e);
      return t.Oe ? { noData: !0 } : { noData: !1, price: t.Mt, color: t.R };
    }
    attachPrimitive(e) {
      (this.le.cl(e),
        e.attached &&
          e.attached({
            chart: this.eb,
            series: this,
            requestUpdate: () => this.le.Qt().Ia(),
            horzScaleBehavior: this.Tu,
          }));
    }
    detachPrimitive(e) {
      (this.le.dl(e), e.detached && e.detached(), this.le.Qt().Ia());
    }
    getPane() {
      let e = this.le,
        t = Q(this.le.Qt().Ks(e));
      return this.ob(t);
    }
    moveToPane(e) {
      this.le.Qt().ff(this.le, e);
    }
    seriesOrder() {
      let e = this.le.Qt().Ks(this.le);
      return e === null ? -1 : e.Z_().indexOf(this.le);
    }
    setSeriesOrder(e) {
      let t = this.le.Qt().Ks(this.le);
      t !== null && t.wu(this.le, e);
    }
    ub(e) {
      this.hb.v() && this.hb.p(e);
    }
  },
  go = class {
    constructor(e, t, n) {
      ((this.pb = new $()),
        (this.nc = new $()),
        (this.Gw = new $()),
        (this.sn = e),
        (this.ha = e.At()),
        (this.kM = t),
        this.ha.nd().i(this.mb.bind(this)),
        this.ha.sd().i(this.wb.bind(this)),
        this.kM.sM().i(this.Mb.bind(this)),
        (this.Tu = n));
    }
    m() {
      (this.ha.nd().u(this),
        this.ha.sd().u(this),
        this.kM.sM().u(this),
        this.pb.m(),
        this.nc.m(),
        this.Gw.m());
    }
    scrollPosition() {
      return this.ha.Wc();
    }
    scrollToPosition(e, t) {
      t ? this.ha.Jc(e, 1e3) : this.sn.gs(e);
    }
    scrollToRealTime() {
      this.ha.Xc();
    }
    getVisibleRange() {
      let e = this.ha.Pc();
      return e === null
        ? null
        : { from: e.from.originalTime, to: e.to.originalTime };
    }
    setVisibleRange(e) {
      let t = {
          from: this.Tu.convertHorzItemToInternal(e.from),
          to: this.Tu.convertHorzItemToInternal(e.to),
        },
        n = this.ha.Dc(t);
      this.sn.cf(n);
    }
    getVisibleLogicalRange() {
      let e = this.ha.yc();
      return e === null ? null : { from: e.$a(), to: e.bi() };
    }
    setVisibleLogicalRange(e) {
      (X(e.from <= e.to, `The from index cannot be after the to index.`),
        this.sn.cf(e));
    }
    resetTimeScale() {
      this.sn.ws();
    }
    fitContent() {
      this.sn.hd();
    }
    logicalToCoordinate(e) {
      let t = this.sn.At();
      return t.Gi() ? null : t.jt(e);
    }
    coordinateToLogical(e) {
      return this.ha.Gi() ? null : this.ha.Ec(e);
    }
    timeToIndex(e, t) {
      let n = this.Tu.convertHorzItemToInternal(e);
      return this.ha.Sc(n, t);
    }
    timeToCoordinate(e) {
      let t = this.timeToIndex(e, !1);
      return t === null ? null : this.ha.jt(t);
    }
    coordinateToTime(e) {
      let t = this.sn.At(),
        n = t.Ec(e),
        r = t.en(n);
      return r === null ? null : r.originalTime;
    }
    width() {
      return this.kM.xv().width;
    }
    height() {
      return this.kM.xv().height;
    }
    subscribeVisibleTimeRangeChange(e) {
      this.pb.i(e);
    }
    unsubscribeVisibleTimeRangeChange(e) {
      this.pb._(e);
    }
    subscribeVisibleLogicalRangeChange(e) {
      this.nc.i(e);
    }
    unsubscribeVisibleLogicalRangeChange(e) {
      this.nc._(e);
    }
    subscribeSizeChange(e) {
      this.Gw.i(e);
    }
    unsubscribeSizeChange(e) {
      this.Gw._(e);
    }
    applyOptions(e) {
      this.ha.mr(e);
    }
    options() {
      return { ...Ot(this.ha.N()), barSpacing: this.ha.gl() };
    }
    mb() {
      this.pb.v() && this.pb.p(this.getVisibleRange());
    }
    wb() {
      this.nc.v() && this.nc.p(this.getVisibleLogicalRange());
    }
    Mb(e) {
      this.Gw.p(e.width, e.height);
    }
  };
function _o(e) {
  return (
    (function (e) {
      if (Dt(e.handleScale)) {
        let t = e.handleScale;
        e.handleScale = {
          axisDoubleClickReset: { time: t, price: t },
          axisPressedMouseMove: { time: t, price: t },
          mouseWheel: t,
          pinch: t,
        };
      } else if (e.handleScale !== void 0) {
        let { axisPressedMouseMove: t, axisDoubleClickReset: n } =
          e.handleScale;
        (Dt(t) && (e.handleScale.axisPressedMouseMove = { time: t, price: t }),
          Dt(n) &&
            (e.handleScale.axisDoubleClickReset = { time: n, price: n }));
      }
      let t = e.handleScroll;
      Dt(t) &&
        (e.handleScroll = {
          horzTouchDrag: t,
          vertTouchDrag: t,
          mouseWheel: t,
          pressedMouseMove: t,
        });
    })(e),
    e
  );
}
var vo = class {
  constructor(e, t, n) {
    ((this.gb = new Map()),
      (this.bb = new Map()),
      (this.Sb = new $()),
      (this.xb = new $()),
      (this.Cb = new $()),
      (this.Md = new WeakMap()),
      (this.yb = new Ea(t)));
    let r = n === void 0 ? Ot(lo()) : Ct(Ot(lo()), _o(n));
    ((this.Pb = t),
      (this.fv = new la(e, r, t)),
      this.fv.Tw().i((e) => {
        this.Sb.v() && this.Sb.p(this.kb(e()));
      }, this),
      this.fv.Rw().i((e) => {
        this.xb.v() && this.xb.p(this.kb(e()));
      }, this),
      this.fv.Nd().i((e) => {
        this.Cb.v() && this.Cb.p(this.kb(e()));
      }, this));
    let i = this.fv.Qt();
    this.Tb = new go(i, this.fv.IM(), this.Pb);
  }
  remove() {
    (this.fv.Tw().u(this),
      this.fv.Rw().u(this),
      this.fv.Nd().u(this),
      this.Tb.m(),
      this.fv.m(),
      this.gb.clear(),
      this.bb.clear(),
      this.Sb.m(),
      this.xb.m(),
      this.Cb.m(),
      this.yb.m());
  }
  resize(e, t, n) {
    this.autoSizeActive() || this.fv.RM(e, t, n);
  }
  addCustomSeries(e, t = {}, n = 0) {
    let r = ((e) => ({
      type: `Custom`,
      isBuiltIn: !1,
      defaultOptions: { ...qa, ...e.defaultOptions() },
      Rb: Ja,
      Db: e,
    }))(xt(e));
    return this.Vb(r, t, n);
  }
  addSeries(e, t = {}, n = 0) {
    return this.Vb(e, t, n);
  }
  removeSeries(e) {
    let t = Z(this.gb.get(e)),
      n = this.yb._f(t);
    (this.fv.Qt()._f(t), this.Ib(n), this.gb.delete(e), this.bb.delete(t));
  }
  _b(e, t) {
    this.Ib(this.yb.bg(e, t));
  }
  cb(e, t, n) {
    this.Ib(this.yb.kg(e, t, n));
  }
  fb(e, t) {
    let [n, r] = this.yb.Dg(e, t);
    return (n.length !== 0 && this.Ib(r), n);
  }
  subscribeClick(e) {
    this.Sb.i(e);
  }
  unsubscribeClick(e) {
    this.Sb._(e);
  }
  subscribeCrosshairMove(e) {
    this.Cb.i(e);
  }
  unsubscribeCrosshairMove(e) {
    this.Cb._(e);
  }
  subscribeDblClick(e) {
    this.xb.i(e);
  }
  unsubscribeDblClick(e) {
    this.xb._(e);
  }
  priceScale(e, t = 0) {
    return new uo(this.fv, e, t);
  }
  timeScale() {
    return this.Tb;
  }
  applyOptions(e) {
    this.fv.mr(_o(e));
  }
  options() {
    return this.fv.N();
  }
  takeScreenshot(e = !1, t = !1) {
    let n, r;
    try {
      (t ||
        ((n = this.fv.Qt().N().crosshair.mode),
        this.fv.mr({ crosshair: { mode: 2 } })),
        (r = this.fv.NM(e)));
    } finally {
      t || n === void 0 || this.fv.Qt().mr({ crosshair: { mode: n } });
    }
    return r;
  }
  addPane(e = !1) {
    let t = this.fv.Qt().Mf();
    return (t.q_(e), this.Bb(t));
  }
  removePane(e) {
    this.fv.Qt().Wd(e);
  }
  swapPanes(e, t) {
    this.fv.Qt().$d(e, t);
  }
  autoSizeActive() {
    return this.fv.EM();
  }
  chartElement() {
    return this.fv.kv();
  }
  panes() {
    return this.fv
      .Qt()
      .Zn()
      .map((e) => this.Bb(e));
  }
  paneSize(e = 0) {
    let t = this.fv.qM(e);
    return { height: t.height, width: t.width };
  }
  setCrosshairPosition(e, t, n) {
    let r = this.gb.get(n);
    if (r === void 0) return;
    let i = this.fv.Qt().Ks(r);
    i !== null && this.fv.Qt().nf(e, t, i);
  }
  clearCrosshairPosition() {
    this.fv.Qt().sf(!0);
  }
  horzBehaviour() {
    return this.Pb;
  }
  Vb(e, t = {}, n = 0) {
    (X(e.Rb !== void 0),
      (function (e) {
        if (e === void 0 || e.type === `custom`) return;
        let t = e;
        t.minMove !== void 0 &&
          t.precision === void 0 &&
          (t.precision = ai(t.minMove));
      })(t.priceFormat),
      e.type === `Candlestick` &&
        (function (e) {
          (e.borderColor !== void 0 &&
            ((e.borderUpColor = e.borderColor),
            (e.borderDownColor = e.borderColor)),
            e.wickColor !== void 0 &&
              ((e.wickUpColor = e.wickColor), (e.wickDownColor = e.wickColor)));
        })(t));
    let r = Ct(Ot(gt), Ot(e.defaultOptions), t),
      i = e.Rb,
      a = new lr(this.fv.Qt(), e.type, r, i, e.Db);
    this.fv.Qt().af(a, n);
    let o = new ho(a, this, this, this, this.Pb, (e) => this.Bb(e));
    return (this.gb.set(o, a), this.bb.set(a, o), o);
  }
  Ib(e) {
    let t = this.fv.Qt();
    for (let t of e.Z_.keys()) t.La();
    (t.ef(e.At.Bc, e.At.Ag, e.At.Eg),
      e.Z_.forEach((e, t) => t.ht(e.ce, e.Bg)),
      t.At().mc(),
      t.Nc());
  }
  Ab(e) {
    return Z(this.bb.get(e));
  }
  Eb(e) {
    return e !== void 0 && this.bb.has(e) ? this.Ab(e) : void 0;
  }
  kb(e) {
    let t = new Map();
    e.ug.forEach((e, n) => {
      let r = n.Sh(),
        i = no(r)(e);
      if (r !== `Custom`) X(fa(i));
      else {
        let e = n.pl();
        X(!e || !1 === e(i));
      }
      t.set(this.Ab(n), i);
    });
    let n = this.Eb(e.sg),
      r =
        e.rg === void 0
          ? void 0
          : {
              type: e.rg.ds,
              sourceKind: e.rg.hg,
              objectKind: e.rg.ag,
              series: this.Eb(e.rg.Z_),
              objectId: e.rg.lg,
              paneIndex: e.rg.og,
            };
    return {
      time: e.th,
      logical: e.$n,
      point: e._g,
      paneIndex: e.og,
      hoveredInfo: r,
      hoveredSeries: n,
      hoveredObjectId: e.eg,
      seriesData: t,
      sourceEvent: e.cg,
    };
  }
  Bb(e) {
    let t = this.Md.get(e);
    return (
      t ||
        ((t = new fo(this.fv, (e) => this.Ab(e), e, this)), this.Md.set(e, t)),
      t
    );
  }
};
function yo(e) {
  if (Et(e)) {
    let t = document.getElementById(e);
    return (X(t !== null, `Cannot find element in DOM with id=${e}`), t);
  }
  return e;
}
function bo(e, t, n) {
  let r = new vo(yo(e), t, n);
  return (t.setOptions(r.options()), r);
}
function xo(e, t) {
  return bo(e, new Ti(), Ti.Lf(t));
}
function So(e, t, n, r) {
  return Math.hypot(n - e, r - t);
}
function Co(e, t, n, r, i, a, o, s = 0) {
  if (t.length === 0 || r.from >= t.length || r.to <= 0) return;
  let { context: c, horizontalPixelRatio: l, verticalPixelRatio: u } = e,
    d = t[r.from],
    f = a(e, d),
    p = d;
  if (r.to - r.from < 2) {
    let t = i / 2;
    c.beginPath();
    let n = { _t: d._t - t, ut: d.ut },
      r = { _t: d._t + t, ut: d.ut };
    (c.moveTo(n._t * l, n.ut * u), c.lineTo(r._t * l, r.ut * u), o(e, f, n, r));
  } else {
    let i = s > 0,
      m = 0,
      h = (t, n) => {
        if ((o(e, f, p, n), c.beginPath(), (f = t), (p = n), i)) {
          let e = m % s;
          ((c.lineDashOffset = e), (m = e));
        }
      },
      g = p;
    (c.beginPath(), c.moveTo(d._t * l, d.ut * u));
    for (let o = r.from + 1; o < r.to; ++o) {
      g = t[o];
      let r = g._t * l,
        s = g.ut * u,
        d = a(e, g);
      switch (n) {
        case 0:
          if ((c.lineTo(r, s), i)) {
            let e = t[o - 1],
              n = e._t * l,
              i = e.ut * u;
            m += So(n, i, r, s);
          }
          break;
        case 1: {
          let e = t[o - 1],
            n = e.ut * u;
          (c.lineTo(r, n),
            i && (m += Math.abs(g._t - e._t) * l),
            d !== f && (h(d, g), c.lineTo(r, n)),
            c.lineTo(r, s),
            i && (m += Math.abs(g.ut - e.ut) * u));
          break;
        }
        case 2: {
          let [e, n] = Do(t, o),
            a = e._t * l,
            d = e.ut * u,
            f = n._t * l,
            p = n.ut * u;
          if ((c.bezierCurveTo(a, d, f, p, r, s), i)) {
            let e = t[o - 1],
              n = e._t * l,
              i = e.ut * u,
              c = So(n, i, r, s),
              h = So(n, i, a, d) + So(a, d, f, p) + So(f, p, r, s);
            m += (c + h) / 2;
          }
          break;
        }
      }
      n !== 1 && d !== f && (h(d, g), c.moveTo(r, s));
    }
    ((p !== g || (p === g && n === 1)) && o(e, f, p, g),
      i && (c.lineDashOffset = 0));
  }
}
function wo(e, t) {
  let n = t._t - e._t;
  return n === 0 ? 0 : (t.ut - e.ut) / n;
}
function To(e, t, n, r) {
  return t === null
    ? r
    : (function (e, t, n, r) {
        if (e <= 0 || n <= 0) return 0;
        let i = (t * n + r * e) / (e + n);
        return (
          (Math.sign(t) + Math.sign(r)) *
          Math.min(Math.abs(t), Math.abs(r), 0.5 * Math.abs(i))
        );
      })(Math.abs(t._t - e._t), wo(e, t), n, r);
}
function Eo(e, t, n) {
  return { _t: e._t + t, ut: e.ut + t * n };
}
function Do(e, t) {
  let n = e[t - 1],
    r = e[t],
    i = r._t - n._t,
    a = wo(n, r),
    o = t > 1 ? e[t - 2] : null,
    s = t < e.length - 1 ? e[t + 1] : null,
    c = i / 3;
  return [Eo(n, c, To(n, o, i, a)), Eo(r, -c, To(r, s, i, a))];
}
function Oo(e, t) {
  let n = e.context;
  ((n.strokeStyle = t), n.stroke());
}
var ko = class extends Rt {
    constructor() {
      (super(...arguments), (this.rt = null));
    }
    ht(e) {
      this.rt = e;
    }
    et(e) {
      if (this.rt === null) return;
      let { ot: t, lt: n, Lb: r, Ob: i, ct: a, Zt: o, zb: s } = this.rt;
      if (n === null) return;
      let c = e.context;
      ((c.lineCap = `butt`), (c.lineWidth = a * e.verticalPixelRatio));
      let l = yt(c, o);
      c.lineJoin = `round`;
      let u = this.Nb.bind(this),
        d = (function (e) {
          return e.reduce((e, t) => e + t, 0);
        })(l);
      (i !== void 0 && Co(e, t, i, n, r, u, Oo, d),
        s &&
          (function (e, t, n, r, i) {
            if (r.to - r.from <= 0) return;
            let {
                horizontalPixelRatio: a,
                verticalPixelRatio: o,
                context: s,
              } = e,
              c = null,
              l = (Math.max(1, Math.floor(a)) % 2) / 2,
              u = n * o + l;
            for (let n = r.to - 1; n >= r.from; --n) {
              let r = t[n];
              if (r) {
                let t = i(e, r);
                t !== c &&
                  (c !== null && s.fill(),
                  s.beginPath(),
                  (s.fillStyle = t),
                  (c = t));
                let n = Math.round(r._t * a) + l,
                  d = r.ut * o;
                (s.moveTo(n, d), s.arc(n, d, u, 0, 2 * Math.PI));
              }
            }
            s.fill();
          })(e, t, s, n, u));
    }
  },
  Ao = class extends ko {
    Nb(e, t) {
      return t.vt;
    }
  };
function jo(e, t, n, r, i) {
  let a = 1 - i;
  return a * a * a * e + 3 * a * a * i * t + 3 * a * i * i * n + i * i * i * r;
}
function Mo(e, t, n, r, i, a, o, s) {
  switch (i) {
    case 1: {
      let i = Pa(e, t, n._t, n.ut, r._t, n.ut),
        a = Pa(e, t, r._t, n.ut, r._t, r.ut),
        o = Math.min(i, a);
      return o <= s ? o : null;
    }
    case 2: {
      let [i, c] = Do(a, o),
        l = (function (e, t, n) {
          let r = 1 / 0,
            i = n[0];
          for (let a = 1; a <= 12; a++) {
            let o = a / 12,
              s = {
                _t: jo(n[0]._t, n[1]._t, n[2]._t, n[3]._t, o),
                ut: jo(n[0].ut, n[1].ut, n[2].ut, n[3].ut, o),
              };
            ((r = Math.min(r, Pa(e, t, i._t, i.ut, s._t, s.ut))), (i = s));
          }
          return r;
        })(e, t, [n, i, c, r]);
      return l <= s ? l : null;
    }
    default: {
      let i = Pa(e, t, n._t, n.ut, r._t, r.ut);
      return i <= s ? i : null;
    }
  }
}
var No = class extends Ha {
    constructor(e, t) {
      super(e, t, !0);
    }
    Gg(e, t, n) {
      let r = this.Fb();
      (t.Ac(this.Ng, r), e.Qo(this.Ng, n, r));
    }
    Wb(e, t) {
      return { wt: e, Mt: t, _t: NaN, ut: NaN };
    }
    Kg() {
      let e = this.le.ka();
      this.Ng = this.le
        .Ka()
        .Ah()
        .map((t) => {
          let n;
          if ((t.Gr ?? 1) > 1) {
            let e = t.Wt[1],
              r = t.Wt[2],
              i = t.Wt[3];
            n = Math.abs(e - i) > Math.abs(r - i) ? e : r;
          } else n = t.Wt[3];
          return this.Hb(t.$n, n, e);
        });
    }
    Fb() {
      let e = this.Fg;
      if (e !== null)
        return {
          from: Math.max(0, e.from - 1),
          to: Math.min(this.Ng.length, e.to + 1),
        };
    }
  },
  Po = class extends No {
    jg(e, t) {
      let n = this.le.N();
      return (function (e, t, n, r, i, a, o, s = 0, c = 0) {
        if (t === null || t.from >= t.to || e.length === 0) return null;
        let l = Math.max(a / 2, o ?? 0) + c,
          u = 1 / 0;
        if (o !== void 0) {
          let i = o + c,
            a = Aa(e, n - i, t.from, t.to),
            s = ja(e, n + i, a, t.to);
          for (let t = a; t < s; t++) {
            let i = e[t];
            if (!Na(n, i._t, i._t, o + c)) continue;
            let a = Math.hypot(n - i._t, r - i.ut);
            a <= o + c && (u = Math.min(u, a));
          }
        }
        if (t.to - t.from < 2) {
          let i = e[t.from],
            a = Math.max(s / 2, l),
            o = Pa(n, r, i._t - a, i.ut, i._t + a, i.ut);
          return (
            o <= l && (u = Math.min(u, o)),
            Number.isFinite(u) ? Ma(u, 2, `series-point`) : null
          );
        }
        let d = 1 / 0,
          f = Aa(e, n - l, t.from, t.to),
          p = ja(e, n + l, f, t.to),
          m = Math.max(t.from + 1, f),
          h = Math.min(t.to, p + 1);
        for (let t = m; t < h; t++) {
          let a = e[t - 1],
            o = e[t];
          if (!Na(n, a._t, o._t, l)) continue;
          let s = Mo(n, r, a, o, i, e, t, l);
          s !== null && (d = Math.min(d, s));
        }
        return Number.isFinite(u)
          ? Ma(u, 2, `series-point`)
          : Number.isFinite(d)
            ? Ma(d, 1, `series-line`)
            : null;
      })(
        this.Ng,
        this.Fg,
        e,
        t,
        n.lineType,
        n.lineVisible ? n.lineWidth : 1,
        n.pointMarkersVisible
          ? n.pointMarkersRadius || n.lineWidth / 2 + 2
          : void 0,
        this.oe.At().gl(),
        n.hitTestTolerance,
      );
    }
  },
  Fo = class extends Po {
    constructor() {
      (super(...arguments), (this.$g = new Ao()));
    }
    Hb(e, t, n) {
      return { ...this.Wb(e, t), ...n.xh(e) };
    }
    Xg() {
      let e = this.le.N(),
        t = {
          ot: this.Ng,
          Zt: e.lineStyle,
          Ob: e.lineVisible ? e.lineType : void 0,
          ct: e.lineWidth,
          zb: e.pointMarkersVisible
            ? e.pointMarkersRadius || e.lineWidth / 2 + 2
            : void 0,
          lt: this.Fg,
          Lb: this.oe.At().gl(),
        };
      this.$g.ht(t);
    }
  },
  Io = {
    type: `Line`,
    isBuiltIn: !0,
    defaultOptions: {
      color: `#2196f3`,
      lineStyle: 0,
      lineWidth: 3,
      lineType: 0,
      lineVisible: !0,
      crosshairMarkerVisible: !0,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: ``,
      crosshairMarkerBorderWidth: 2,
      crosshairMarkerBackgroundColor: ``,
      lastPriceAnimation: 0,
      pointMarkersVisible: !1,
    },
    Rb: (e, t) => new Fo(e, t),
  };
function Lo(e, t, n, r, i) {
  let { context: a, horizontalPixelRatio: o, verticalPixelRatio: s } = t;
  (a.lineTo(i._t * o, e * s),
    a.lineTo(r._t * o, e * s),
    a.closePath(),
    (a.fillStyle = n),
    a.fill());
}
var Ro = class extends Rt {
  constructor() {
    (super(...arguments), (this.rt = null));
  }
  ht(e) {
    this.rt = e;
  }
  et(e) {
    if (this.rt === null) return;
    let { ot: t, lt: n, Lb: r, ct: i, Zt: a, Ob: o } = this.rt,
      s = this.rt.Zb ?? (this.rt.Gb ? 0 : e.mediaSize.height);
    if (n === null) return;
    let c = e.context;
    ((c.lineCap = `butt`),
      (c.lineJoin = `round`),
      (c.lineWidth = i),
      yt(c, a),
      (c.lineWidth = 1),
      Co(e, t, o, n, r, this.Xb.bind(this), Lo.bind(null, s)));
  }
};
function zo(e, t, n) {
  try {
    e.addColorStop(t, n);
  } catch {
    e.addColorStop(t, `transparent`);
  }
}
var Bo = class {
    Jb(e, t) {
      let n = this.Qb,
        { tS: r, iS: i, nS: a, sS: o, Zb: s, eS: c, rS: l } = t;
      if (
        this.hS === void 0 ||
        n === void 0 ||
        n.tS !== r ||
        n.iS !== i ||
        n.nS !== a ||
        n.sS !== o ||
        n.Zb !== s ||
        n.eS !== c ||
        n.rS !== l
      ) {
        let { verticalPixelRatio: n } = e,
          u = s || c > 0 ? n : 1,
          d = c * u,
          f = l === e.bitmapSize.height ? l : l * u,
          p = (s ?? 0) * u,
          m = e.context.createLinearGradient(0, d, 0, f);
        if ((zo(m, 0, r), s != null)) {
          let e = pr((p - d) / (f - d), 0, 1);
          (zo(m, e, i), zo(m, e, a));
        }
        (zo(m, 1, o), (this.hS = m), (this.Qb = t));
      }
      return this.hS;
    }
  },
  Vo = class {
    constructor(e, t, n, r) {
      ((this.oS = e), (this._S = t), (this.uS = n), (this.cS = r));
    }
    st(e, t, n) {
      (this.oS.st(e, t, n),
        !this.uS() || (t && this.cS()) || this._S.st(e, t, n));
    }
  },
  Ho = class {
    constructor(e, t) {
      ((this._S = e), (this.dS = t));
    }
    Tt() {
      return this.dS() ? this._S : null;
    }
  },
  Uo = class extends Ro {
    constructor() {
      (super(...arguments), (this.aS = new Bo()));
    }
    Xb(e, t) {
      return this.aS.Jb(e, {
        tS: t.oh,
        iS: ``,
        nS: ``,
        sS: t._h,
        eS: this.rt?.eS ?? 0,
        rS: e.bitmapSize.height,
      });
    }
  },
  Wo = class extends Po {
    constructor(e, t) {
      (super(e, t),
        (this.bS = new Uo()),
        (this._S = new Ao()),
        (this.vS = new Ho(this._S, () => this.uS())),
        (this.mS = [this]),
        (this.wS = [this.vS]),
        (this.MS = { tl: this.mS, sa: this.wS }),
        (this.$g = new Vo(
          this.bS,
          this._S,
          () => this.uS(),
          () => this.oe.N().hoveredSeriesOnTop,
        )));
    }
    Qa() {
      return this.MS;
    }
    Hb(e, t, n) {
      return { ...this.Wb(e, t), ...n.xh(e) };
    }
    Xg() {
      let e = this.le.N();
      if (this.Fg === null || this.Ng.length === 0) return;
      let t;
      if (e.relativeGradient) {
        t = this.Ng[this.Fg.from].ut;
        for (let e = this.Fg.from; e < this.Fg.to; e++) {
          let n = this.Ng[e];
          n.ut < t && (t = n.ut);
        }
      }
      (this.bS.ht({
        Ob: e.lineType,
        ot: this.Ng,
        Zt: e.lineStyle,
        ct: e.lineWidth,
        Zb: null,
        eS: t,
        Gb: e.invertFilledArea,
        lt: this.Fg,
        Lb: this.oe.At().gl(),
      }),
        this._S.ht({
          Ob: e.lineVisible ? e.lineType : void 0,
          ot: this.Ng,
          Zt: e.lineStyle,
          ct: e.lineWidth,
          lt: this.Fg,
          Lb: this.oe.At().gl(),
          zb: e.pointMarkersVisible
            ? e.pointMarkersRadius || e.lineWidth / 2 + 2
            : void 0,
        }));
    }
    uS() {
      return this.le.Vt() && this.Fg !== null && this.gS();
    }
    gS() {
      let e = this.le.N();
      return e.lineVisible || e.pointMarkersVisible;
    }
  },
  Go = {
    type: `Area`,
    isBuiltIn: !0,
    defaultOptions: {
      topColor: `rgba( 46, 220, 135, 0.4)`,
      bottomColor: `rgba( 40, 221, 100, 0)`,
      invertFilledArea: !1,
      relativeGradient: !1,
      lineColor: `#33D778`,
      lineStyle: 0,
      lineWidth: 3,
      lineType: 0,
      lineVisible: !0,
      crosshairMarkerVisible: !0,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: ``,
      crosshairMarkerBorderWidth: 2,
      crosshairMarkerBackgroundColor: ``,
      lastPriceAnimation: 0,
      pointMarkersVisible: !1,
    },
    Rb: (e, t) => new Wo(e, t),
  },
  Ko = class extends Ha {
    constructor(e, t) {
      super(e, t, !1);
    }
    jg(e, t) {
      return Ra(
        this.Ng,
        this.Fg,
        e,
        t,
        this.oe.At().gl(),
        this.le.N().hitTestTolerance,
        (e, t) => {
          ((t[0] = e.s_), (t[1] = e.e_));
        },
      );
    }
    Gg(e, t, n) {
      (t.Ac(this.Ng, At(this.Fg)), e.i_(this.Ng, n, At(this.Fg)));
    }
    kS(e, t, n) {
      return {
        wt: e,
        qr: t.Wt[0],
        Yr: t.Wt[1],
        Kr: t.Wt[2],
        Zr: t.Wt[3],
        _t: NaN,
        n_: NaN,
        s_: NaN,
        e_: NaN,
        r_: NaN,
      };
    }
    Kg() {
      let e = this.le.ka();
      this.Ng = this.le
        .Ka()
        .Ah()
        .map((t) => this.Hb(t.$n, t, e));
    }
  },
  qo = class extends Rt {
    constructor() {
      (super(...arguments), (this.qt = null), (this.SS = 0));
    }
    ht(e) {
      this.qt = e;
    }
    et(e) {
      if (this.qt === null || this.qt.Un.length === 0 || this.qt.lt === null)
        return;
      let { horizontalPixelRatio: t } = e;
      ((this.SS = (function (e, t) {
        if (e >= 2.5 && e <= 4) return Math.floor(3 * t);
        let n = 1 - (0.2 * Math.atan(Math.max(4, e) - 4)) / (0.5 * Math.PI),
          r = Math.floor(e * n * t),
          i = Math.floor(e * t);
        return Math.max(Math.floor(t), Math.min(r, i));
      })(this.qt.gl, t)),
        this.SS >= 2 && Math.floor(t) % 2 != this.SS % 2 && this.SS--);
      let n = this.qt.Un;
      (this.qt.TS && this.RS(e, n, this.qt.lt),
        this.qt.gi && this.Hm(e, n, this.qt.lt));
      let r = this.DS(t);
      (!this.qt.gi || this.SS > 2 * r) && this.VS(e, n, this.qt.lt);
    }
    RS(e, t, n) {
      if (this.qt === null) return;
      let { context: r, horizontalPixelRatio: i, verticalPixelRatio: a } = e,
        o = ``,
        s = Math.min(Math.floor(i), Math.floor(this.qt.gl * i));
      s = Math.max(Math.floor(i), Math.min(s, this.SS));
      let c = Math.floor(0.5 * s),
        l = null;
      for (let e = n.from; e < n.to; e++) {
        let n = t[e];
        n.hh !== o && ((r.fillStyle = n.hh), (o = n.hh));
        let u = Math.round(Math.min(n.n_, n.r_) * a),
          d = Math.round(Math.max(n.n_, n.r_) * a),
          f = Math.round(n.s_ * a),
          p = Math.round(n.e_ * a),
          m = Math.round(i * n._t) - c,
          h = m + s - 1;
        l !== null && ((m = Math.max(l + 1, m)), (m = Math.min(m, h)));
        let g = h - m + 1;
        (r.fillRect(m, f, g, u - f), r.fillRect(m, d + 1, g, p - d), (l = h));
      }
    }
    DS(e) {
      let t = Math.floor(1 * e);
      this.SS <= 2 * t && (t = Math.floor(0.5 * (this.SS - 1)));
      let n = Math.max(Math.floor(e), t);
      return this.SS <= 2 * n ? Math.max(Math.floor(e), Math.floor(1 * e)) : n;
    }
    Hm(e, t, n) {
      if (this.qt === null) return;
      let { context: r, horizontalPixelRatio: i, verticalPixelRatio: a } = e,
        o = ``,
        s = this.DS(i),
        c = null;
      for (let e = n.from; e < n.to; e++) {
        let n = t[e];
        n.rh !== o && ((r.fillStyle = n.rh), (o = n.rh));
        let l = Math.round(n._t * i) - Math.floor(0.5 * this.SS),
          u = l + this.SS - 1,
          d = Math.round(Math.min(n.n_, n.r_) * a),
          f = Math.round(Math.max(n.n_, n.r_) * a);
        if (
          (c !== null && ((l = Math.max(c + 1, l)), (l = Math.min(l, u))),
          this.qt.gl * i > 2 * s)
        )
          Gt(r, l, d, u - l + 1, f - d + 1, s);
        else {
          let e = u - l + 1;
          r.fillRect(l, d, e, f - d + 1);
        }
        c = u;
      }
    }
    VS(e, t, n) {
      if (this.qt === null) return;
      let { context: r, horizontalPixelRatio: i, verticalPixelRatio: a } = e,
        o = ``,
        s = this.DS(i);
      for (let e = n.from; e < n.to; e++) {
        let n = t[e],
          c = Math.round(Math.min(n.n_, n.r_) * a),
          l = Math.round(Math.max(n.n_, n.r_) * a),
          u = Math.round(n._t * i) - Math.floor(0.5 * this.SS),
          d = u + this.SS - 1;
        if (n.eh !== o) {
          let e = n.eh;
          ((r.fillStyle = e), (o = e));
        }
        (this.qt.gi && ((u += s), (c += s), (d -= s), (l -= s)),
          c > l || r.fillRect(u, c, d - u + 1, l - c + 1));
      }
    }
  },
  Jo = class extends Ko {
    constructor() {
      (super(...arguments), (this.$g = new qo()));
    }
    Hb(e, t, n) {
      return { ...this.kS(e, t, n), ...n.xh(e) };
    }
    Xg() {
      let e = this.le.N();
      this.$g.ht({
        Un: this.Ng,
        gl: this.oe.At().gl(),
        TS: e.wickVisible,
        gi: e.borderVisible,
        lt: this.Fg,
      });
    }
  },
  Yo = {
    type: `Candlestick`,
    isBuiltIn: !0,
    defaultOptions: {
      upColor: `#26a69a`,
      downColor: `#ef5350`,
      wickVisible: !0,
      borderVisible: !0,
      borderColor: `#378658`,
      borderUpColor: `#26a69a`,
      borderDownColor: `#ef5350`,
      wickColor: `#737375`,
      wickUpColor: `#26a69a`,
      wickDownColor: `#ef5350`,
    },
    Rb: (e, t) => new Jo(e, t),
  },
  Xo = class extends Rt {
    constructor() {
      (super(...arguments), (this.qt = null), (this.IS = []));
    }
    ht(e) {
      ((this.qt = e), (this.IS = []));
    }
    et({ context: e, horizontalPixelRatio: t, verticalPixelRatio: n }) {
      if (this.qt === null || this.qt.ot.length === 0 || this.qt.lt === null)
        return;
      this.IS.length || this.BS(t);
      let r = Math.max(1, Math.floor(n)),
        i = Math.round(this.qt.AS * n) - Math.floor(r / 2),
        a = i + r;
      for (let t = this.qt.lt.from; t < this.qt.lt.to; t++) {
        let o = this.qt.ot[t],
          s = this.IS[t - this.qt.lt.from],
          c = Math.round(o.ut * n),
          l,
          u;
        ((e.fillStyle = o.eh),
          c <= i
            ? ((l = c), (u = a))
            : ((l = i), (u = c - Math.floor(r / 2) + r)),
          e.fillRect(s.$a, l, s.bi - s.$a + 1, u - l));
      }
    }
    BS(e) {
      if (this.qt === null || this.qt.ot.length === 0 || this.qt.lt === null)
        return void (this.IS = []);
      let t = Math.ceil(this.qt.gl * e) <= 1 ? 0 : Math.max(1, Math.floor(e)),
        n = Math.round(this.qt.gl * e) - t;
      this.IS = Array(this.qt.lt.to - this.qt.lt.from);
      for (let t = this.qt.lt.from; t < this.qt.lt.to; t++) {
        let r = this.qt.ot[t],
          i = Math.round(r._t * e),
          a,
          o;
        if (n % 2) {
          let e = (n - 1) / 2;
          ((a = i - e), (o = i + e));
        } else {
          let e = n / 2;
          ((a = i - e), (o = i + e - 1));
        }
        this.IS[t - this.qt.lt.from] = {
          $a: a,
          bi: o,
          ES: i,
          de: r._t * e,
          wt: r.wt,
        };
      }
      for (let e = this.qt.lt.from + 1; e < this.qt.lt.to; e++) {
        let n = this.IS[e - this.qt.lt.from],
          r = this.IS[e - this.qt.lt.from - 1];
        n.wt === r.wt + 1 &&
          n.$a - r.bi !== t + 1 &&
          (r.ES > r.de ? (r.bi = n.$a - t - 1) : (n.$a = r.bi + t + 1));
      }
      let r = Math.ceil(this.qt.gl * e);
      for (let e = this.qt.lt.from; e < this.qt.lt.to; e++) {
        let t = this.IS[e - this.qt.lt.from];
        t.bi < t.$a && (t.bi = t.$a);
        let n = t.bi - t.$a + 1;
        r = Math.min(n, r);
      }
      if (t > 0 && r < 4)
        for (let e = this.qt.lt.from; e < this.qt.lt.to; e++) {
          let t = this.IS[e - this.qt.lt.from];
          t.bi - t.$a + 1 > r && (t.ES > t.de ? --t.bi : (t.$a += 1));
        }
    }
  },
  Zo = class extends No {
    constructor() {
      (super(...arguments), (this.$g = new Xo()));
    }
    jg(e, t) {
      let n = this.le.Ft().Nt(this.le.N().base, Q(this.le.Lt()).Wt);
      return n === null
        ? null
        : Ra(
            this.Ng,
            this.Fg,
            e,
            t,
            this.oe.At().gl(),
            this.le.N().hitTestTolerance,
            (e, t) => {
              ((t[0] = e.ut), (t[1] = n));
            },
          );
    }
    Hb(e, t, n) {
      return { ...this.Wb(e, t), ...n.xh(e) };
    }
    Xg() {
      let e = {
        ot: this.Ng,
        gl: this.oe.At().gl(),
        lt: this.Fg,
        AS: this.le.Ft().Nt(this.le.N().base, Q(this.le.Lt()).Wt),
      };
      this.$g.ht(e);
    }
  },
  Qo = {
    type: `Histogram`,
    isBuiltIn: !0,
    defaultOptions: { color: `#26a69a`, base: 0 },
    Rb: (e, t) => new Zo(e, t),
  };
({ ...gt });
var $o = [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.79, 1],
  es = (e, t) => Math.hypot(e.x - t.x, e.y - t.y);
function ts(e, t, n) {
  let r = n.x - t.x,
    i = n.y - t.y,
    a = Math.min(
      1,
      Math.max(0, ((e.x - t.x) * r + (e.y - t.y) * i) / (r * r + i * i || 1)),
    );
  return es(e, { x: t.x + a * r, y: t.y + a * i }) < 7;
}
function ns(e, t, n, r, i, a) {
  let o = e.timeScale();
  function s(e) {
    let t = n(),
      i = t.length - 1;
    if (e >= t[i].time) return i + (e - t[i].time) / r;
    if (e < t[0].time) return (e - t[0].time) / r;
    let a = 0,
      o = i;
    for (; o - a > 1;) {
      let n = (a + o) >> 1;
      t[n].time <= e ? (a = n) : (o = n);
    }
    return a + (e - t[a].time) / (t[o].time - t[a].time);
  }
  function c(e) {
    return {
      x: o.logicalToCoordinate(s(e.t)) ?? -1e4,
      y: t.priceToCoordinate(e.p) ?? -1e4,
    };
  }
  function l({ x: e, y: i }, a = !1) {
    let s = n(),
      c = s.length - 1,
      l = Number(o.coordinateToLogical(e) ?? 0),
      u = Number(t.coordinateToPrice(i) ?? 0);
    if (a) {
      l = Math.round(l);
      let e = s[l];
      e &&
        (u = [e.high, e.low, e.open, e.close].sort(
          (e, t) => Math.abs(e - u) - Math.abs(t - u),
        )[0]);
    }
    let d = Math.floor(l);
    return {
      t:
        l < 0
          ? s[0].time + l * r
          : l >= c
            ? s[c].time + (l - c) * r
            : s[d].time + (l - d) * (s[d + 1].time - s[d].time),
      p: u,
    };
  }
  function u(e, t) {
    for (let n = t.length - 1; n >= 0; n--) {
      let r = t[n],
        i = r.points.map(c),
        a = i[0],
        o = i.at(-1);
      if (es(a, e) < 10) return { i: n, h: 0 };
      if (es(o, e) < 10) return { i: n, h: i.length - 1 };
      let s = Math.min(a.x, o.x),
        l = Math.max(a.x, o.x),
        u = Math.min(a.y, o.y),
        d = Math.max(a.y, o.y),
        f = e.x >= s - 6 && e.x <= l + 6 && e.y >= u - 6 && e.y <= d + 6;
      if (
        ([`rect`, `measure`].includes(r.type) && f) ||
        (r.type === `fib` &&
          f &&
          $o.some((t) => Math.abs(a.y + (o.y - a.y) * t - e.y) < 7)) ||
        (r.type === `text` &&
          Math.abs(a.y - e.y) < 22 &&
          e.x > a.x - 5 &&
          e.x < a.x + Math.max(32, r.text.length * 9)) ||
        (r.type === `level` && Math.abs(e.y - a.y) < 8) ||
        i.some((t, n) => n > 0 && ts(e, i[n - 1], t))
      )
        return { i: n, h: -1 };
    }
    return null;
  }
  function d(e, t, n) {
    let r = t.points.map(c),
      l = r[0],
      u = r.at(-1),
      d = u.x - l.x,
      f = u.y - l.y,
      p = a(),
      m = [`#101f37`, `#edf5ff`, `#f0f9f5`, `#ffffff`].includes(
        t.color.toLowerCase(),
      )
        ? p.text
        : t.color;
    (e.save(),
      (e.font = `500 13px "Inter Variable","Noto Sans Khmer Variable",sans-serif`),
      (e.lineJoin = `round`),
      (e.lineCap = `round`),
      (e.lineWidth = 1.7),
      (e.strokeStyle = m),
      (e.fillStyle = m));
    function h(t, n, r, i) {
      (e.beginPath(), e.moveTo(t, n), e.lineTo(r, i), e.stroke());
    }
    switch (t.type) {
      case `level`:
        (h(0, l.y, o.width(), l.y),
          e.fillText(K(t.points[0].p, i), o.width() - 80, l.y - 6));
        break;
      case `rect`:
      case `measure`:
        if (
          ((e.fillStyle = m + `1e`),
          e.fillRect(l.x, l.y, d, f),
          e.strokeRect(l.x, l.y, d, f),
          t.type === `measure`)
        ) {
          let n = t.points.at(-1).p - t.points[0].p,
            r =
              K(n, i) +
              ` (` +
              K((100 * n) / t.points[0].p) +
              `%)  ·  ` +
              Math.abs(Math.round(s(t.points.at(-1).t) - s(t.points[0].t))) +
              ` bars`,
            a = e.measureText(r).width,
            c = Math.max(4, Math.min(o.width() - a - 12, Math.min(l.x, u.x))),
            d = Math.max(26, Math.min(l.y, u.y) - 6);
          ((e.fillStyle = m),
            e.fillRect(c, d - 22, a + 12, 23),
            (e.fillStyle = at(m)),
            e.fillText(r, c + 6, d - 6));
        }
        break;
      case `text`:
        ((e.font = `600 15px "Inter Variable","Noto Sans Khmer Variable",sans-serif`),
          e.fillText(t.text || ``, l.x, l.y));
        break;
      case `fib`:
        (e.setLineDash([4, 4]),
          h(l.x, l.y, u.x, u.y),
          e.setLineDash([]),
          (e.lineWidth = 1),
          $o.forEach((t, n) => {
            let r = l.y + f * t;
            ((e.strokeStyle = e.fillStyle =
              (
                a().dark
                  ? [
                      `#929caf`,
                      `#e46778`,
                      `#d0a955`,
                      `#83b9ff`,
                      `#21c09c`,
                      `#53d9ce`,
                      `#c699fc`,
                      `#929caf`,
                    ]
                  : [
                      `#52647d`,
                      `#c63855`,
                      `#986b20`,
                      `#205ad5`,
                      `#007363`,
                      `#007d86`,
                      `#733cb2`,
                      `#52647d`,
                    ]
              )[n]),
              h(l.x, r, u.x, r),
              e.fillText(
                +(100 * t).toFixed(1) + `%`,
                Math.min(l.x, u.x) + 3,
                r - 4,
              ));
          }));
        break;
      default:
        (e.beginPath(), e.moveTo(l.x, l.y));
        for (let t of r.slice(1)) e.lineTo(t.x, t.y);
        e.stroke();
    }
    if (n)
      for (let t of [l, u])
        (e.beginPath(),
          e.arc(t.x, t.y, 4, 0, Math.PI * 2),
          (e.fillStyle = a().canvas),
          e.fill(),
          (e.strokeStyle = m),
          (e.lineWidth = 2),
          e.stroke());
    e.restore();
  }
  return { screen: c, price: l, hit: u, draw: d };
}
var rs = {
  tool: `cross`,
  color: rt.light.accent,
  hidden: !1,
  locked: !1,
  magnet: !1,
  selected: -1,
  canUndo: !1,
  canRedo: !1,
};
function is(e, t, n, r, i, a, o, s, c, l, u) {
  let { up: d, down: f, canvas: p, axis: m, grid: h, accent: g } = u,
    _ = i,
    v = { ...rs, color: g },
    y = qe(t, []),
    b = [],
    x = [],
    S = null,
    C = null,
    w = null,
    T = !1,
    E = () => {},
    D = !1,
    O = -1,
    k = (e) => new Date((Number(e) + a.zone * 3600) * 1e3),
    A = (e) =>
      e.getUTCDate() +
      ` ` +
      e.toLocaleString(`en`, { month: `short`, timeZone: `UTC` }),
    j = (e) => e.toISOString().slice(11, 16),
    M = xo(e, {
      autoSize: !0,
      layout: {
        background: { color: p, type: ni.Solid },
        textColor: m,
        fontFamily: `"Inter Variable", sans-serif`,
        fontSize: 12,
        attributionLogo: !0,
      },
      grid: {
        horzLines: { color: h, visible: a.grid },
        vertLines: { color: h, visible: a.grid },
      },
      localization: {
        locale: `en-US`,
        priceFormatter: (e) => K(e, n),
        timeFormatter: (e) => A(k(e)) + ` ` + j(k(e)),
      },
      rightPriceScale: {
        borderColor: h,
        scaleMargins: {
          top: e.clientWidth < 530 ? 0.186 : 0.144,
          bottom: a.volume ? 0.205 : 0.1,
        },
        minimumWidth: 76,
        autoScale: !0,
      },
      timeScale: {
        timeVisible: r < 86400,
        secondsVisible: !1,
        borderColor: h,
        barSpacing: 7,
        rightOffset: 6,
        minimumHeight: 33,
        minBarSpacing: 1.3,
        tickMarkFormatter: (e, t) => {
          let n = k(e);
          return t === ri.Month || t === ri.Year
            ? n.toLocaleString(`en`, {
                month: `short`,
                timeZone: `UTC`,
                year: t === ri.Year ? `2-digit` : void 0,
              })
            : r >= 86400 || t === ri.DayOfMonth
              ? A(n)
              : j(n);
        },
      },
      crosshair: {
        mode: rn.Normal,
        vertLine: { color: u.cross, labelBackgroundColor: `#323a47` },
        horzLine: { color: u.cross, labelBackgroundColor: `#323a47` },
      },
    }),
    N = {
      priceLineStyle: vt.Dashed,
      priceLineWidth: 1,
      priceFormat: { type: `price`, precision: n, minMove: 10 ** -n },
    },
    P =
      a.style === `line`
        ? M.addSeries(Io, { ...N, color: g, lineWidth: 2 })
        : a.style === `area`
          ? M.addSeries(Go, {
              ...N,
              topColor: g + `44`,
              bottomColor: g + `00`,
              lineColor: g,
              lineWidth: 2,
            })
          : M.addSeries(Yo, {
              ...N,
              upColor: d,
              downColor: f,
              wickUpColor: d,
              wickDownColor: f,
              borderVisible: !1,
            }),
    ee = M.addSeries(Qo, {
      priceLineVisible: !1,
      lastValueVisible: !1,
      priceScaleId: `vol`,
      priceFormat: { type: `volume` },
      visible: a.volume,
    });
  ee.priceScale().applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
  let te = (e, t) =>
      M.addSeries(Io, {
        color: e,
        visible: t,
        priceLineVisible: !1,
        lastValueVisible: !1,
        crosshairMarkerVisible: !1,
        lineWidth: 2,
      }),
    ne = te(u.ema, a.ema),
    F = te(u.sma, a.sma),
    I = (e) =>
      a.style === `candle`
        ? { ...e, time: e.time }
        : { time: e.time, value: e.close },
    re = (e) => ({
      time: e.time,
      value: e.volume,
      color: (e.close >= e.open ? u.up : u.down) + (u.dark ? `80` : `58`),
    }),
    L = M.timeScale();
  function ie(e, t = !1) {
    if (!e.length) return;
    let n = _.at(-1),
      r = e.at(-1),
      i = !t && e.length >= 2 && e.at(-2).time === n.time;
    if (!t && (r.time === n.time || i)) {
      let t = i ? e.slice(-2) : [r];
      for (let e of t) (P.update(I(e)), ee.update(re(e)));
    } else (P.setData(e.map(I)), ee.setData(e.map(re)));
    ((_ = e),
      a.ema && ne.setData(nt(e, 20, !0)),
      a.sma && F.setData(nt(e, 50)));
  }
  ie(_, !0);
  function ae(t) {
    M.priceScale(`right`).applyOptions({ autoScale: !0 });
    let n = Math.max(
        42,
        Math.min(133, Math.round((e.clientWidth - 76) / 7.75)),
      ),
      r = Math.min(_.length, t || n);
    L.setVisibleLogicalRange({
      from: _.length - r,
      to: _.length - 1 + Math.max(3, r * 0.06),
    });
  }
  ae();
  let R = ns(
      M,
      P,
      () => _,
      r,
      n,
      () => u,
    ),
    oe = [
      {
        zOrder: () => `top`,
        renderer: () => ({
          draw: (e) =>
            e.useMediaCoordinateSpace(({ context: e }) => {
              v.hidden ||
                (y.forEach((t, n) =>
                  R.draw(e, C?.i === n && S ? S : t, v.selected === n),
                ),
                S && !C && R.draw(e, S, !0));
            }),
        }),
      },
    ];
  (P.attachPrimitive({
    attached: (e) => {
      E = e.requestUpdate;
    },
    paneViews: () => oe,
  }),
    M.subscribeCrosshairMove((e) => {
      let t = Number(e.logical);
      s(e.point && _[t] ? _[t] : null);
    }));
  function z(e = {}) {
    ((v = { ...v, ...e, canUndo: b.length > 0, canRedo: x.length > 0 }),
      o(v),
      E());
  }
  function B(e, n = !0, r = -1) {
    (n && ((b = [...b.slice(-48), y]), (x = [])),
      (y = e),
      Je(t, e) || l(),
      z({ selected: r }));
  }
  function se() {
    ((w = null), (C = null), (S = null), (T = !1), (D = !1), (O = -1));
  }
  function ce(e, n) {
    if ((se(), e === `undo`)) b.length && (x.push(y), B(b.pop(), !1));
    else if (e === `redo`) x.length && (b.push(y), B(x.pop(), !1));
    else if (e === `clear` && !v.locked) B([]);
    else if (e === `delete` && !v.locked && v.selected >= 0)
      B(y.filter((e, t) => t !== v.selected));
    else if (e === `color`)
      (v.selected >= 0 &&
        !v.locked &&
        B(
          y.map((e, t) => (t === v.selected ? { ...e, color: n } : e)),
          !0,
          v.selected,
        ),
        z({ color: n }));
    else if (e === `magnet`) z({ magnet: !v.magnet });
    else if (e === `locked` || e === `hidden`)
      z({ [e]: !v[e], tool: `cross`, selected: -1 });
    else if (e === `tool`)
      z({ tool: n, selected: -1, hidden: n === `cross` ? v.hidden : !1 });
    else if (e === `fit`) ae();
    else if (e === `snapshot`) {
      let e = M.takeScreenshot(!0),
        n = e.getContext(`2d`);
      ((n.font = `bold ` + 16 * devicePixelRatio + `px Inter, sans-serif`),
        (n.fillStyle = u.text),
        n.fillText(
          t.replaceAll(`:`, ` · `),
          16 * devicePixelRatio,
          32 * devicePixelRatio,
        ));
      let r = document.createElement(`a`);
      ((r.download = t.replaceAll(`:`, `-`) + `.png`),
        (r.href = e.toDataURL()),
        r.click());
    }
    E();
  }
  function V(t) {
    let n = e.getBoundingClientRect();
    return { x: t.clientX - n.left, y: t.clientY - n.top };
  }
  function le(e) {
    (e.preventDefault(), e.stopPropagation());
  }
  function ue(t) {
    if (t.button !== 0 || !t.isPrimary || O !== -1) return;
    let n = V(t);
    if (!(n.x > L.width() || n.y > e.clientHeight - L.height())) {
      if (v.tool === `cross`) {
        let e = !v.locked && !v.hidden ? R.hit(n, y) : null;
        if ((z({ selected: e?.i ?? -1 }), !e)) return;
        ((C = { ...e, origin: n, orig: y[e.i] }),
          (S = { ...C.orig }),
          S.type === `brush` && (C.h = -1));
      } else {
        let e = R.price(n, v.magnet);
        if (v.tool === `text`) {
          le(t);
          let n = v.color;
          (ce(`tool`, `cross`),
            c((t) => {
              t && B([...y, { type: `text`, points: [e], text: t, color: n }]);
            }));
          return;
        }
        S
          ? ((T = !0), (S.points[1] = e))
          : (S = { type: v.tool, points: [e], color: v.color });
      }
      ((w = n),
        (O = t.pointerId),
        e.setPointerCapture(t.pointerId),
        le(t),
        E());
    }
  }
  function de(t) {
    let n = V(t);
    if (!S) {
      t.pointerType === `mouse` &&
        v.tool === `cross` &&
        e.classList.toggle(`target`, !!(!v.hidden && !v.locked && R.hit(n, y)));
      return;
    }
    if (O !== -1 && t.pointerId !== O) return;
    let r = R.price(n, v.magnet);
    (w && Math.hypot(n.x - w.x, n.y - w.y) > 4 && (D = !0),
      C
        ? C.h === -1
          ? (S.points = C.orig.points.map((e) => {
              let t = R.screen(e);
              return R.price({
                x: t.x + n.x - C.origin.x,
                y: t.y + n.y - C.origin.y,
              });
            }))
          : (S.points = C.orig.points.map((e, t) => (t === C.h ? r : e)))
        : S.type === `brush`
          ? S.points.length < 2e3 && S.points.push(r)
          : S.type === `level`
            ? (S.points[0] = r)
            : (S.points[1] = r),
      O !== -1 && le(t),
      E());
  }
  function H(t) {
    if (!S || O !== t.pointerId) return;
    if (
      (le(t),
      e.hasPointerCapture(t.pointerId) && e.releasePointerCapture(t.pointerId),
      (O = -1),
      C)
    ) {
      let e = C.i,
        t = S;
      (se(),
        fe(t, y[e])
          ? B(
              y.map((n, r) => (r === e ? t : n)),
              !0,
              e,
            )
          : E());
      return;
    }
    if (!T && !D && ![`level`, `brush`].includes(S.type)) {
      w = null;
      return;
    }
    S.type !== `brush` &&
      S.type !== `level` &&
      (S.points[1] = R.price(V(t), v.magnet));
    let n = S;
    (se(),
      (n.type !== `brush` || n.points.length > 1) && B([...y, n], !0, y.length),
      z({ tool: `cross` }));
  }
  function fe(e, t) {
    return JSON.stringify(e) !== JSON.stringify(t);
  }
  let U = () => {
      (se(), z({ tool: `cross`, selected: -1 }));
    },
    W = (e) => {
      document.querySelector(`dialog[open]`) ||
        /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName) ||
        (e.key === `Escape` && U(),
        (e.key === `Delete` || e.key === `Backspace`) && ce(`delete`),
        (e.metaKey || e.ctrlKey) &&
          e.key.toLowerCase() === `z` &&
          (e.preventDefault(), ce(e.shiftKey ? `redo` : `undo`)));
    };
  (e.addEventListener(`pointerdown`, ue, !0),
    e.addEventListener(`pointermove`, de, !0),
    e.addEventListener(`pointerup`, H, !0),
    e.addEventListener(`pointercancel`, U, !0));
  let pe = (e) => {
    (O !== -1 || v.tool !== `cross`) &&
      (e.preventDefault(), e.stopPropagation());
  };
  (e.addEventListener(`mousedown`, pe, !0),
    e.addEventListener(`touchstart`, pe, { capture: !0, passive: !1 }),
    window.addEventListener(`keydown`, W),
    z());
  function me(e) {
    if (e === u) return;
    let t = v.color === u.accent;
    ((u = e),
      M.applyOptions({
        layout: {
          background: { type: ni.Solid, color: u.canvas },
          textColor: u.axis,
        },
        grid: { horzLines: { color: u.grid }, vertLines: { color: u.grid } },
        rightPriceScale: { borderColor: u.grid },
        timeScale: { borderColor: u.grid },
        crosshair: {
          vertLine: { color: u.cross },
          horzLine: { color: u.cross },
        },
      }),
      a.style === `candle`
        ? P.applyOptions({
            upColor: u.up,
            downColor: u.down,
            wickUpColor: u.up,
            wickDownColor: u.down,
          })
        : a.style === `area`
          ? P.applyOptions({
              topColor: u.accent + `44`,
              bottomColor: u.accent + `00`,
              lineColor: u.accent,
            })
          : P.applyOptions({ color: u.accent }),
      ne.applyOptions({ color: u.ema }),
      F.applyOptions({ color: u.sma }),
      ee.setData(_.map(re)),
      t ? z({ color: e.accent }) : E());
  }
  return {
    update: ie,
    action: ce,
    fit: ae,
    recolor: me,
    dispose: () => {
      (window.removeEventListener(`keydown`, W),
        e.removeEventListener(`pointerdown`, ue, !0),
        e.removeEventListener(`pointermove`, de, !0),
        e.removeEventListener(`pointerup`, H, !0),
        e.removeEventListener(`pointercancel`, U, !0),
        e.removeEventListener(`mousedown`, pe, !0),
        e.removeEventListener(`touchstart`, pe, !0),
        M.remove());
    },
  };
}
var as = [
    `cross`,
    `trend`,
    `level`,
    `fib`,
    `rect`,
    `brush`,
    `text`,
    `measure`,
    `magnet`,
    `locked`,
    `hidden`,
    `clear`,
  ],
  os = { style: `candle`, grid: !0, zone: 7, volume: !0, sma: !1, ema: !1 },
  ss = [
    [`1D`, `15m`, 96],
    [`5D`, `1h`, 120],
    [`1M`, `4h`, 132],
    [`3M`, `1D`, 65],
    [`6M`, `1D`, 130],
    [`1Y`, `1D`, 260],
    [`All`, `1W`, 5e3],
  ];
function cs({ zone: e, onClick: t }) {
  let [n, r] = (0, l.useState)(``);
  return (
    (0, l.useEffect)(() => {
      function t() {
        r(new Date(Date.now() + e * 36e5).toISOString().slice(11, 19));
      }
      t();
      let n = setInterval(t, 1e3);
      return () => clearInterval(n);
    }, [e]),
    (0, q.jsxs)(`button`, {
      onClick: t,
      className: `clock`,
      title: `Change timezone`,
      children: [
        n,
        ` `,
        (0, q.jsxs)(`span`, { children: [`UTC`, e ? `+7` : ``] }),
      ],
    })
  );
}
function ls({
  theme: e,
  quote: t,
  feed: n,
  favorite: r,
  star: i,
  t: a,
  sym: o,
  tf: s,
  session: c,
  choose: u,
  setTF: d,
  full: f,
  expand: p,
  watch: m,
}) {
  let h = [
      a(`ទ្រនិច`, `Crosshair`),
      `Trend Line`,
      `Horizontal Line`,
      `Fibonacci Retracement`,
      a(`ចតុកោណ`, `Rectangle`),
      a(`ជក់`, `Brush`),
      a(`អក្សរ`, `Text`),
      a(`វាស់ចម្ងាយ`, `Measure`),
      a(`ឆក់ជាប់តម្លៃ`, `Magnet`),
      a(`ចាក់សោគំនូរ`, `Lock drawings`),
      a(`លាក់គំនូរ`, `Hide drawings`),
      a(`លុបគំនូរ`, `Remove drawings`),
    ],
    [_, v] = (0, l.useState)(os),
    [T, E] = (0, l.useState)(rs),
    [D, O] = (0, l.useState)(``),
    [k, A] = (0, l.useState)(`loading`),
    [j, M] = (0, l.useState)(null),
    [N, P] = (0, l.useState)(null),
    [ne, F] = (0, l.useState)(G[o][5]),
    [I, re] = (0, l.useState)(``),
    [L, ie] = (0, l.useState)(``),
    ae = (0, l.useRef)(e),
    ce = (0, l.useRef)(null),
    V = (0, l.useRef)(null),
    le = (0, l.useRef)(() => {}),
    ue = (0, l.useRef)(void 0);
  (0, l.useEffect)(() => {
    ((ae.current = e), V.current?.recolor(e));
  }, [e]);
  let de = (e) => {
      ((le.current = e), O(`text`));
    },
    H = () => O(``);
  ((0, l.useEffect)(() => {
    v(qe(`options`, os));
  }, []),
    (0, l.useEffect)(() => {
      let e = !1,
        t,
        n = 0,
        r = [],
        i = new AbortController();
      (M(null), P(null), A(`loading`), ie(``));
      function a(t, n, r) {
        if (!e) {
          if (!t.length) throw Error();
          (V.current
            ? V.current.update(t)
            : ((V.current = is(
                ce.current,
                (c ? `MT5` : `Demo`) + `:` + r + `:` + s,
                n,
                ze[s],
                t,
                _,
                E,
                P,
                de,
                () => O(`storage`),
                ae.current,
              )),
              ue.current && V.current.fit(ue.current)),
            M(t.at(-1)),
            ie(r),
            F(n),
            A(``));
        }
      }
      async function l() {
        if (!(e || !c))
          try {
            let u = r.length && n % 120 != 0 ? 5 : 1600,
              d = await Ue(
                c.token,
                `bars?symbol=` + o + `&period=` + s + `&count=` + u,
                AbortSignal.any([i.signal, AbortSignal.timeout(1e4)]),
              );
            if (e) return;
            if (!Array.isArray(d.bars) || !d.bars.length) throw Error();
            if (u === 5 && r.at(-1).time < d.bars[0].time) {
              ((n = 0), (t = setTimeout(l, 80)));
              return;
            }
            ((r =
              u === 5
                ? [
                    ...r.filter((e) => e.time < d.bars[0].time),
                    ...d.bars,
                  ].slice(-1600)
                : d.bars),
              a(r, d.digits, d.symbol),
              n++,
              (t = setTimeout(l, document.hidden ? 5e3 : 900)));
          } catch {
            e || (A(r.length ? `stale` : `missing`), (t = setTimeout(l, 5e3)));
          }
      }
      return (
        c ? l() : a(et(o, s), G[o][5], o),
        () => {
          ((e = !0),
            clearTimeout(t),
            i.abort(),
            V.current?.dispose(),
            (V.current = null));
        }
      );
    }, [c, o, s, _]),
    (0, l.useEffect)(() => {
      (re(``), (ue.current = void 0));
    }, [o, c]));
  let fe = (e) => {
      let t = { ..._, ...e };
      (v(t), Je(`options`, t));
    },
    U = (e, t) => V.current?.action(e, t),
    W = N || j,
    me = W && W.close >= W.open,
    he = (e, t, n = ``) => {
      ((ue.current = t), re(n), e === s ? V.current?.fit(t) : d(e));
    },
    ge = {
      rect: (0, q.jsx)(Oe, {}),
      brush: (0, q.jsx)(g, {}),
      text: (0, q.jsx)(Me, {}),
      measure: (0, q.jsx)(xe, {}),
      magnet: (0, q.jsx)(z, {}),
      locked: T.locked ? (0, q.jsx)(oe, {}) : (0, q.jsx)(R, {}),
      hidden: T.hidden ? (0, q.jsx)(ee, {}) : (0, q.jsx)(te, {}),
      clear: (0, q.jsx)(je, {}),
    };
  function _e(e) {
    if (e === `clear`) {
      if (T.locked) return;
      T.selected >= 0 ? U(`delete`) : O(`clear`);
    } else
      [`magnet`, `hidden`, `locked`].includes(e)
        ? U(e)
        : U(`tool`, T.tool === e ? `cross` : e);
  }
  let ye = [`1m`, `5m`, `15m`, `1h`, `4h`, `1D`];
  ye.includes(s) || ye.splice(3, 0, s);
  let Se = [
      [`candle`, a(`ទៀនតម្លៃ`, `Candles`), (0, q.jsx)(x, {}, `c`)],
      [`line`, a(`ខ្សែបន្ទាត់`, `Line`), (0, q.jsx)(S, {}, `l`)],
      [`area`, a(`ផ្ទៃ`, `Area`), (0, q.jsx)(b, {}, `a`)],
    ],
    we = t?.price ?? j?.close,
    Te = t?.digits ?? ne,
    De = t?.prev && we !== void 0 ? we - t.prev : void 0;
  return (0, q.jsxs)(`section`, {
    className: `workspace`,
    "aria-label": `Chart`,
    children: [
      (0, q.jsxs)(`div`, {
        className: `symbolbar`,
        children: [
          (0, q.jsxs)(`button`, {
            className: `pair`,
            onClick: () => u(`symbol`),
            title: `Choose symbol`,
            children: [
              (0, q.jsx)(Ge, { sym: o, large: !0 }),
              (0, q.jsxs)(`span`, {
                className: `pairtext`,
                title: G[o][0],
                children: [
                  (0, q.jsxs)(`strong`, {
                    children: [L || o, (0, q.jsx)(w, { size: 17 })],
                  }),
                  (0, q.jsx)(`small`, { children: G[o][0] }),
                ],
              }),
            ],
          }),
          (0, q.jsx)(`button`, {
            className: `ic pin ` + (r ? `favorite` : ``),
            "aria-pressed": r,
            title: r
              ? a(`ដកពីបញ្ជីតាមដាន`, `Remove from watchlist`)
              : a(`បន្ថែមទៅបញ្ជីតាមដាន`, `Add to watchlist`),
            onClick: i,
            children: (0, q.jsx)(ke, { fill: r ? `currentColor` : `none` }),
          }),
          (0, q.jsxs)(`div`, {
            className: `quoteHeadline`,
            children: [
              (0, q.jsx)(`strong`, { children: we == null ? `—` : K(we, Te) }),
              De !== void 0 &&
                t &&
                (0, q.jsxs)(`span`, {
                  className: De >= 0 ? `pos` : `neg`,
                  children: [
                    Ve(De, Te),
                    ` `,
                    (0, q.jsxs)(`b`, {
                      children: [`(`, Ve((De / t.prev) * 100), `%)`],
                    }),
                  ],
                }),
            ],
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          n,
          !f &&
            (0, q.jsx)(`button`, {
              className: `ic togglewatch`,
              title: `Watchlist`,
              onClick: m,
              children: (0, q.jsx)(pe, {}),
            }),
        ],
      }),
      (0, q.jsxs)(`div`, {
        className: `chartbar`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `times`,
            children: [
              ye.map((e) =>
                (0, q.jsx)(
                  `button`,
                  {
                    className: e === s ? `chosen` : `opt`,
                    onClick: () => he(e),
                    children: e,
                  },
                  e,
                ),
              ),
              (0, q.jsx)(`button`, {
                className: `ic tiny`,
                title: `Timeframes`,
                onClick: () => O(`time`),
                children: (0, q.jsx)(w, { size: 15 }),
              }),
            ],
          }),
          (0, q.jsx)(`i`, { className: `sep` }),
          (0, q.jsx)(`button`, {
            className: `ic`,
            title: `Chart type`,
            onClick: () => O(`style`),
            children: Se.find((e) => e[0] === _.style)?.[2],
          }),
          (0, q.jsxs)(`button`, {
            "aria-label": `Indicators`,
            className: `btn-flat indicators`,
            onClick: () => O(`ind`),
            title: `Indicators`,
            children: [
              (0, q.jsx)(Ke, { name: `fx` }),
              (0, q.jsx)(`span`, { children: `Indicators` }),
            ],
          }),
          (0, q.jsx)(`i`, { className: `sep not-sm` }),
          (0, q.jsxs)(`div`, {
            className: `edits`,
            children: [
              (0, q.jsx)(`button`, {
                title: `Undo`,
                className: `ic`,
                disabled: !T.canUndo,
                onClick: () => U(`undo`),
                children: (0, q.jsx)(Ne, {}),
              }),
              (0, q.jsx)(`button`, {
                title: `Redo`,
                className: `ic`,
                disabled: !T.canRedo,
                onClick: () => U(`redo`),
                children: (0, q.jsx)(ve, {}),
              }),
            ],
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          (0, q.jsx)(`button`, {
            title: `Chart settings`,
            className: `ic config`,
            onClick: () => O(`settings`),
            children: (0, q.jsx)(Ee, {}),
          }),
          (0, q.jsx)(`button`, {
            title: `Save PNG`,
            className: `ic snap`,
            onClick: () => U(`snapshot`),
            children: (0, q.jsx)(y, {}),
          }),
          (0, q.jsx)(`button`, {
            className: `ic`,
            title: f ? `Exit full screen` : `Full screen`,
            onClick: p,
            children: f ? (0, q.jsx)(se, {}) : (0, q.jsx)(B, {}),
          }),
        ],
      }),
      (0, q.jsxs)(`div`, {
        className: `chartframe`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `draw`,
            children: [
              as.map((e, t) =>
                (0, q.jsx)(
                  `div`,
                  {
                    className:
                      `tool ` +
                      ([`magnet`, `clear`, `rect`].includes(e)
                        ? `divided`
                        : ``),
                    children: (0, q.jsx)(`button`, {
                      className:
                        `ic ` + (T.tool === e || T[e] === !0 ? `chosen` : ``),
                      title:
                        e === `clear` && T.selected >= 0
                          ? `Delete selected`
                          : h[t],
                      "aria-label": h[t],
                      onClick: () => _e(e),
                      disabled: e === `clear` && T.locked,
                      children: ge[e] || (0, q.jsx)(Ke, { name: e }),
                    }),
                  },
                  e,
                ),
              ),
              (0, q.jsx)(`div`, {
                className: `tool color`,
                children: (0, q.jsx)(`button`, {
                  className: `ic`,
                  "aria-label": `Color`,
                  title: `Color`,
                  onClick: () => O(`color`),
                  children: (0, q.jsx)(`i`, { style: { background: T.color } }),
                }),
              }),
              (0, q.jsx)(`div`, {
                className: `tool undoMobile`,
                children: (0, q.jsx)(`button`, {
                  title: `Undo`,
                  className: `ic`,
                  disabled: !T.canUndo,
                  onClick: () => U(`undo`),
                  children: (0, q.jsx)(Ne, {}),
                }),
              }),
              (0, q.jsx)(`div`, {
                className: `tool undoMobile`,
                children: (0, q.jsx)(`button`, {
                  title: `Redo`,
                  className: `ic`,
                  disabled: !T.canRedo,
                  onClick: () => U(`redo`),
                  children: (0, q.jsx)(ve, {}),
                }),
              }),
            ],
          }),
          (0, q.jsxs)(`div`, {
            className: `plotcol`,
            children: [
              (0, q.jsxs)(`div`, {
                className: `plotarea`,
                children: [
                  (0, q.jsx)(`div`, {
                    className: `plot ` + (T.tool === `cross` ? `` : `marking`),
                    ref: ce,
                  }),
                  W &&
                    (0, q.jsxs)(`div`, {
                      className: `legend`,
                      children: [
                        (0, q.jsxs)(`div`, {
                          className: `ohlc ` + (me ? `pos` : `neg`),
                          children: [
                            [`open`, `high`, `low`, `close`].map((e, t) =>
                              (0, q.jsxs)(
                                `span`,
                                {
                                  children: [
                                    (0, q.jsx)(`em`, { children: `OHLC`[t] }),
                                    K(W[e], ne),
                                  ],
                                },
                                e,
                              ),
                            ),
                            (0, q.jsxs)(`span`, {
                              className: `candlechange`,
                              children: [
                                W.close > W.open ? `+` : ``,
                                K(W.close - W.open, ne),
                                ` (`,
                                K((W.close / W.open - 1) * 100, 2),
                                `%)`,
                              ],
                            }),
                          ],
                        }),
                        (0, q.jsxs)(`div`, {
                          className: `legends`,
                          children: [
                            _.volume &&
                              (0, q.jsxs)(`span`, {
                                children: [
                                  `Vol `,
                                  (0, q.jsx)(`b`, {
                                    className: me ? `pos` : `neg`,
                                    children: K(W.volume, 0),
                                  }),
                                ],
                              }),
                            _.ema &&
                              (0, q.jsx)(`span`, {
                                style: { color: e.ema },
                                children: `EMA 20`,
                              }),
                            _.sma &&
                              (0, q.jsx)(`span`, {
                                style: { color: e.sma },
                                children: `SMA 50`,
                              }),
                          ],
                        }),
                      ],
                    }),
                  k &&
                    (0, q.jsx)(`div`, {
                      className: `loading ` + k,
                      children:
                        k === `loading`
                          ? a(`កំពុងទាញទិន្នន័យ…`, `Loading…`)
                          : (0, q.jsxs)(q.Fragment, {
                              children: [
                                (0, q.jsx)(Le, {}),
                                k === `stale`
                                  ? a(
                                      `ទិន្នន័យចាស់ · កំពុងភ្ជាប់ឡើងវិញ`,
                                      `Stale data · Reconnecting`,
                                    )
                                  : a(
                                      `មិនអាចទាញទិន្នន័យបាន។ ពិនិត្យ MT5 Market Watch ឬជ្រើសរើសគូផ្សេង។`,
                                      `No bars available. Check MT5 Market Watch or select another symbol.`,
                                    ),
                              ],
                            }),
                    }),
                  T.tool !== `cross` &&
                    (0, q.jsxs)(`button`, {
                      className: `toolhint`,
                      onClick: () => U(`tool`, `cross`),
                      children: [h[as.indexOf(T.tool)], `　×`],
                    }),
                ],
              }),
              (0, q.jsxs)(`div`, {
                className: `chartfoot`,
                children: [
                  ss.map(([e, t, n]) =>
                    (0, q.jsx)(
                      `button`,
                      {
                        className: I === e ? `gold` : ``,
                        onClick: () => he(t, n, e),
                        children: e,
                      },
                      e,
                    ),
                  ),
                  (0, q.jsx)(`button`, {
                    title: `Reset scale`,
                    className: `ic`,
                    onClick: () => he(s),
                    children: (0, q.jsx)(be, { size: 16 }),
                  }),
                  (0, q.jsx)(`div`, { className: `grow` }),
                  (0, q.jsx)(cs, {
                    zone: _.zone,
                    onClick: () => O(`settings`),
                  }),
                  (0, q.jsx)(`button`, {
                    title: `Settings`,
                    className: `ic footset`,
                    onClick: () => O(`settings`),
                    children: (0, q.jsx)(Ce, { size: 17 }),
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      D === `ind` &&
        (0, q.jsxs)(J, {
          title: a(`សូចនាករ`, `Indicators`),
          close: H,
          children: [
            [
              [`volume`, `Volume`],
              [`ema`, `Exponential Moving Average · 20`],
              [`sma`, `Simple Moving Average · 50`],
            ].map(([e, t]) =>
              (0, q.jsxs)(
                `label`,
                {
                  className: `check`,
                  children: [
                    t,
                    (0, q.jsx)(`input`, {
                      type: `checkbox`,
                      checked: _[e],
                      onChange: () => fe({ [e]: !_[e] }),
                    }),
                  ],
                },
                e,
              ),
            ),
            (0, q.jsx)(`p`, {
              className: `muted`,
              children: a(
                `សូចនាករផ្ទាល់ខ្លួនរបស់អ្នកនឹងបន្ថែមនៅដំណាក់កាលក្រោយ។`,
                `Your custom indicator is planned for a later phase.`,
              ),
            }),
          ],
        }),
      D === `time` &&
        (0, q.jsx)(J, {
          title: `Timeframe`,
          close: H,
          children: (0, q.jsx)(`div`, {
            className: `choices`,
            children: Object.keys(ze).map((e) =>
              (0, q.jsx)(
                `button`,
                {
                  className: e === s ? `chosen` : ``,
                  onClick: () => {
                    (H(), he(e));
                  },
                  children: e,
                },
                e,
              ),
            ),
          }),
        }),
      D === `style` &&
        (0, q.jsx)(J, {
          title: a(`ប្រភេទក្រាហ្វ`, `Chart type`),
          close: H,
          children: Se.map(([e, t, n]) =>
            (0, q.jsxs)(
              `button`,
              {
                className: `option`,
                onClick: () => {
                  (fe({ style: e }), H());
                },
                children: [n, t, _.style === e && (0, q.jsx)(C, {})],
              },
              e,
            ),
          ),
        }),
      D === `settings` &&
        (0, q.jsxs)(J, {
          title: a(`ការកំណត់ក្រាហ្វ`, `Chart settings`),
          close: H,
          children: [
            (0, q.jsxs)(`label`, {
              className: `check`,
              children: [
                a(`បន្ទាត់ក្រឡា`, `Grid lines`),
                (0, q.jsx)(`input`, {
                  type: `checkbox`,
                  checked: _.grid,
                  onChange: () => fe({ grid: !_.grid }),
                }),
              ],
            }),
            (0, q.jsxs)(`label`, {
              className: `field`,
              children: [
                a(`តំបន់ពេលវេលា`, `Chart timezone`),
                (0, q.jsxs)(`select`, {
                  value: _.zone,
                  onChange: (e) => fe({ zone: +e.target.value }),
                  children: [
                    (0, q.jsx)(`option`, {
                      value: `7`,
                      children: `Phnom Penh (UTC+7)`,
                    }),
                    (0, q.jsx)(`option`, { value: `0`, children: `UTC` }),
                  ],
                }),
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => U(`snapshot`),
              children: [(0, q.jsx)(y, { size: 18 }), ` Save PNG`],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => {
                (he(s), H());
              },
              children: [(0, q.jsx)(be, { size: 18 }), ` Reset view`],
            }),
            (0, q.jsx)(`p`, {
              className: `muted`,
              children: a(
                `គំនូរត្រូវបានរក្សាទុកក្នុង Browser នេះ តាមប្រភពទិន្នន័យ គូរូបិយប័ណ្ណ និង Timeframe។`,
                `Drawings are saved on this browser by feed, symbol and timeframe.`,
              ),
            }),
            (0, q.jsxs)(`small`, {
              children: [
                `TradingView Lightweight Charts™ © 2025–2026 `,
                (0, q.jsx)(`a`, {
                  target: `_blank`,
                  rel: `noopener`,
                  href: `https://www.tradingview.com/`,
                  children: `TradingView, Inc.`,
                }),
                ` · `,
                (0, q.jsx)(`a`, {
                  href: `/lightweight-license.txt`,
                  target: `_blank`,
                  children: `Apache 2.0`,
                }),
              ],
            }),
          ],
        }),
      D === `color` &&
        (0, q.jsx)(J, {
          title: a(`ពណ៌គំនូរ`, `Drawing color`),
          close: H,
          children: (0, q.jsx)(`div`, {
            className: `choices colors`,
            children: [
              e.accent,
              `#e8a221`,
              `#099575`,
              `#ec4759`,
              e.text,
              `#865ce0`,
            ].map((e) =>
              (0, q.jsx)(
                `button`,
                {
                  "aria-label": e,
                  style: { background: e, color: at(e) },
                  onClick: () => {
                    (U(`color`, e), H());
                  },
                  children: T.color === e && (0, q.jsx)(C, {}),
                },
                e,
              ),
            ),
          }),
        }),
      D === `clear` &&
        (0, q.jsx)(J, {
          title: a(
            `លុបគំនូរទាំងអស់លើក្រាហ្វនេះ?`,
            `Clear all drawings on this chart?`,
          ),
          close: H,
          children: (0, q.jsx)(`button`, {
            className: `primary`,
            onClick: () => {
              (U(`clear`), H());
            },
            children: a(`លុបគំនូរ`, `Clear drawings`),
          }),
        }),
      D === `text` &&
        (0, q.jsx)(J, {
          title: a(`បញ្ចូលអក្សរ`, `Add text`),
          close: H,
          children: (0, q.jsxs)(`form`, {
            onSubmit: (e) => {
              (e.preventDefault(),
                le.current(
                  String(new FormData(e.currentTarget).get(`txt`)).trim(),
                ),
                H());
            },
            children: [
              (0, q.jsx)(`input`, {
                required: !0,
                name: `txt`,
                maxLength: 90,
                autoFocus: !0,
              }),
              (0, q.jsx)(`button`, {
                className: `primary`,
                children: a(`បន្ថែម`, `Add`),
              }),
            ],
          }),
        }),
      D === `storage` &&
        (0, q.jsx)(J, {
          title: `Storage`,
          close: H,
          children: a(
            `មិនអាចរក្សាគំនូរក្នុង Browser នេះបានទេ។`,
            `Browser storage unavailable. Drawings are temporary.`,
          ),
        }),
    ],
  });
}
function us({
  t: e,
  sym: t,
  symbols: n,
  setSymbols: r,
  select: i,
  manage: a,
  close: o,
}) {
  let [s, c] = (0, l.useState)(``),
    u = Object.keys(G).filter((e) =>
      [e, G[e][0]]
        .join(` `)
        .toLowerCase()
        .includes(s.toLowerCase().trim().replaceAll(`/`, ``)),
    );
  return (0, q.jsxs)(J, {
    title: a
      ? e(`កែបញ្ជីតាមដាន`, `Edit watchlist`)
      : e(`ស្វែងរកគូរូបិយប័ណ្ណ`, `Find symbol`),
    close: o,
    children: [
      (0, q.jsxs)(`div`, {
        className: `finder`,
        children: [
          (0, q.jsx)(Se, { size: 18 }),
          (0, q.jsx)(`input`, {
            type: `search`,
            autoFocus: !0,
            placeholder: e(`ស្វែងរក…`, `Search…`),
            value: s,
            onChange: (e) => c(e.target.value),
          }),
        ],
      }),
      (0, q.jsxs)(`div`, {
        className: `picklist`,
        children: [
          u.map((e) => {
            let s = n.includes(e),
              c = () => r(s ? n.filter((t) => t !== e) : n.concat(e));
            return (0, q.jsxs)(
              `div`,
              {
                className: `pickrow ` + (t === e ? `active` : ``),
                children: [
                  (0, q.jsxs)(`button`, {
                    className: `pickasset`,
                    onClick: a
                      ? c
                      : () => {
                          (i(e), o());
                        },
                    children: [
                      (0, q.jsx)(Ge, { sym: e }),
                      (0, q.jsxs)(`span`, {
                        children: [
                          e,
                          (0, q.jsx)(`small`, { children: G[e][0] }),
                        ],
                      }),
                    ],
                  }),
                  (0, q.jsx)(`button`, {
                    title: s ? `Remove from watchlist` : `Add to watchlist`,
                    className: `ic ` + (s ? `gold` : ``),
                    onClick: c,
                    children: (0, q.jsx)(ke, {
                      fill: s ? `currentColor` : `none`,
                    }),
                  }),
                ],
              },
              e,
            );
          }),
          !u.length &&
            (0, q.jsx)(`p`, {
              className: `muted`,
              children: e(`រកមិនឃើញ`, `No matches`),
            }),
        ],
      }),
      a &&
        (0, q.jsx)(`button`, {
          className: `primary`,
          onClick: o,
          children: e(`រួចរាល់`, `Done`),
        }),
    ],
  });
}
function ds({ data: e, mini: t = !1 }) {
  let n = t ? e.slice(-24) : e,
    r = Math.min(...n),
    i = Math.max(...n) - r || 1,
    a = n
      .map((e, t) => [
        ((t * 260) / Math.max(n.length - 1, 1)).toFixed(2),
        (70 - (64 * (e - r)) / i).toFixed(2),
      ])
      .map(([e, t], n) => (n ? `L` : `M`) + e + ` ` + t)
      .join(` `);
  return (0, q.jsxs)(`svg`, {
    className: t ? `mini` : `spark`,
    width: `100%`,
    viewBox: `0 0 260 82`,
    preserveAspectRatio: `none`,
    "aria-hidden": `true`,
    children: [
      !t &&
        (0, q.jsxs)(q.Fragment, {
          children: [
            (0, q.jsx)(`defs`, {
              children: (0, q.jsxs)(`linearGradient`, {
                id: `spark`,
                x1: `0`,
                y1: `0`,
                x2: `0`,
                y2: `1`,
                children: [
                  (0, q.jsx)(`stop`, {
                    stopColor: `currentColor`,
                    stopOpacity: `.26`,
                  }),
                  (0, q.jsx)(`stop`, {
                    offset: `1`,
                    stopColor: `currentColor`,
                    stopOpacity: `.015`,
                  }),
                ],
              }),
            }),
            (0, q.jsx)(`path`, { d: a + ` V82 H0 Z`, fill: `url(#spark)` }),
          ],
        }),
      (0, q.jsx)(`path`, {
        d: a,
        fill: `none`,
        stroke: `currentColor`,
        strokeWidth: t ? 1.55 : 2.1,
        strokeLinejoin: `round`,
        strokeLinecap: `round`,
        vectorEffect: `non-scaling-stroke`,
      }),
    ],
  });
}
function fs(e, t, n, r) {
  let i = (0, l.useMemo)(() => tt(), []),
    [a, o] = (0, l.useState)({}),
    [s, c] = (0, l.useState)(!1),
    u = n ? a : i;
  return (
    (0, l.useEffect)(() => {
      if ((o({}), c(!1), !n || !r)) return;
      let i = !1,
        a,
        s = async () => {
          try {
            let r = await Ue(
              n.token,
              `quotes?symbols=` + [...new Set([e, ...t])].join(`,`),
            );
            if (i) return;
            (o(r), c(!1));
          } catch {
            i || (c(!0), o({}));
          }
          i || (a = setTimeout(s, document.hidden ? 12e3 : 3500));
        };
      return (
        s(),
        () => {
          ((i = !0), clearTimeout(a));
        }
      );
    }, [n, t, e, r]),
    { quotes: u, problem: s }
  );
}
function ps({
  sym: e,
  symbols: t,
  t: n,
  quotes: r,
  problem: i,
  select: a,
  manage: o,
  hide: s,
}) {
  let [c, u] = (0, l.useState)(0),
    [d, f] = (0, l.useState)(64),
    p = r[e],
    m = (e) => (r[e]?.prev ? (r[e].price / r[e].prev - 1) * 100 : 0);
  return (0, q.jsxs)(`aside`, {
    className: `watch`,
    children: [
      (0, q.jsxs)(`section`, {
        className: `watchcard`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `watchhead`,
            children: [
              (0, q.jsx)(`h2`, { children: n(`បញ្ជីតាមដាន`, `Watchlist`) }),
              (0, q.jsx)(`div`, { className: `grow` }),
              (0, q.jsx)(`button`, {
                className: `ic`,
                title: `Edit watchlist`,
                onClick: o,
                children: (0, q.jsx)(_e, {}),
              }),
              (0, q.jsx)(`button`, {
                className: `ic`,
                title: `Hide watchlist`,
                onClick: s,
                children: (0, q.jsx)(W, {}),
              }),
            ],
          }),
          (0, q.jsxs)(`div`, {
            className: `wlrow wlhead`,
            children: [
              (0, q.jsx)(`span`, { children: `Symbol` }),
              (0, q.jsx)(`span`, { className: `trendtitle`, children: `24h` }),
              (0, q.jsx)(`span`, { children: `Last` }),
              (0, q.jsxs)(`button`, {
                title: `Sort by change`,
                onClick: () => u(c === 0 ? 1 : c === 1 ? -1 : 0),
                children: [`Chg% `, (0, q.jsx)(D, { size: 13 })],
              }),
            ],
          }),
          (0, q.jsxs)(`div`, {
            className: `watchscroll`,
            children: [
              i &&
                (0, q.jsxs)(`p`, {
                  className: `muted`,
                  children: [`MT5 · `, n(`ផ្តាច់ការភ្ជាប់`, `Offline`)],
                }),
              (c ? [...t].sort((e, t) => c * (m(t) - m(e))) : t).map((t) =>
                (0, q.jsxs)(
                  `button`,
                  {
                    onClick: () => a(t),
                    className: `wlrow ticker ` + (t === e ? `active` : ``),
                    children: [
                      (0, q.jsxs)(`span`, {
                        className: `tickername`,
                        children: [(0, q.jsx)(Ge, { sym: t }), t],
                      }),
                      (0, q.jsx)(`span`, {
                        className: `trend ` + (m(t) >= 0 ? `pos` : `neg`),
                        children:
                          r[t]?.history?.length > 1 &&
                          (0, q.jsx)(ds, { data: r[t].history, mini: !0 }),
                      }),
                      (0, q.jsx)(`span`, {
                        children: r[t] ? K(r[t].price, r[t].digits) : `—`,
                      }),
                      (0, q.jsx)(`span`, {
                        className: `change ` + (m(t) >= 0 ? `pos` : `neg`),
                        children: r[t]?.prev ? Ve(m(t)) + `%` : `—`,
                      }),
                    ],
                  },
                  t,
                ),
              ),
              !t.length &&
                (0, q.jsxs)(`button`, {
                  onClick: o,
                  className: `option`,
                  children: [
                    (0, q.jsx)(_e, { size: 18 }),
                    n(`បញ្ចូលគូរូបិយប័ណ្ណ`, `Add symbols`),
                  ],
                }),
            ],
          }),
        ],
      }),
      (0, q.jsxs)(`section`, {
        className: `quote`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `instrument`,
            children: [
              (0, q.jsx)(`h2`, { children: p?.brokerSymbol || e }),
              (0, q.jsx)(`div`, { className: `grow` }),
              p?.history?.length > 1 &&
                (0, q.jsx)(`div`, {
                  className: `chartPeriods`,
                  children: [24, 64].map((e) =>
                    (0, q.jsxs)(
                      `button`,
                      {
                        "aria-pressed": e === d,
                        onClick: () => f(e),
                        title: e + ` hourly bars`,
                        children: [e, `H`],
                      },
                      e,
                    ),
                  ),
                }),
            ],
          }),
          p
            ? (0, q.jsxs)(q.Fragment, {
                children: [
                  (0, q.jsx)(`div`, {
                    className: `summaryname`,
                    children: G[e][0],
                  }),
                  p.history?.length > 1 &&
                    (0, q.jsx)(ds, { data: p.history.slice(-d) }),
                  (0, q.jsxs)(`div`, {
                    className: `marketstats`,
                    children: [
                      (0, q.jsxs)(`div`, {
                        children: [
                          (0, q.jsx)(`span`, {
                            children: n(`តម្លៃបើក`, `Open`),
                          }),
                          (0, q.jsx)(`b`, { children: K(p.open, p.digits) }),
                        ],
                      }),
                      (0, q.jsxs)(`div`, {
                        children: [
                          (0, q.jsx)(`span`, {
                            children: n(`តម្លៃបិទមុន`, `Prev. close`),
                          }),
                          (0, q.jsx)(`b`, {
                            children: p.prev ? K(p.prev, p.digits) : `—`,
                          }),
                        ],
                      }),
                    ],
                  }),
                  (0, q.jsxs)(`div`, {
                    className: `range`,
                    children: [
                      (0, q.jsxs)(`div`, {
                        className: `rangetop`,
                        children: [
                          (0, q.jsx)(`span`, { children: `Low` }),
                          n(`ចន្លោះតម្លៃប្រចាំថ្ងៃ`, `Day range`),
                          (0, q.jsx)(`span`, { children: `High` }),
                        ],
                      }),
                      (0, q.jsx)(`div`, {
                        className: `scale`,
                        children: (0, q.jsx)(`i`, {
                          style: {
                            left:
                              Math.min(
                                100,
                                Math.max(
                                  0,
                                  ((p.price - p.low) / (p.high - p.low || 1)) *
                                    100,
                                ),
                              ) + `%`,
                          },
                        }),
                      }),
                      (0, q.jsxs)(`div`, {
                        className: `rangeval`,
                        children: [
                          (0, q.jsx)(`span`, { children: K(p.low, p.digits) }),
                          (0, q.jsx)(`span`, { children: K(p.high, p.digits) }),
                        ],
                      }),
                    ],
                  }),
                ],
              })
            : (0, q.jsx)(`p`, {
                className: `muted`,
                children: n(`មិនមានតម្លៃពី MT5`, `No quote from MT5`),
              }),
        ],
      }),
    ],
  });
}
function ms({
  sym: e,
  tf: t,
  t: n,
  choose: r,
  full: i,
  expand: a,
  theme: o,
  feed: s,
}) {
  let c = ([`BTCUSD`, `ETHUSD`].includes(e) ? `COINBASE:` : `OANDA:`) + e,
    l = `https://www.tradingview.com/chart/?symbol=` + encodeURIComponent(c),
    u = JSON.stringify({
      autosize: !0,
      symbol: c,
      interval:
        { "1h": `60`, "4h": `240`, "1D": `D`, "1W": `W` }[t] ||
        t.replace(`m`, ``),
      timezone: `Asia/Bangkok`,
      theme: o.dark ? `dark` : `light`,
      style: `1`,
      locale: `en`,
      backgroundColor: o.canvas,
      allow_symbol_change: !0,
      hide_side_toolbar: !1,
      hide_top_toolbar: !1,
      save_image: !0,
      calendar: !1,
      hide_volume: !1,
      withdateranges: !0,
      width: `100%`,
      height: `100%`,
      utm_source: location.hostname,
      utm_medium: `widget_new`,
      utm_campaign: `advanced-chart`,
    }),
    d =
      `https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#` +
      encodeURIComponent(u);
  return (0, q.jsxs)(`div`, {
    className: `tv`,
    children: [
      (0, q.jsxs)(`div`, {
        className: `chartbar`,
        children: [
          (0, q.jsxs)(`button`, {
            className: `btn-flat`,
            onClick: r,
            children: [e, ` `, (0, q.jsx)(w, { size: 16 })],
          }),
          (0, q.jsx)(`small`, {
            children: n(
              `ទិន្នន័យ TradingView អាចយឺត ឬមិនមានសម្រាប់គូខ្លះ។`,
              `TradingView data may be delayed or unavailable.`,
            ),
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          s,
          (0, q.jsx)(`a`, {
            href: l,
            target: `_blank`,
            rel: `noopener noreferrer`,
            className: `ic`,
            title: `Open on TradingView`,
            children: (0, q.jsx)(P, { size: 18 }),
          }),
          (0, q.jsx)(`button`, {
            title: `Full screen`,
            className: `ic`,
            onClick: a,
            children: i ? (0, q.jsx)(se, {}) : (0, q.jsx)(B, {}),
          }),
        ],
      }),
      (0, q.jsx)(
        `iframe`,
        {
          sandbox: `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads`,
          src: d,
          referrerPolicy: `origin`,
          title: `TradingView Advanced Chart`,
          allowFullScreen: !0,
        },
        d,
      ),
      (0, q.jsxs)(`a`, {
        href: l,
        className: `tvlink`,
        target: `_blank`,
        rel: `noopener nofollow`,
        children: [e, ` chart by TradingView`],
      }),
    ],
  });
}
var hs = (e) => String(e).padStart(2, `0`),
  gs = (e) => e.slice(0, 7);
function _s({
  t: e,
  session: t,
  items: n,
  add: r,
  edit: i,
  remove: a,
  connect: o,
}) {
  let s = He(),
    [c, u] = (0, l.useState)(gs(s)),
    [d, f] = (0, l.useState)(``),
    [p, m] = (0, l.useState)(`USD`),
    [h, g] = (0, l.useState)([]),
    [_, y] = (0, l.useState)(``),
    [b, x] = (0, l.useState)(0),
    [S, C] = (0, l.useState)(0),
    [w, D] = (0, l.useState)(t ? `mt5` : `manual`),
    O = !!t && w === `mt5`,
    k = O ? t.currency : p,
    [A, j] = c.split(`-`).map(Number),
    M = new Date(Date.UTC(A, j, 0)).getUTCDate(),
    N = (new Date(Date.UTC(A, j - 1, 1)).getUTCDay() + 6) % 7,
    P = (e) => u(new Date(Date.UTC(A, j + e - 1, 1)).toISOString().slice(0, 7)),
    ee =
      e(
        `មករា កុម្ភៈ មីនា មេសា ឧសភា មិថុនា កក្កដា សីហា កញ្ញា តុលា វិច្ឆិកា ធ្នូ`,
        `January February March April May June July August September October November December`,
      ).split(` `)[j - 1] +
      ` ` +
      A;
  ((0, l.useEffect)(() => {
    (D(t ? `mt5` : `manual`), g([]), f(``));
  }, [t]),
    (0, l.useEffect)(() => {
      if (!O) {
        y(``);
        return;
      }
      let e = !1,
        n;
      (g([]), y(`loading`), C(0));
      async function r() {
        try {
          let n = await Ue(t.token, `deals?month=` + c);
          if (e) return;
          if (!Array.isArray(n.deals)) throw Error();
          (g(n.deals), y(``), C(Date.now()));
        } catch {
          e || y(`error`);
        }
        e || (n = setTimeout(r, 3e4));
      }
      return (
        r(),
        () => {
          ((e = !0), clearTimeout(n));
        }
      );
    }, [O, t, c, b]));
  let te = (O ? h : n.filter((e) => e.currency === k)).filter((e) =>
      e.date?.startsWith(c + `-`),
    ),
    ne = We(te),
    F = Object.values(ne),
    re = F.reduce((e, t) => e + Math.round(t * 1e6), 0) / 1e6,
    L = (e) => (e > 0 ? `pos` : e < 0 ? `neg` : ``),
    ie = O && !!_ && !S,
    ae = te.filter((e) => e.date === d);
  return (0, q.jsxs)(q.Fragment, {
    children: [
      (0, q.jsxs)(`div`, {
        className: `sectionbar`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `mode`,
            children: [
              (0, q.jsxs)(`button`, {
                className: O ? `` : `chosen`,
                onClick: () => D(`manual`),
                children: [
                  (0, q.jsx)(de, { size: 16 }),
                  e(`កត់ដោយដៃ`, `Manual`),
                ],
              }),
              (0, q.jsxs)(`button`, {
                onClick: () => (t ? D(`mt5`) : o()),
                className: O ? `chosen` : ``,
                children: [
                  (0, q.jsx)(ge, { size: 16 }),
                  ` `,
                  t ? t.account : `MT5`,
                ],
              }),
            ],
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          O
            ? (0, q.jsxs)(`button`, {
                className: `outline`,
                onClick: () => x((e) => e + 1),
                children: [
                  (0, q.jsx)(ye, { size: 17 }),
                  e(`ធ្វើបច្ចុប្បន្នភាព`, `Refresh`),
                ],
              })
            : (0, q.jsxs)(q.Fragment, {
                children: [
                  (0, q.jsxs)(`select`, {
                    className: `cur`,
                    "aria-label": `Currency`,
                    onChange: (e) => m(e.target.value),
                    value: p,
                    children: [
                      (0, q.jsx)(`option`, { value: `USD`, children: `USD` }),
                      (0, q.jsx)(`option`, { value: `USC`, children: `USC` }),
                    ],
                  }),
                  (0, q.jsxs)(`button`, {
                    className: `primary`,
                    onClick: () => r(c === gs(s) ? s : c + `-01`, p),
                    children: [
                      (0, q.jsx)(_e, { size: 18 }),
                      e(`បន្ថែម P&L`, `Add P&L`),
                    ],
                  }),
                ],
              }),
        ],
      }),
      O &&
        (0, q.jsxs)(`p`, {
          className: `muted sync ` + (_ === `error` ? `neg` : ``),
          children: [
            _ === `error`
              ? e(
                  `មិនអាចទាញទិន្នន័យបាន។ សូមពិនិត្យ Bridge។`,
                  `Sync failed. Check the bridge.`,
                )
              : _ === `loading`
                ? e(`កំពុងទាញទិន្នន័យ…`, `Syncing…`)
                : e(`បានធ្វើបច្ចុប្បន្នភាព`, `Last synced`) +
                  ` ` +
                  new Date(S).toLocaleTimeString(`en-GB`, {
                    timeZone: `Asia/Phnom_Penh`,
                  }),
            ` · UTC+7`,
          ],
        }),
      (0, q.jsx)(`div`, {
        className: `stats`,
        children: [
          [e(`ចំណេញខាតប្រចាំខែ`, `Monthly net P&L`), Ve(re) + ` ` + k, L(re)],
          [O ? e(`ប្រតិបត្តិការ`, `Deals`) : e(`កំណត់ត្រា`, `Entries`), te.length, ``],
          [e(`ថ្ងៃចំណេញ`, `Winning days`), F.filter((e) => e > 0).length, `pos`],
          [e(`ថ្ងៃខាត`, `Losing days`), F.filter((e) => e < 0).length, `neg`],
        ].map(([e, t, n]) =>
          (0, q.jsxs)(
            `div`,
            {
              children: [
                (0, q.jsx)(`small`, { children: e }),
                (0, q.jsx)(`b`, {
                  className: String(n),
                  children: ie ? `—` : t,
                }),
              ],
            },
            e,
          ),
        ),
      }),
      (0, q.jsxs)(`section`, {
        className: `cal`,
        children: [
          (0, q.jsxs)(`div`, {
            className: `calbar`,
            children: [
              (0, q.jsx)(v, { size: 21, className: `gold` }),
              (0, q.jsx)(`h2`, { children: ee }),
              (0, q.jsx)(`div`, { className: `grow` }),
              (0, q.jsx)(`button`, {
                className: `ic`,
                "aria-label": `Previous month`,
                onClick: () => P(-1),
                children: (0, q.jsx)(T, {}),
              }),
              (0, q.jsx)(`button`, {
                className: `today`,
                onClick: () => u(gs(s)),
                children: e(`ថ្ងៃនេះ`, `Today`),
              }),
              (0, q.jsx)(`button`, {
                className: `ic`,
                "aria-label": `Next month`,
                onClick: () => P(1),
                children: (0, q.jsx)(E, {}),
              }),
            ],
          }),
          (0, q.jsxs)(`div`, {
            className: `monthgrid`,
            children: [
              e(
                `ចន្ទ អង្គារ ពុធ ព្រហ. សុក្រ សៅរ៍ អាទិត្យ`,
                `Mon Tue Wed Thu Fri Sat Sun`,
              )
                .split(` `)
                .map((e) =>
                  (0, q.jsx)(`div`, { className: `dow`, children: e }, e),
                ),
              Array.from({ length: Math.ceil((N + M) / 7) * 7 }, (e, t) => {
                let n = t - N + 1,
                  r = c + `-` + hs(n),
                  i = ne[r];
                return n < 1 || n > M
                  ? (0, q.jsx)(`div`, { className: `blank` }, t)
                  : (0, q.jsxs)(
                      `button`,
                      {
                        "aria-label": r + (i == null ? `` : ` ` + Ve(i)),
                        className:
                          `day ` +
                          (r === s ? `current ` : ``) +
                          (i > 0 ? `win` : i < 0 ? `loss` : ``),
                        onClick: () => f(r),
                        children: [
                          (0, q.jsx)(`span`, { children: n }),
                          i != null &&
                            (0, q.jsx)(`b`, {
                              className: L(i),
                              children: Ve(i),
                            }),
                        ],
                      },
                      t,
                    );
              }),
            ],
          }),
        ],
      }),
      (0, q.jsxs)(`div`, {
        className: `footnote`,
        children: [
          (0, q.jsx)(I, { size: 17 }),
          (0, q.jsxs)(`span`, {
            children: [
              O
                ? e(
                    `គិតតាមថ្ងៃកត់ត្រា UTC+7។ បូក Profit, Commission, Swap និង Fee លើប្រតិបត្តិការទិញលក់ និងកម្រៃជើងសាដែលកត់ដាច់ដោយឡែក។ មិនរាប់ការដាក់ប្រាក់ ដកប្រាក់ ឬ Floating P&L។`,
                    `UTC+7 posting date. Includes booked profit, commission, swap and fees on trades plus separate commission deals. Excludes deposits, withdrawals and floating P&L.`,
                  )
                : e(
                    `ចុចលើថ្ងៃណាមួយដើម្បីមើល ឬបញ្ចូលចំណេញខាតសុទ្ធ។ កំណត់ត្រាដោយដៃ និងទិន្នន័យ MT5 ត្រូវបានគណនាដាច់ដោយឡែក។`,
                    `Choose a day to inspect or add net P&L. Manual entries and MT5 deals are calculated separately.`,
                  ),
              ` `,
              k === `USC` && `100 USC = 1 USD.`,
            ],
          }),
        ],
      }),
      d &&
        (0, q.jsxs)(J, {
          title: d,
          close: () => f(``),
          children: [
            (0, q.jsxs)(`div`, {
              className: `sectionbar`,
              children: [
                (0, q.jsx)(`span`, { children: e(`ចំណេញខាតសុទ្ធ`, `Net P&L`) }),
                (0, q.jsx)(`div`, { className: `grow` }),
                (0, q.jsx)(`strong`, {
                  className: L(ne[d]),
                  children: ie ? `—` : Ve(ne[d] || 0) + ` ` + k,
                }),
              ],
            }),
            !ae.length &&
              (0, q.jsx)(`p`, {
                className: `muted`,
                children: ie
                  ? e(`មិនទាន់ទទួលទិន្នន័យ`, `Waiting for data`)
                  : e(`មិនមានកំណត់ត្រាសម្រាប់ថ្ងៃនេះទេ។`, `No entries for this day.`),
              }),
            ae.map((e) =>
              (0, q.jsxs)(
                `div`,
                {
                  className: `deal`,
                  children: [
                    (0, q.jsxs)(`div`, {
                      children: [
                        (0, q.jsx)(`b`, { children: e.title }),
                        (0, q.jsx)(`small`, { children: e.body }),
                      ],
                    }),
                    (0, q.jsx)(`b`, {
                      className: L(e.amount || 0),
                      children: Ve(e.amount || 0),
                    }),
                    !O &&
                      (0, q.jsxs)(q.Fragment, {
                        children: [
                          (0, q.jsx)(`button`, {
                            className: `ic`,
                            title: `Edit`,
                            onClick: () => {
                              (f(``), i(e));
                            },
                            children: (0, q.jsx)(me, {}),
                          }),
                          (0, q.jsx)(`button`, {
                            title: `Delete`,
                            className: `ic`,
                            onClick: () => {
                              (f(``), a(e));
                            },
                            children: (0, q.jsx)(je, {}),
                          }),
                        ],
                      }),
                  ],
                },
                e.id,
              ),
            ),
            !O &&
              (0, q.jsxs)(`button`, {
                className: `primary`,
                onClick: () => {
                  (r(d, p), f(``));
                },
                children: [
                  (0, q.jsx)(_e, { size: 18 }),
                  e(`បន្ថែម P&L`, `Add P&L`),
                ],
              }),
          ],
        }),
    ],
  });
}
var vs = [`Federal Reserve`, `ECB`];
function ys({ t: e }) {
  let [t, n] = (0, l.useState)([]),
    [r, i] = (0, l.useState)(0),
    [a, o] = (0, l.useState)(!0),
    [s, c] = (0, l.useState)(0);
  (0, l.useEffect)(() => {
    let e = !1;
    async function t() {
      o(!0);
      try {
        let t = await fetch(`/api/market-news`, { cache: `no-store` });
        if (!t.ok) throw Error();
        let r = await t.json();
        e || (n(r.items), i(r.at));
      } catch {
        e || i(0);
      } finally {
        e || o(!1);
      }
    }
    t();
    let r = setInterval(t, 3e5);
    return () => {
      ((e = !0), clearInterval(r));
    };
  }, [s]);
  let u = vs.filter((e) => !t.some((t) => t.source === e));
  return (0, q.jsxs)(`section`, {
    className: `newsfeed`,
    children: [
      (0, q.jsxs)(`div`, {
        className: `sectionbar`,
        children: [
          (0, q.jsx)(`h2`, {
            children: e(`ព័ត៌មានធនាគារកណ្ដាល`, `Central bank releases`),
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          !!r &&
            !!t.length &&
            (0, q.jsxs)(`small`, {
              children: [
                new Date(r).toLocaleTimeString(`en-GB`, {
                  timeZone: `Asia/Phnom_Penh`,
                }),
                ` UTC+7`,
              ],
            }),
          (0, q.jsx)(`button`, {
            className: `ic`,
            disabled: a,
            title: `Refresh`,
            onClick: () => c((e) => e + 1),
            children: (0, q.jsx)(ye, {}),
          }),
        ],
      }),
      (0, q.jsxs)(`div`, {
        className: `sourcelinks`,
        children: [
          (0, q.jsxs)(`a`, {
            href: `https://www.federalreserve.gov/newsevents/pressreleases.htm`,
            target: `_blank`,
            rel: `noopener noreferrer`,
            children: [
              (0, q.jsx)(`img`, { alt: ``, src: `/flags/us.svg` }),
              `Federal Reserve`,
            ],
          }),
          (0, q.jsxs)(`a`, {
            href: `https://www.ecb.europa.eu/press/pr/html/index.en.html`,
            target: `_blank`,
            rel: `noopener noreferrer`,
            children: [
              (0, q.jsx)(`img`, { alt: ``, src: `/flags/eu.svg` }),
              `European Central Bank`,
            ],
          }),
        ],
      }),
      a &&
        (0, q.jsx)(`p`, {
          className: `muted`,
          children: e(`កំពុងផ្ទុកព័ត៌មាន…`, `Fetching releases…`),
        }),
      !a &&
        (!r || u.length > 0) &&
        (0, q.jsxs)(`small`, {
          children: [
            (u.length ? u : vs).join(` · `),
            ` — `,
            e(
              `មិនអាចទាញព័ត៌មានថ្មីបាន។ អ្នកអាចបើកប្រភពផ្ទាល់ខាងលើ។`,
              `Feed unavailable. Open the original releases above.`,
            ),
          ],
        }),
      t
        .slice(0, 12)
        .map((e) =>
          (0, q.jsxs)(
            `a`,
            {
              className: `headlink`,
              href: e.url,
              target: `_blank`,
              rel: `noopener noreferrer`,
              children: [
                (0, q.jsxs)(`small`, { children: [e.source, ` · `, He(e.at)] }),
                (0, q.jsx)(`span`, { children: e.title }),
              ],
            },
            e.url,
          ),
        ),
    ],
  });
}
function bs({ t: e, theme: t }) {
  let n = {
    feedMode: `all_symbols`,
    colorTheme: t.dark ? `dark` : `light`,
    displayMode: `regular`,
    isTransparent: !1,
    width: `100%`,
    height: `100%`,
    locale: `en`,
    utm_source: location.hostname,
    utm_medium: `widget_new`,
    utm_campaign: `timeline`,
  };
  return (0, q.jsxs)(`section`, {
    className: `stories`,
    children: [
      (0, q.jsxs)(`div`, {
        className: `sectionbar`,
        children: [
          (0, q.jsx)(`h2`, { children: e(`ព័ត៌មានថ្មីៗ`, `Latest stories`) }),
          (0, q.jsx)(`div`, { className: `grow` }),
          (0, q.jsx)(`a`, {
            className: `marketfilter`,
            href: `https://www.tradingview.com/markets/currencies/news/`,
            target: `_blank`,
            rel: `noopener noreferrer`,
            children: `Forex`,
          }),
          (0, q.jsx)(`a`, {
            className: `marketfilter`,
            href: `https://www.tradingview.com/symbols/XAUUSD/news/`,
            target: `_blank`,
            rel: `noopener noreferrer`,
            children: `XAUUSD`,
          }),
        ],
      }),
      (0, q.jsx)(
        `iframe`,
        {
          title: `TradingView Market News`,
          sandbox: `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox`,
          referrerPolicy: `origin`,
          src:
            `https://www.tradingview-widget.com/embed-widget/timeline/?locale=en#` +
            encodeURIComponent(JSON.stringify(n)),
        },
        String(t.dark),
      ),
      (0, q.jsx)(`a`, {
        href: `https://www.tradingview.com/news/top-providers/tradingview/`,
        rel: `noopener nofollow`,
        target: `_blank`,
        className: `tvlink`,
        children: `Top stories by TradingView`,
      }),
    ],
  });
}
function xs({
  route: e,
  tab: t,
  t: n,
  session: r,
  connect: i,
  theme: a,
  heading: o,
}) {
  let s = [``, `lesson`, `news`, `trade`, `broker`][t],
    [c, u] = (0, l.useState)([]),
    [d, f] = (0, l.useState)(null),
    [p, h] = (0, l.useState)(null),
    [g, v] = (0, l.useState)(null),
    [y, b] = (0, l.useState)(!0),
    [x, S] = (0, l.useState)(!1),
    [w, T] = (0, l.useState)(``),
    [E, D] = (0, l.useState)(!1),
    [k, A] = (0, l.useState)(``),
    [M, N] = (0, l.useState)(!1),
    P = `/signin-with-chatgpt?return_to=` + encodeURIComponent(`/#` + e),
    [ee, te] = (0, l.useState)(``),
    [ne, F] = (0, l.useState)(!1),
    L = {
      lesson: n(`បន្ថែមមេរៀន`, `Add lesson`),
      news: n(`បន្ថែមព័ត៌មាន`, `Add news`),
      trade: n(`បន្ថែម P&L`, `Add P&L`),
      broker: n(`បន្ថែម Broker`, `Add broker`),
    },
    ie = {
      lesson: n(
        `មើលវីដេអូ ហើយសម្គាល់មេរៀនដែលបានរៀនចប់។`,
        `Play lessons and mark them complete as you learn.`,
      ),
      news: n(
        `ព័ត៌មានពីសហគមន៍ និងសេចក្ដីប្រកាសរបស់ធនាគារកណ្ដាល។`,
        `Community posts and central bank announcements.`,
      ),
      broker: n(
        `ដាក់ព័ត៌មាន Broker និងតំណចុះឈ្មោះរបស់អ្នកនៅទីនេះ។`,
        `Manage broker profiles and your referral links.`,
      ),
      trade: ``,
    },
    ae = {
      kind: `lesson`,
      id: `intro`,
      title: n(`របៀបអានទៀនតម្លៃ`, `How to read a candlestick`),
      body: n(
        `ស្វែងយល់ពី Open, High, Low និង Close តាមឧទាហរណ៍ទៀនពីរ។`,
        `Read the open, high, low and close of two example candles.`,
      ),
      done: ne,
    };
  ((0, l.useEffect)(() => {
    F(qe(`lesson-intro`, !1));
    let e = new AbortController();
    return (
      fetch(`/api/entries`, { cache: `no-store`, signal: e.signal })
        .then(async (e) => {
          if (e.status === 401) {
            N(!0);
            return;
          }
          if (!e.ok) throw Error();
          u(await e.json());
        })
        .catch(() => {
          e.signal.aborted || S(!0);
        })
        .finally(() => b(!1)),
      () => e.abort()
    );
  }, []),
    (0, l.useEffect)(() => {
      (f(null), h(null), v(null), T(``), A(``));
    }, [t]));
  let R = () => {
      E || (f(null), h(null), v(null), T(``));
    },
    oe = c.filter((e) => e.kind === s),
    z = (s === `lesson` ? [...oe, ae] : oe).filter((e) =>
      (e.title + ` ` + e.body).toLowerCase().includes(k.toLowerCase().trim()),
    ),
    B = (e, t) =>
      f({
        id: crypto.randomUUID(),
        kind: s,
        title: s === `trade` ? `XAUUSD` : ``,
        body: ``,
        url: ``,
        date: e,
        currency: t,
      });
  async function se(e, t = !1) {
    if (!E) {
      (D(!0), T(``));
      try {
        if (e.id === `intro`) (Je(`lesson-intro`, !!e.done), F(!!e.done));
        else {
          let n = await fetch(`/api/entries`, {
            method: `POST`,
            headers: {
              "Content-Type": `application/json`,
              "X-Angkor": `editor`,
            },
            body: JSON.stringify(t ? { remove: !0, id: e.id } : e),
          });
          if (!n.ok) throw Error(String(n.status));
          let r = await n.json();
          u((n) =>
            (t
              ? n.filter((t) => t.id !== e.id)
              : [r, ...n.filter((t) => t.id !== e.id)]
            ).sort((e, t) => (t.created || 0) - (e.created || 0)),
          );
        }
        (v(null), f(null), h(null));
      } catch (e) {
        T(
          String(e).includes(`400`)
            ? n(`សូមពិនិត្យព័ត៌មាន និងតំណម្តងទៀត។`, `Check the fields and link.`)
            : n(
                `រក្សាទុកមិនបាន។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្ដងទៀត។`,
                `Could not save. Check your connection and try again.`,
              ),
        );
      } finally {
        D(!1);
      }
    }
  }
  let ce = (e) =>
      e.id !== `intro` &&
      (0, q.jsxs)(`div`, {
        className: `actions`,
        children: [
          (0, q.jsx)(`button`, {
            title: `Edit`,
            className: `ic`,
            onClick: () => f(e),
            children: (0, q.jsx)(De, {}),
          }),
          (0, q.jsx)(`button`, {
            title: `Delete`,
            className: `ic`,
            onClick: () => h(e),
            children: (0, q.jsx)(je, {}),
          }),
        ],
      }),
    V =
      s === `broker`
        ? (0, q.jsx)(re, {})
        : s === `news`
          ? (0, q.jsx)(ue, {})
          : (0, q.jsx)(m, {});
  return (0, q.jsx)(
    `div`,
    {
      className: `scrollpage`,
      children: (0, q.jsxs)(`div`, {
        className: `inner`,
        children: [
          (0, q.jsx)(`h1`, { children: o }),
          M &&
            (0, q.jsxs)(`div`, {
              className: `signin`,
              children: [
                (0, q.jsx)(I, { size: 19 }),
                (0, q.jsx)(`span`, {
                  children: n(
                    `ចូលគណនីដើម្បីមើល និងរក្សាទុកកំណត់ត្រាផ្ទាល់ខ្លួន។`,
                    `Sign in to view and save your personal entries.`,
                  ),
                }),
                (0, q.jsx)(`a`, {
                  href: P,
                  target: `_top`,
                  children: n(`ចូលជាមួយ ChatGPT`, `Sign in with ChatGPT`),
                }),
              ],
            }),
          x &&
            (0, q.jsx)(`div`, {
              className: `warning`,
              children: n(
                `មិនអាចផ្ទុកកំណត់ត្រាបាន។ សូមព្យាយាមម្ដងទៀត។`,
                `Unable to load entries. Please try again.`,
              ),
            }),
          s === `trade`
            ? (0, q.jsx)(_s, {
                t: n,
                session: r,
                items: oe,
                add: B,
                edit: f,
                remove: h,
                connect: i,
              })
            : (0, q.jsxs)(q.Fragment, {
                children: [
                  (0, q.jsxs)(`div`, {
                    className: `sectionbar`,
                    children: [
                      (0, q.jsx)(`p`, { children: ie[s] }),
                      (0, q.jsx)(`div`, { className: `grow` }),
                      (0, q.jsxs)(`button`, {
                        className: `primary`,
                        onClick: () => B(),
                        children: [(0, q.jsx)(_e, { size: 18 }), L[s]],
                      }),
                    ],
                  }),
                  s === `lesson` &&
                    (0, q.jsxs)(`div`, {
                      className: `learnbar`,
                      children: [
                        (0, q.jsxs)(`div`, {
                          className: `finder`,
                          children: [
                            (0, q.jsx)(Se, { size: 18 }),
                            (0, q.jsx)(`input`, {
                              placeholder: n(`ស្វែងរកមេរៀន…`, `Search lessons…`),
                              type: `search`,
                              value: k,
                              onChange: (e) => A(e.target.value),
                            }),
                          ],
                        }),
                        (0, q.jsxs)(`span`, {
                          children: [
                            (0, q.jsx)(O, { size: 17 }),
                            ` `,
                            [...oe, ae].filter((e) => e.done).length,
                            ` / `,
                            oe.length + 1,
                            ` `,
                            n(`បានរៀនចប់`, `completed`),
                          ],
                        }),
                      ],
                    }),
                  s === `news` &&
                    (0, q.jsxs)(`div`, {
                      className: `newscols`,
                      children: [
                        (0, q.jsx)(bs, { t: n, theme: a }),
                        (0, q.jsx)(ys, { t: n }),
                      ],
                    }),
                  s === `news` &&
                    (0, q.jsxs)(`h2`, {
                      className: `community`,
                      children: [
                        (0, q.jsx)(ue, { size: 20 }),
                        `Angkor Trading Community`,
                      ],
                    }),
                  !z.length &&
                    !y &&
                    (0, q.jsxs)(`section`, {
                      className: `empty`,
                      children: [
                        V,
                        (0, q.jsx)(`h2`, {
                          children:
                            s === `broker`
                              ? n(`មិនទាន់មានតំណចុះឈ្មោះ`, `No referral links yet`)
                              : s === `news`
                                ? n(
                                    `មិនទាន់មានព័ត៌មានពីសហគមន៍`,
                                    `No community posts yet`,
                                  )
                                : n(`រកមិនឃើញមេរៀន`, `No matching lessons`),
                        }),
                        (0, q.jsx)(`span`, {
                          className: `muted`,
                          children:
                            s === `news`
                              ? n(
                                  `ប្រើប៊ូតុងខាងលើដើម្បីបង្ហោះដំណឹង។`,
                                  `Use Add news above to write your first update.`,
                                )
                              : s === `broker`
                                ? n(
                                    `ចុច «បន្ថែម Broker» ហើយបញ្ចូលឈ្មោះ និង Referral URL។`,
                                    `Choose Add broker and enter a name and referral URL.`,
                                  )
                                : ``,
                        }),
                      ],
                    }),
                  (0, q.jsx)(`div`, {
                    className: `cards ` + s,
                    children: z.map((e) =>
                      (0, q.jsxs)(
                        `article`,
                        {
                          children: [
                            s === `lesson` &&
                              (0, q.jsxs)(`button`, {
                                className:
                                  `thumb ` + (e.id === `intro` ? `intro` : ``),
                                "aria-label": `Play ` + e.title,
                                onClick: () => v(e),
                                children: [
                                  e.id === `intro`
                                    ? (0, q.jsx)(`img`, {
                                        alt: ``,
                                        src: `/lesson.svg`,
                                      })
                                    : (0, q.jsx)(`img`, {
                                        alt: ``,
                                        loading: `lazy`,
                                        src:
                                          `https://i.ytimg.com/vi/` +
                                          Be(e.url) +
                                          `/hqdefault.jpg`,
                                        onError: (e) =>
                                          (e.currentTarget.style.display = `none`),
                                      }),
                                  (0, q.jsx)(`span`, {
                                    className: `play`,
                                    children: (0, q.jsx)(he, {
                                      fill: `currentColor`,
                                      size: 22,
                                    }),
                                  }),
                                  e.done &&
                                    (0, q.jsxs)(`b`, {
                                      children: [
                                        (0, q.jsx)(C, { size: 14 }),
                                        n(`រៀនចប់`, `Completed`),
                                      ],
                                    }),
                                ],
                              }),
                            (0, q.jsxs)(`div`, {
                              className: `cardpad`,
                              children: [
                                s === `news` &&
                                  (0, q.jsx)(`small`, {
                                    children: He(e.created),
                                  }),
                                s === `broker` &&
                                  (0, q.jsx)(`div`, {
                                    className: `brokericon`,
                                    children: (0, q.jsx)(_, {}),
                                  }),
                                (0, q.jsx)(`h3`, { children: e.title }),
                                (0, q.jsx)(`p`, { children: e.body }),
                                s === `broker` &&
                                  (0, q.jsx)(`small`, {
                                    children: new URL(e.url).hostname,
                                  }),
                                (0, q.jsxs)(`div`, {
                                  className: `cardfoot`,
                                  children: [
                                    s === `lesson`
                                      ? (0, q.jsxs)(`button`, {
                                          className: `gold`,
                                          onClick: () => v(e),
                                          children: [
                                            (0, q.jsx)(Ie, { size: 17 }),
                                            n(`មើលមេរៀន`, `Play lesson`),
                                          ],
                                        })
                                      : e.url
                                        ? (0, q.jsx)(`a`, {
                                            className:
                                              s === `broker`
                                                ? `primary`
                                                : `gold`,
                                            href: e.url,
                                            rel: `noopener noreferrer sponsored`,
                                            target: `_blank`,
                                            children:
                                              s === `broker`
                                                ? n(`ចុះឈ្មោះ`, `Register`)
                                                : n(`ប្រភពព័ត៌មាន`, `Open source`),
                                          })
                                        : null,
                                    s === `broker` &&
                                      (0, q.jsx)(`button`, {
                                        className: `ic`,
                                        title: `Copy referral link`,
                                        onClick: async () => {
                                          try {
                                            (await navigator.clipboard.writeText(
                                              e.url,
                                            ),
                                              te(e.id),
                                              setTimeout(() => te(``), 2e3));
                                          } catch {
                                            f(e);
                                          }
                                        },
                                        children:
                                          ee === e.id
                                            ? (0, q.jsx)(C, {})
                                            : (0, q.jsx)(j, {}),
                                      }),
                                    (0, q.jsx)(`div`, { className: `grow` }),
                                    ce(e),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        },
                        e.id,
                      ),
                    ),
                  }),
                  s === `broker` &&
                    (0, q.jsxs)(`div`, {
                      className: `footnote`,
                      children: [
                        (0, q.jsx)(I, { size: 18 }),
                        (0, q.jsx)(`span`, {
                          children: n(
                            `ការជួញដូរ Forex និង CFD មានហានិភ័យខាតបង់។ សូមផ្ទៀងផ្ទាត់អាជ្ញាបណ្ណ និងលក្ខខណ្ឌរបស់ Broker មុនចុះឈ្មោះ។ សហគមន៍អាចទទួលបានកម្រៃពីតំណណែនាំ។`,
                            `Forex and CFD trading carries a risk of loss. Verify each broker’s authorization and terms before registering. This community may earn a referral commission.`,
                          ),
                        }),
                      ],
                    }),
                ],
              }),
          d &&
            M &&
            (0, q.jsxs)(J, {
              title: L[d.kind],
              close: R,
              children: [
                (0, q.jsx)(`p`, {
                  children: n(
                    `សូមចូលគណនីរបស់អ្នក ដើម្បីបន្ថែមកំណត់ត្រា។`,
                    `Sign in to add a new entry to your account.`,
                  ),
                }),
                (0, q.jsx)(`a`, {
                  className: `primary`,
                  href: P,
                  target: `_top`,
                  children: n(`ចូលជាមួយ ChatGPT`, `Sign in with ChatGPT`),
                }),
              ],
            }),
          d &&
            !M &&
            (0, q.jsx)(J, {
              title: d.created ? n(`កែប្រែ`, `Edit entry`) : L[d.kind],
              close: R,
              children: (0, q.jsxs)(`form`, {
                onSubmit: (e) => {
                  e.preventDefault();
                  let t = new FormData(e.currentTarget),
                    r = (e) => String(t.get(e) || ``).trim(),
                    i = {
                      ...d,
                      title: r(`title`),
                      body: r(`body`),
                      url: r(`url`),
                    };
                  if (!i.title) return T(n(`សូមបំពេញឈ្មោះ។`, `Enter a title.`));
                  if (
                    (d.kind === `trade` &&
                      ((i.date = r(`date`)), (i.amount = Number(r(`amount`)))),
                    d.kind === `lesson` && !Be(i.url))
                  )
                    return T(
                      n(
                        `សូមបញ្ចូលតំណ YouTube ត្រឹមត្រូវ។`,
                        `Enter a valid YouTube video URL.`,
                      ),
                    );
                  if (i.url && !i.url.startsWith(`https://`))
                    return T(n(`សូមប្រើតំណ HTTPS។`, `Use an HTTPS link.`));
                  se(i);
                },
                children: [
                  (0, q.jsxs)(`label`, {
                    className: `field`,
                    children: [
                      d.kind === `trade`
                        ? `Symbol`
                        : d.kind === `broker`
                          ? n(`ឈ្មោះ Broker`, `Broker name`)
                          : n(`ចំណងជើង`, `Title`),
                      (0, q.jsx)(`input`, {
                        required: !0,
                        autoFocus: !0,
                        maxLength: 160,
                        name: `title`,
                        defaultValue: d.title,
                      }),
                    ],
                  }),
                  d.kind === `trade`
                    ? (0, q.jsxs)(q.Fragment, {
                        children: [
                          (0, q.jsxs)(`label`, {
                            className: `field`,
                            children: [
                              n(`កាលបរិច្ឆេទ`, `Date`),
                              (0, q.jsx)(`input`, {
                                type: `date`,
                                required: !0,
                                name: `date`,
                                defaultValue: d.date,
                              }),
                            ],
                          }),
                          (0, q.jsxs)(`label`, {
                            className: `field`,
                            children: [
                              n(`ចំណេញខាតសុទ្ធ`, `Net P&L`),
                              ` (`,
                              d.currency,
                              `)`,
                              (0, q.jsx)(`input`, {
                                type: `number`,
                                required: !0,
                                name: `amount`,
                                step: `0.01`,
                                min: `-10000000000`,
                                max: `10000000000`,
                                placeholder: `0.00`,
                                defaultValue: d.amount,
                              }),
                            ],
                          }),
                        ],
                      })
                    : (0, q.jsxs)(`label`, {
                        className: `field`,
                        children: [
                          d.kind === `lesson`
                            ? `YouTube URL`
                            : d.kind === `broker`
                              ? `Referral URL`
                              : n(`តំណប្រភព (បើមាន)`, `Source URL (optional)`),
                          (0, q.jsx)(`input`, {
                            type: `url`,
                            required: d.kind !== `news`,
                            name: `url`,
                            maxLength: 2048,
                            defaultValue: d.url,
                            placeholder: `https://…`,
                          }),
                        ],
                      }),
                  (0, q.jsxs)(`label`, {
                    className: `field`,
                    children: [
                      d.kind === `trade`
                        ? n(`កំណត់ចំណាំ`, `Notes`)
                        : d.kind === `news`
                          ? n(`ខ្លឹមសារព័ត៌មាន`, `News post`)
                          : n(`សេចក្ដីពិពណ៌នា`, `Description`),
                      (0, q.jsx)(`textarea`, {
                        maxLength: 5e3,
                        required: d.kind === `news`,
                        rows: 3,
                        name: `body`,
                        defaultValue: d.body,
                      }),
                    ],
                  }),
                  d.kind === `lesson` &&
                    (0, q.jsx)(`small`, {
                      children: n(
                        `ប្រើវីដេអូ YouTube ដែលអនុញ្ញាតឱ្យបង្កប់។ អ្នកមានតំណអាចមើលវីដេអូ Unlisted បាន។`,
                        `Use a YouTube video that allows embedding. Anyone with an unlisted link can view it.`,
                      ),
                    }),
                  w && (0, q.jsx)(`small`, { className: `neg`, children: w }),
                  (0, q.jsx)(`button`, {
                    className: `primary`,
                    disabled: E,
                    children: E ? `…` : n(`រក្សាទុក`, `Save`),
                  }),
                ],
              }),
            }),
          p &&
            (0, q.jsxs)(J, {
              title: n(`លុបកំណត់ត្រានេះ?`, `Delete this entry?`),
              close: R,
              children: [
                (0, q.jsx)(`p`, { children: p.title }),
                w && (0, q.jsx)(`small`, { className: `neg`, children: w }),
                (0, q.jsx)(`button`, {
                  disabled: E,
                  className: `primary`,
                  onClick: () => se(p, !0),
                  children: n(`បញ្ជាក់ការលុប`, `Confirm delete`),
                }),
              ],
            }),
          g &&
            (0, q.jsxs)(J, {
              title: g.title,
              close: R,
              wide: !0,
              children: [
                g.id === `intro`
                  ? (0, q.jsx)(`video`, {
                      src: `/candles.mp4`,
                      className: `video`,
                      playsInline: !0,
                      autoPlay: !0,
                      controls: !0,
                      muted: !0,
                    })
                  : (0, q.jsx)(`iframe`, {
                      className: `video`,
                      title: g.title,
                      allow: `autoplay; encrypted-media; picture-in-picture; fullscreen`,
                      allowFullScreen: !0,
                      referrerPolicy: `strict-origin-when-cross-origin`,
                      src:
                        `https://www.youtube-nocookie.com/embed/` +
                        Be(g.url) +
                        `?autoplay=1`,
                    }),
                (0, q.jsx)(`p`, { children: g.body }),
                g.url &&
                  (0, q.jsx)(`a`, {
                    href: g.url,
                    target: `_blank`,
                    rel: `noopener noreferrer`,
                    children: n(`បើកក្នុង YouTube`, `Watch on YouTube`),
                  }),
                w && (0, q.jsx)(`small`, { className: `neg`, children: w }),
                (0, q.jsx)(`button`, {
                  className: `primary`,
                  disabled: E,
                  onClick: () => se({ ...g, done: !g.done }),
                  children: g.done
                    ? n(`សម្គាល់ថាមិនទាន់ចប់`, `Mark incomplete`)
                    : n(`សម្គាល់ថារៀនចប់`, `Mark complete`),
                }),
              ],
            }),
        ],
      }),
    },
    t,
  );
}
var Ss = [`blue`, `teal`, `violet`, `navy`, `amber`],
  Cs = [``, `MT5`, `MT4`, `MT4 & MT5`, `cTrader`, `TradingView`];
function ws() {
  return {
    id: ``,
    name: ``,
    url: ``,
    description: ``,
    platform: ``,
    accent: `blue`,
    published: !1,
    created: 0,
    updated: 0,
  };
}
function Ts(e) {
  let t = e.trim();
  if (
    !/^https:\/\//i.test(t) ||
    /[\s\\\u0000-\u001f\u007f]/u.test(t) ||
    t.length > 4096
  )
    return ``;
  try {
    let e = new URL(t),
      n = e.hostname.toLowerCase();
    return e.protocol !== `https:` ||
      e.username ||
      e.password ||
      e.port ||
      n.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(
        n,
      ) ||
      /\.(local|localhost|internal|invalid|onion|home|lan)$/.test(n)
      ? ``
      : n;
  } catch {
    return ``;
  }
}
function Es(e, t) {
  return e.trim().toLowerCase() === `lirunex` && t === `client.lirunextrd.com`
    ? `/brokers/lirunex.webp`
    : null;
}
function Ds(e) {
  let t = e.trim().split(/\s+/).filter(Boolean);
  if (!t.length) return ``;
  let n = (e) => Array.from(e)[0] || ``;
  return (n(t[0]) + (t.length > 1 ? n(t[1]) : ``)).toUpperCase();
}
function Os() {
  return (0, q.jsxs)(`svg`, {
    viewBox: `0 0 490 248`,
    className: `brokerArt`,
    "aria-hidden": `true`,
    fill: `none`,
    children: [
      (0, q.jsxs)(`defs`, {
        children: [
          (0, q.jsxs)(`linearGradient`, {
            id: `b-face`,
            x2: `1`,
            y2: `1`,
            children: [
              (0, q.jsx)(`stop`, { stopColor: `var(--b-high)` }),
              (0, q.jsx)(`stop`, { offset: `1`, stopColor: `var(--b-solid)` }),
            ],
          }),
          (0, q.jsxs)(`linearGradient`, {
            id: `b-white`,
            x2: `1`,
            y2: `.27`,
            children: [
              (0, q.jsx)(`stop`, { stopColor: `#f8fcff` }),
              (0, q.jsx)(`stop`, { offset: `.47`, stopColor: `#fff` }),
              (0, q.jsx)(`stop`, { offset: `.76`, stopColor: `#e3efff` }),
              (0, q.jsx)(`stop`, { offset: `1`, stopColor: `#a8c8ff` }),
            ],
          }),
          (0, q.jsxs)(`linearGradient`, {
            id: `b-gold`,
            x2: `1`,
            y2: `.5`,
            children: [
              (0, q.jsx)(`stop`, { stopColor: `#ffda6a` }),
              (0, q.jsx)(`stop`, { offset: `.42`, stopColor: `#fff2ac` }),
              (0, q.jsx)(`stop`, { offset: `.44`, stopColor: `#ffdb6a` }),
              (0, q.jsx)(`stop`, { offset: `1`, stopColor: `#ffb035` }),
            ],
          }),
          (0, q.jsxs)(`linearGradient`, {
            id: `b-edge`,
            children: [
              (0, q.jsx)(`stop`, { stopColor: `#e99515` }),
              (0, q.jsx)(`stop`, { offset: `.2`, stopColor: `#ffcb5c` }),
              (0, q.jsx)(`stop`, { offset: `.35`, stopColor: `#ffedb0` }),
              (0, q.jsx)(`stop`, { offset: `.65`, stopColor: `#ffbe39` }),
              (0, q.jsx)(`stop`, { offset: `1`, stopColor: `#e38215` }),
            ],
          }),
          (0, q.jsxs)(`linearGradient`, {
            id: `b-city`,
            x2: `0`,
            y2: `1`,
            children: [
              (0, q.jsx)(`stop`, {
                stopColor: `var(--b-high)`,
                stopOpacity: `.24`,
              }),
              (0, q.jsx)(`stop`, {
                offset: `1`,
                stopColor: `var(--b-high)`,
                stopOpacity: `.035`,
              }),
            ],
          }),
          (0, q.jsxs)(`radialGradient`, {
            id: `b-shade`,
            children: [
              (0, q.jsx)(`stop`, {
                stopColor: `var(--b-solid)`,
                stopOpacity: `.32`,
              }),
              (0, q.jsx)(`stop`, {
                offset: `1`,
                stopColor: `var(--b-solid)`,
                stopOpacity: `0`,
              }),
            ],
          }),
          (0, q.jsxs)(`g`, {
            id: `b-column`,
            children: [
              (0, q.jsx)(`rect`, {
                x: `-10`,
                y: `1`,
                width: `20`,
                height: `75`,
                rx: `3`,
                fill: `url(#b-white)`,
              }),
              (0, q.jsx)(`path`, {
                d: `M-5 9v58M0 9v58M5 9v58`,
                stroke: `#99bffa`,
                opacity: `.5`,
                strokeWidth: `1.6`,
                strokeLinecap: `round`,
              }),
              (0, q.jsx)(`rect`, {
                x: `-13`,
                y: `0`,
                width: `26`,
                height: `6`,
                rx: `2`,
                fill: `url(#b-white)`,
              }),
              (0, q.jsx)(`rect`, {
                x: `-13`,
                y: `72`,
                width: `26`,
                height: `7`,
                rx: `2`,
                fill: `url(#b-white)`,
              }),
            ],
          }),
          (0, q.jsxs)(`g`, {
            id: `b-coin`,
            children: [
              (0, q.jsx)(`path`, {
                d: `M-30 0v7c0 11 60 11 60 0V0`,
                fill: `url(#b-edge)`,
                stroke: `#df9224`,
                strokeWidth: `.7`,
              }),
              (0, q.jsx)(`ellipse`, {
                rx: `30`,
                ry: `8`,
                fill: `url(#b-gold)`,
                stroke: `#ffeb9b`,
                strokeWidth: `1.2`,
              }),
              (0, q.jsx)(`ellipse`, { rx: `24`, ry: `5.4`, stroke: `#f1a729` }),
            ],
          }),
        ],
      }),
      (0, q.jsx)(`circle`, {
        cx: `265`,
        cy: `134`,
        r: `119`,
        fill: `var(--b-high)`,
        opacity: `.085`,
      }),
      (0, q.jsxs)(`g`, {
        stroke: `var(--b-high)`,
        strokeOpacity: `.23`,
        strokeDasharray: `3 6`,
        children: [
          (0, q.jsx)(`circle`, { cx: `265`, cy: `139`, r: `137` }),
          (0, q.jsx)(`path`, {
            d: `M22 74h431M2 136h480M82 26v180M405 20v178`,
          }),
        ],
      }),
      (0, q.jsx)(`path`, {
        fill: `url(#b-city)`,
        d: `M8 207v-32h26v-30h14v-20h26v39h10V89l23-13v56h18V98h36v106h167V99h14V68l20-15v77h14V84h20v52h13v-25h31v58h17v-21h10v59z`,
      }),
      (0, q.jsx)(`g`, {
        stroke: `var(--b-mid)`,
        opacity: `.65`,
        children: [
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
        ].map(([e, t, n], r) =>
          (0, q.jsxs)(
            `g`,
            {
              opacity: r % 3 == 1 ? 0.64 : 1,
              children: [
                (0, q.jsx)(`path`, {
                  d: `M` + e + ` ` + (t - 10) + `v` + (n + 20),
                  strokeWidth: `1.6`,
                }),
                (0, q.jsx)(`rect`, {
                  x: e - 5,
                  y: t,
                  width: `10`,
                  height: n,
                  rx: `1.4`,
                  fill: r % 3 == 1 ? `var(--b-light)` : `var(--b-mid)`,
                }),
              ],
            },
            e,
          ),
        ),
      }),
      (0, q.jsx)(`ellipse`, {
        cx: `243`,
        cy: `216`,
        rx: `219`,
        ry: `23`,
        fill: `url(#b-shade)`,
      }),
      (0, q.jsx)(`path`, { d: `M142 95h184v90H142z`, fill: `url(#b-face)` }),
      (0, q.jsx)(`path`, {
        d: `M151 98h166v12H151z`,
        fill: `var(--b-deep)`,
        opacity: `.45`,
      }),
      [166, 212, 258, 304].map((e) =>
        (0, q.jsx)(`use`, { href: `#b-column`, x: e, y: `104` }, e),
      ),
      (0, q.jsx)(`rect`, {
        x: `135`,
        y: `181`,
        width: `199`,
        height: `9`,
        rx: `3`,
        fill: `url(#b-white)`,
      }),
      (0, q.jsx)(`rect`, {
        x: `124`,
        y: `189`,
        width: `220`,
        height: `11`,
        rx: `3`,
        fill: `var(--b-mid)`,
      }),
      (0, q.jsx)(`rect`, {
        x: `118`,
        y: `198`,
        width: `232`,
        height: `12`,
        rx: `4`,
        fill: `url(#b-face)`,
      }),
      (0, q.jsx)(`path`, {
        d: `M140 181h187m-191-82h196`,
        stroke: `#f9fbff`,
        strokeWidth: `2`,
      }),
      (0, q.jsx)(`path`, {
        d: `m130 90 99-55q5-3 10 0l100 55q4 3 2 10H128q-2-7 2-10`,
        fill: `url(#b-face)`,
        stroke: `var(--b-deep)`,
        strokeWidth: `2`,
      }),
      (0, q.jsx)(`path`, {
        d: `m146 88 88-47 88 47z`,
        fill: `var(--b-deep)`,
        fillOpacity: `.55`,
        stroke: `var(--b-light)`,
        strokeWidth: `2`,
      }),
      (0, q.jsx)(`path`, {
        d: `M132 94h204`,
        stroke: `var(--b-light)`,
        strokeWidth: `2`,
        opacity: `.8`,
      }),
      (0, q.jsxs)(`g`, {
        transform: `translate(212 48) scale(.78)`,
        fill: `white`,
        children: [
          (0, q.jsx)(`path`, {
            d: `m28 7 2 6h-1l3 4h-2l4 5h-2l3 6-1 2v10h-4v-6l-2-3-2 3v6h-4V30l-1-2 3-6h-2l4-5h-2l3-4h-1zM15 18l2 5h-1l2 4h-1l3 5v8h-4v-5l-1-1-1 1v5h-3v-7l-1-1 3-5h-1l2-4h-1zm26 0 2 5h-1l2 4h-1l3 5v8h-4v-5l-1-1-1 1v5h-3v-7l-1-1 3-5h-1l2-4h-1z`,
          }),
          (0, q.jsx)(`rect`, {
            x: `10`,
            y: `43`,
            width: `36`,
            height: `2`,
            rx: `1`,
          }),
        ],
      }),
      [205, 197, 189, 181].map((e) =>
        (0, q.jsx)(`use`, { href: `#b-coin`, x: `340`, y: e }, e),
      ),
      [212, 204].map((e) =>
        (0, q.jsx)(`use`, { href: `#b-coin`, x: `386`, y: e }, e),
      ),
      (0, q.jsxs)(`g`, {
        transform: `rotate(-11 128 184)`,
        children: [
          (0, q.jsx)(`circle`, {
            cx: `131`,
            cy: `185`,
            r: `34`,
            fill: `#e88719`,
          }),
          (0, q.jsx)(`circle`, {
            cx: `126`,
            cy: `183`,
            r: `34`,
            fill: `url(#b-gold)`,
            stroke: `#fff5c7`,
            strokeWidth: `2`,
          }),
          (0, q.jsx)(`circle`, {
            cx: `126`,
            cy: `183`,
            r: `27`,
            stroke: `#efa735`,
            strokeWidth: `2`,
          }),
          (0, q.jsx)(`path`, {
            d: `M136 171c-4-6-19-6-19 3 0 10 20 5 20 16 0 9-17 10-22 3m11-30v40`,
            stroke: `#d98317`,
            strokeWidth: `4`,
            strokeLinecap: `round`,
          }),
        ],
      }),
      (0, q.jsx)(`path`, {
        stroke: `var(--b-mid)`,
        strokeWidth: `2.8`,
        strokeLinecap: `round`,
        d: `M143 43h14m-7-7v14m215-27h9m-4.5-4.5v9m57 150h11m-5.5-5.5v11`,
      }),
      (0, q.jsx)(`path`, {
        stroke: `white`,
        strokeWidth: `3`,
        strokeLinecap: `round`,
        d: `M89 165h12m-6-6v12m277-42h16m-8-8v16`,
      }),
    ],
  });
}
function ks({ item: e, t, preview: n = !1, children: r }) {
  let i = e.name.trim(),
    a = Ts(e.url),
    o = t(`បង្កើតគណនី`, `Create account`),
    s = Es(i, a),
    c = s && (0, q.jsx)(`img`, { src: s, alt: i, width: 308, height: 60 }),
    l =
      a && !n && e.published
        ? {
            href: e.url,
            target: `_blank`,
            rel: `noopener noreferrer nofollow sponsored`,
            "aria-label":
              o + ` · ` + i + ` ` + t(`បើកក្នុងផ្ទាំងថ្មី`, `(opens in a new tab)`),
          }
        : null,
    u =
      a &&
      (0, q.jsxs)(`span`, {
        className: `br-domain`,
        children: [(0, q.jsx)(N, { size: 14 }), a],
      });
  return (0, q.jsxs)(`article`, {
    className: `br-card`,
    "data-accent": e.accent,
    children: [
      (0, q.jsxs)(`div`, {
        className: `br-card-body`,
        children: [
          c
            ? (0, q.jsxs)(`div`, {
                className: `br-wordmark`,
                children: [
                  (0, q.jsx)(`h3`, {
                    children: l ? (0, q.jsx)(`a`, { ...l, children: c }) : c,
                  }),
                  u,
                ],
              })
            : (0, q.jsxs)(`div`, {
                className: `br-id`,
                children: [
                  (0, q.jsx)(`div`, {
                    "aria-hidden": `true`,
                    className: `br-monogram`,
                    children: Ds(i) || (0, q.jsx)(_, {}),
                  }),
                  (0, q.jsxs)(`div`, {
                    children: [
                      (0, q.jsx)(`h3`, {
                        children: i || t(`ឈ្មោះ Broker`, `Broker name`),
                      }),
                      u,
                    ],
                  }),
                ],
              }),
          e.description && (0, q.jsx)(`p`, { children: e.description }),
          e.platform &&
            (0, q.jsx)(`span`, {
              className: `br-platform`,
              children: e.platform,
            }),
        ],
      }),
      (0, q.jsx)(`div`, {
        className: `br-cta`,
        children: l
          ? (0, q.jsxs)(`a`, {
              ...l,
              className: `primary`,
              children: [(0, q.jsx)(Fe, { size: 19 }), o],
            })
          : n
            ? (0, q.jsxs)(`div`, {
                className: `primary br-sample`,
                children: [(0, q.jsx)(Fe, { size: 19 }), o],
              })
            : null,
      }),
      r,
    ],
  });
}
function As({ t: e }) {
  let t = [
    [
      _,
      e(`ជ្រើសរើស Broker`, `Choose a broker`),
      e(
        `ពិនិត្យអាជ្ញាបណ្ណ ថ្លៃសេវា និងលក្ខខណ្ឌរបស់ Broker។`,
        `Review the broker’s license, fees and account terms.`,
      ),
    ],
    [
      le,
      e(`ចុច «បង្កើតគណនី»`, `Select “Create account”`),
      e(
        `តំណណែនាំនឹងបើកគេហទំព័ររបស់ Broker ក្នុងផ្ទាំងថ្មី។`,
        `The referral link opens the broker’s website in a new tab.`,
      ),
    ],
    [
      h,
      e(`បំពេញព័ត៌មាន`, `Complete registration`),
      e(
        `បំពេញបែបបទ និងផ្ទៀងផ្ទាត់អត្តសញ្ញាណនៅលើគេហទំព័ររបស់ Broker។`,
        `Complete the form and verify your identity on the broker’s website.`,
      ),
    ],
  ];
  return (0, q.jsxs)(`section`, {
    className: `br-steps`,
    children: [
      (0, q.jsx)(`h2`, {
        children: e(`របៀបបង្កើតគណនី`, `How to open an account`),
      }),
      (0, q.jsx)(`div`, {
        className: `br-instructions`,
        children: t.map(([e, t, n]) =>
          (0, q.jsxs)(
            `div`,
            {
              children: [
                (0, q.jsx)(`span`, { children: (0, q.jsx)(e, { size: 23 }) }),
                (0, q.jsxs)(`div`, {
                  children: [
                    (0, q.jsx)(`h3`, { children: t }),
                    (0, q.jsx)(`p`, { children: n }),
                  ],
                }),
              ],
            },
            t,
          ),
        ),
      }),
    ],
  });
}
function js({ t: e, children: t }) {
  let [n, r] = (0, l.useState)(null),
    [i, a] = (0, l.useState)(!1),
    [o, s] = (0, l.useState)(0),
    [c, u] = (0, l.useState)(!1),
    [d, f] = (0, l.useState)(!1),
    [p, m] = (0, l.useState)(null),
    [h, g] = (0, l.useState)(null),
    [_, v] = (0, l.useState)(!1),
    [y, b] = (0, l.useState)(``),
    [x, S] = (0, l.useState)(``),
    [w, T] = (0, l.useState)(``),
    E = !!n?.canManage && !d,
    D = (n?.brokers || []).filter((e) => E || e.published),
    O = D.some((e) => e.published),
    k = () => {
      _ || (m(null), g(null), b(``));
    },
    M = e(`បន្ថែម Broker`, `Add broker`),
    P = e(`ផ្សាយ`, `Publish`),
    ne = () => {
      (a(!1), s((e) => e + 1));
    };
  ((0, l.useEffect)(() => {
    let e = new AbortController();
    async function t() {
      try {
        let t = await fetch(`/api/brokers`, {
          cache: `no-store`,
          signal: e.signal,
        });
        if (!t.ok) throw Error();
        let n = await t.json();
        e.signal.aborted || (r(n), a(!1));
      } catch {
        e.signal.aborted || a(!0);
      }
    }
    return (t(), () => e.abort());
  }, [o]),
    (0, l.useEffect)(() => {
      if (E || p || h || c) return;
      let e = () => {
        document.hidden || s((e) => e + 1);
      };
      document.addEventListener(`visibilitychange`, e);
      let t = setInterval(e, 6e4);
      return () => {
        (document.removeEventListener(`visibilitychange`, e), clearInterval(t));
      };
    }, [E, p, h, c]),
    (0, l.useEffect)(() => {
      if (w) {
        let e = setTimeout(() => T(``), 3500);
        return () => clearTimeout(e);
      }
    }, [w]));
  function F(e) {
    (m((t) => t && { ...t, ...e }), b(``));
  }
  async function re(t, n, i = !1) {
    if (!E || _) return;
    b(``);
    let {
        id: a,
        updated: o,
        name: c,
        description: l,
        platform: u,
        accent: d,
      } = t,
      f = t.url.trim();
    if (n === `save`) {
      if (!c.trim()) return b(e(`សូមបញ្ចូលឈ្មោះ Broker។`, `Enter a broker name.`));
      if ((f || i) && !Ts(f))
        return b(
          e(
            `សូមបញ្ចូល Referral Link ដែលចាប់ផ្ដើមដោយ https:// ឱ្យបានត្រឹមត្រូវ។`,
            `Enter a valid HTTPS referral link to publish.`,
          ),
        );
    }
    let p =
      n === `save`
        ? {
            op: n,
            name: c,
            url: f,
            description: l,
            platform: u,
            accent: d,
            published: i,
            prior: a ? { id: a, updated: o } : null,
          }
        : { op: n, id: a, updated: o };
    v(!0);
    try {
      let t = await fetch(`/api/brokers`, {
        method: `POST`,
        headers: {
          "Content-Type": `application/json`,
          "X-Angkor": `broker-editor`,
        },
        body: JSON.stringify(p),
      });
      if (t.status === 409)
        return (
          s((e) => e + 1),
          b(
            e(
              `កាតនេះបានផ្លាស់ប្តូរ។ សូមបិទ ហើយជ្រើសកាតម្តងទៀត។`,
              `This card changed. Close and reopen the latest card.`,
            ),
          )
        );
      if (t.status === 401 || t.status === 403)
        return b(
          e(
            `សូមចូលគណនីម្ចាស់គេហទំព័រម្តងទៀត។`,
            `Please sign in again as the site owner.`,
          ),
        );
      if (!t.ok) throw Error();
      let a = await t.json();
      (r((e) => {
        if (!e) return null;
        let t = e.brokers.filter((e) => e.id !== a.id);
        return {
          ...e,
          brokers:
            n === `remove`
              ? t
              : [a, ...t].sort((e, t) => t.created - e.created),
        };
      }),
        T(
          n === `remove`
            ? e(`បានលុបកាត។`, `Card removed.`)
            : n === `hide`
              ? e(`បានផ្អាកការផ្សាយ។`, `Card unpublished.`)
              : i
                ? e(`បានផ្សាយកាតជាសាធារណៈ។`, `Card published.`)
                : e(`បានរក្សាទុកជាព្រាង។`, `Draft saved.`),
        ),
        m(null),
        g(null));
    } catch {
      b(
        e(
          `មិនអាចរក្សាទុកបាន។ សូមពិនិត្យការភ្ជាប់ ហើយសាកម្តងទៀត។`,
          `Unable to save. Check your connection and try again.`,
        ),
      );
    } finally {
      v(!1);
    }
  }
  function L(t) {
    let n = t.published ? e(`កែប្រែ`, `Edit`) : e(`កែ និងផ្សាយ`, `Edit & publish`);
    return (0, q.jsxs)(`footer`, {
      className: `br-controls`,
      children: [
        (0, q.jsx)(`span`, {
          className: t.published ? `pos` : ``,
          children: t.published
            ? e(`បានផ្សាយ`, `Published`)
            : e(`ព្រាង`, `Draft`),
        }),
        (0, q.jsx)(`div`, { className: `grow` }),
        (0, q.jsxs)(`button`, {
          type: `button`,
          className: `br-text`,
          onClick: () => m(t),
          children: [(0, q.jsx)(De, { size: 16 }), n],
        }),
        t.url &&
          (0, q.jsx)(`button`, {
            className: `ic`,
            title: e(`ចម្លងតំណ`, `Copy referral link`),
            onClick: async () => {
              try {
                (await navigator.clipboard.writeText(t.url),
                  S(t.id),
                  setTimeout(() => S(``), 2e3));
              } catch {
                m(t);
              }
            },
            children:
              x === t.id
                ? (0, q.jsx)(C, { className: `pos` })
                : (0, q.jsx)(j, {}),
          }),
        t.published &&
          (0, q.jsx)(`button`, {
            className: `ic`,
            title: e(`ផ្អាកការផ្សាយ`, `Unpublish`),
            onClick: () => g({ item: t, action: `hide` }),
            children: (0, q.jsx)(ee, {}),
          }),
        (0, q.jsx)(`button`, {
          className: `ic br-delete`,
          title: e(`លុបកាត`, `Delete card`),
          onClick: () => g({ item: t, action: `remove` }),
          children: (0, q.jsx)(je, {}),
        }),
      ],
    });
  }
  return c && n?.hasPersonalLinks
    ? (0, q.jsxs)(q.Fragment, {
        children: [
          (0, q.jsxs)(`div`, {
            className: `br-personal`,
            children: [
              (0, q.jsxs)(`button`, {
                className: `outline`,
                onClick: () => {
                  (u(!1), ne());
                },
                children: [
                  (0, q.jsx)(N, { size: 18 }),
                  e(`ត្រឡប់ទៅបញ្ជីសាធារណៈ`, `Return to public listings`),
                ],
              }),
              (0, q.jsx)(`span`, {
                children: e(
                  `តំណផ្ទាល់ខ្លួនអាចមើលឃើញតែអ្នកប៉ុណ្ណោះ។`,
                  `Personal links are visible only to you.`,
                ),
              }),
            ],
          }),
          t,
        ],
      })
    : (0, q.jsx)(`div`, {
        className: `scrollpage`,
        children: (0, q.jsxs)(`div`, {
          className: `brokers`,
          children: [
            (0, q.jsxs)(`header`, {
              className: `br-banner`,
              children: [
                (0, q.jsxs)(`div`, {
                  className: `br-intro`,
                  children: [
                    (0, q.jsx)(`div`, {
                      className: `br-brand`,
                      children: `ANGKOR TRADING COMMUNITY`,
                    }),
                    (0, q.jsx)(`h1`, {
                      children: e(`Broker ដែលយើងណែនាំ`, `Recommended brokers`),
                    }),
                    O
                      ? (0, q.jsx)(`p`, {
                          children: e(
                            `ជ្រើសរើស Broker ហើយចុច «បង្កើតគណនី» ដើម្បីចុះឈ្មោះតាមតំណណែនាំរបស់យើង។`,
                            `Choose a broker and select “Create account” to register through our referral link.`,
                          ),
                        })
                      : E
                        ? (0, q.jsx)(`p`, {
                            children: e(
                              `បន្ថែមឈ្មោះ Broker និងតំណចុះឈ្មោះរបស់អ្នក។ អ្នកអាចរក្សាទុកជាព្រាង រួចផ្សាយនៅពេលរួចរាល់។`,
                              `Add a broker and your registration link. Save a draft or publish it when you’re ready.`,
                            ),
                          })
                        : !i && n
                          ? (0, q.jsxs)(`div`, {
                              className: `br-soon`,
                              children: [
                                (0, q.jsx)(A, { size: 19 }),
                                e(
                                  `តំណចុះឈ្មោះនឹងមាននៅទីនេះឆាប់ៗនេះ។`,
                                  `Registration links will be available here soon.`,
                                ),
                              ],
                            })
                          : null,
                  ],
                }),
                (0, q.jsx)(Os, {}),
              ],
            }),
            n?.canManage &&
              (0, q.jsxs)(`div`, {
                className: `br-actions`,
                children: [
                  (0, q.jsx)(`h2`, {
                    children: E
                      ? e(`គ្រប់គ្រង Broker`, `Manage brokers`)
                      : e(`ទិដ្ឋភាពអ្នកចូលមើល`, `Visitor preview`),
                  }),
                  (0, q.jsx)(`div`, { className: `grow` }),
                  (0, q.jsxs)(`button`, {
                    className: `outline`,
                    onClick: () => {
                      (f(!d), T(``));
                    },
                    children: [
                      d
                        ? (0, q.jsx)(De, { size: 17 })
                        : (0, q.jsx)(te, { size: 18 }),
                      d
                        ? e(`ត្រឡប់ទៅកែប្រែ`, `Back to editor`)
                        : e(`មើលជាភ្ញៀវ`, `View as visitor`),
                    ],
                  }),
                  E &&
                    (0, q.jsxs)(`button`, {
                      className: `primary`,
                      onClick: () => m(ws()),
                      children: [(0, q.jsx)(_e, { size: 19 }), M],
                    }),
                ],
              }),
            i
              ? (0, q.jsxs)(`div`, {
                  className: `br-message`,
                  role: `alert`,
                  children: [
                    e(`មិនអាចផ្ទុកបញ្ជី Broker បានទេ។`, `Unable to load brokers.`),
                    (0, q.jsxs)(`button`, {
                      className: `outline`,
                      onClick: ne,
                      children: [
                        (0, q.jsx)(ye, { size: 16 }),
                        e(`សាកម្តងទៀត`, `Retry`),
                      ],
                    }),
                  ],
                })
              : n
                ? null
                : (0, q.jsx)(`div`, {
                    className: `br-message`,
                    role: `status`,
                    children: e(`កំពុងផ្ទុក…`, `Loading…`),
                  }),
            E &&
              w &&
              (0, q.jsxs)(`div`, {
                className: `br-saved`,
                role: `status`,
                children: [(0, q.jsx)(C, { size: 17 }), w],
              }),
            D.length > 0 &&
              (0, q.jsx)(`div`, {
                className: `br-grid` + (D.length === 1 ? ` single` : ``),
                children: D.map((t) =>
                  (0, q.jsx)(
                    ks,
                    { item: t, t: e, children: E ? L(t) : null },
                    t.id,
                  ),
                ),
              }),
            O &&
              (0, q.jsxs)(`div`, {
                className: `br-referral`,
                children: [
                  (0, q.jsx)(ie, { size: 18 }),
                  e(
                    `Angkor Trading Community អាចទទួលបានកម្រៃ ប្រសិនបើអ្នកចុះឈ្មោះតាមតំណណែនាំទាំងនេះ។`,
                    `Angkor Trading Community may receive a commission if you register through these links.`,
                  ),
                ],
              }),
            (0, q.jsx)(As, { t: e }),
            (0, q.jsxs)(`div`, {
              className: `br-bottom`,
              children: [
                (0, q.jsxs)(`div`, {
                  className: `br-disclosure`,
                  children: [
                    (0, q.jsx)(I, { size: 18 }),
                    (0, q.jsx)(`span`, {
                      children: e(
                        `ការជួញដូរ Forex និង CFD មានហានិភ័យខាតបង់។ សូមពិនិត្យលក្ខខណ្ឌរបស់ Broker មុនបង្កើតគណនី។`,
                        `Forex and CFD trading involves risk of loss. Check the broker’s terms before opening an account.`,
                      ),
                    }),
                  ],
                }),
                n?.signIn &&
                  (0, q.jsxs)(`a`, {
                    className: `br-owner`,
                    target: `_top`,
                    href: n.signIn,
                    children: [
                      (0, q.jsx)(ae, { size: 15 }),
                      e(`ម្ចាស់គេហទំព័រ`, `Owner sign-in`),
                    ],
                  }),
                n?.hasPersonalLinks &&
                  !d &&
                  (0, q.jsxs)(`button`, {
                    className: `br-owner`,
                    onClick: () => u(!0),
                    children: [
                      (0, q.jsx)(ae, { size: 15 }),
                      e(`តំណផ្ទាល់ខ្លួន`, `My private links`),
                    ],
                  }),
              ],
            }),
            E &&
              p &&
              (0, q.jsx)(J, {
                title: p.id ? e(`កែព័ត៌មាន Broker`, `Edit broker`) : M,
                close: k,
                wide: !0,
                children: (0, q.jsxs)(`form`, {
                  onSubmit: (e) => {
                    (e.preventDefault(), re(p, `save`, !0));
                  },
                  children: [
                    (0, q.jsxs)(`div`, {
                      className: `br-edit`,
                      children: [
                        (0, q.jsxs)(`div`, {
                          className: `br-fields`,
                          children: [
                            (0, q.jsxs)(`label`, {
                              className: `field`,
                              children: [
                                e(`ឈ្មោះ Broker`, `Broker name`),
                                (0, q.jsx)(`input`, {
                                  autoFocus: !0,
                                  value: p.name,
                                  name: `broker`,
                                  required: !0,
                                  maxLength: 80,
                                  onChange: (e) => F({ name: e.target.value }),
                                }),
                              ],
                            }),
                            (0, q.jsxs)(`label`, {
                              className: `field`,
                              children: [
                                `Referral Link`,
                                (0, q.jsx)(`input`, {
                                  type: `text`,
                                  inputMode: `url`,
                                  required: !0,
                                  value: p.url,
                                  autoCapitalize: `none`,
                                  spellCheck: !1,
                                  autoCorrect: `off`,
                                  maxLength: 4096,
                                  placeholder: `https://`,
                                  onChange: (e) => F({ url: e.target.value }),
                                }),
                              ],
                            }),
                            (0, q.jsxs)(`label`, {
                              className: `field`,
                              children: [
                                e(
                                  `សេចក្ដីពិពណ៌នា (បើមាន)`,
                                  `Description (optional)`,
                                ),
                                (0, q.jsx)(`textarea`, {
                                  value: p.description,
                                  rows: 3,
                                  maxLength: 380,
                                  onChange: (e) =>
                                    F({ description: e.target.value }),
                                }),
                              ],
                            }),
                            (0, q.jsxs)(`label`, {
                              className: `field`,
                              children: [
                                e(`កម្មវិធីជួញដូរ (បើមាន)`, `Platform (optional)`),
                                (0, q.jsx)(`select`, {
                                  value: p.platform,
                                  onChange: (e) =>
                                    F({ platform: e.target.value }),
                                  children: Cs.map((t) =>
                                    (0, q.jsx)(
                                      `option`,
                                      {
                                        value: t,
                                        children: t || e(`មិនបង្ហាញ`, `None`),
                                      },
                                      t,
                                    ),
                                  ),
                                }),
                              ],
                            }),
                            (0, q.jsxs)(`div`, {
                              className: `br-colors`,
                              children: [
                                (0, q.jsx)(`span`, {
                                  children: e(`ពណ៌កាត`, `Card color`),
                                }),
                                Ss.map((e) =>
                                  (0, q.jsx)(
                                    `button`,
                                    {
                                      type: `button`,
                                      "data-accent": e,
                                      "aria-pressed": e === p.accent,
                                      "aria-label": e,
                                      onClick: () => F({ accent: e }),
                                      children:
                                        e === p.accent &&
                                        (0, q.jsx)(C, { size: 16 }),
                                    },
                                    e,
                                  ),
                                ),
                              ],
                            }),
                          ],
                        }),
                        (0, q.jsxs)(`div`, {
                          className: `br-preview`,
                          children: [
                            (0, q.jsx)(`h3`, {
                              children: e(`មើលកាតជាមុន`, `Card preview`),
                            }),
                            (0, q.jsx)(ks, { item: p, t: e, preview: !0 }),
                            (0, q.jsx)(`small`, {
                              children: e(
                                `ពេលផ្សាយ អ្នកចូលមើលទាំងអស់អាចចុចតំណនេះ។ សូមពិនិត្យឈ្មោះគេហទំព័រ និងលេខកូដណែនាំជាមុន។`,
                                `Publishing makes this link available to all visitors. Check the domain and referral code first.`,
                              ),
                            }),
                          ],
                        }),
                      ],
                    }),
                    y &&
                      (0, q.jsx)(`div`, {
                        className: `neg`,
                        role: `alert`,
                        children: y,
                      }),
                    (0, q.jsxs)(`div`, {
                      className: `br-form-actions`,
                      children: [
                        !p.published &&
                          (0, q.jsx)(`button`, {
                            type: `button`,
                            className: `outline`,
                            disabled: _,
                            onClick: () => re(p, `save`, !1),
                            children: e(`រក្សាទុកជាព្រាង`, `Save draft`),
                          }),
                        (0, q.jsxs)(`button`, {
                          className: `primary`,
                          disabled: _,
                          children: [
                            (0, q.jsx)(N, { size: 18 }),
                            _
                              ? `…`
                              : p.published
                                ? e(`ផ្សាយការកែប្រែ`, `Publish changes`)
                                : P,
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
              }),
            E &&
              h &&
              (0, q.jsxs)(J, {
                title:
                  h.action === `remove`
                    ? e(`លុបកាតនេះ?`, `Delete this card?`)
                    : e(`ផ្អាកការផ្សាយ?`, `Unpublish this card?`),
                close: k,
                children: [
                  (0, q.jsx)(`h3`, { children: h.item.name }),
                  (0, q.jsx)(`p`, {
                    children:
                      h.action === `remove`
                        ? e(
                            `កាត និងតំណនេះនឹងត្រូវលុបជាអចិន្ត្រៃយ៍។`,
                            `This card and its link will be permanently removed.`,
                          )
                        : e(
                            `កាតនេះនឹងត្រូវរក្សាទុកជាព្រាង។ អ្នកអាចផ្សាយវាម្តងទៀតនៅពេលក្រោយ។`,
                            `The card will return to drafts. You can publish it again later.`,
                          ),
                  }),
                  y &&
                    (0, q.jsx)(`div`, {
                      className: `neg`,
                      role: `alert`,
                      children: y,
                    }),
                  (0, q.jsxs)(`div`, {
                    className: `br-form-actions`,
                    children: [
                      (0, q.jsx)(`button`, {
                        className: `outline`,
                        disabled: _,
                        onClick: k,
                        children: e(`បោះបង់`, `Cancel`),
                      }),
                      (0, q.jsx)(`button`, {
                        className:
                          `primary ` +
                          (h.action === `remove` ? `br-confirm-remove` : ``),
                        disabled: _,
                        onClick: () => re(h.item, h.action),
                        children:
                          h.action === `remove`
                            ? e(`លុបកាត`, `Delete card`)
                            : e(`ផ្អាកការផ្សាយ`, `Unpublish`),
                      }),
                    ],
                  }),
                ],
              }),
          ],
        }),
      });
}
function Ms({ t: e, session: t, close: n, set: r }) {
  let [i, a] = (0, l.useState)(!1),
    [o, s] = (0, l.useState)(``);
  return (0, q.jsx)(J, {
    title: e(`ភ្ជាប់ MetaTrader 5`, `Connect MetaTrader 5`),
    close: n,
    children: t
      ? (0, q.jsxs)(q.Fragment, {
          children: [
            (0, q.jsxs)(`p`, { children: [t.account, ` · `, t.currency] }),
            (0, q.jsx)(`button`, {
              className: `primary`,
              onClick: () => r(null),
              children: e(`ផ្តាច់ការភ្ជាប់`, `Disconnect`),
            }),
          ],
        })
      : (0, q.jsxs)(q.Fragment, {
          children: [
            (0, q.jsxs)(`p`, {
              className: `hint`,
              children: [
                (0, q.jsx)(Te, { size: 19 }),
                e(
                  `អានតែទិន្នន័យ។ មិនត្រូវបញ្ចូលលេខសម្ងាត់ MT5 នៅទីនេះទេ។`,
                  `Read only. Never enter your MT5 password here.`,
                ),
              ],
            }),
            (0, q.jsxs)(`ol`, {
              children: [
                (0, q.jsx)(`li`, {
                  children: e(
                    `បើក MT5 លើ Windows ហើយចូលគណនីដែលអ្នកចង់មើល។ គួរប្រើ Investor Login។`,
                    `Open MT5 on Windows. Sign in to the right account, preferably with investor access.`,
                  ),
                }),
                (0, q.jsx)(`li`, {
                  children: e(
                    `ទាញយក និងពន្លាឯកសារ Bridge។ បើក Start.cmd លើកុំព្យូទ័រដដែល។ ត្រូវមាន Python 64-bit។`,
                    `Extract the bridge and run Start.cmd on the same PC. Requires 64-bit Python.`,
                  ),
                }),
                (0, q.jsx)(`li`, {
                  children: e(
                    `ចម្លងកូដដែលបង្ហាញក្នុងផ្ទាំង Bridge។ អនុញ្ញាត Local network access ប្រសិនបើ Browser សួរ។`,
                    `Paste the code from the bridge window. Allow local network access if your browser prompts you.`,
                  ),
                }),
              ],
            }),
            (0, q.jsxs)(`a`, {
              className: `outline`,
              href: `/Angkor-MT5-Bridge.zip`,
              download: !0,
              children: [(0, q.jsx)(M, { size: 17 }), ` Windows Bridge (.zip)`],
            }),
            (0, q.jsxs)(`form`, {
              onSubmit: async (t) => {
                t.preventDefault();
                let n = String(
                  new FormData(t.currentTarget).get(`token`),
                ).trim();
                (a(!0), s(``));
                try {
                  let e = await Ue(n, `status`);
                  if (!e.account || !e.currency) throw Error();
                  r({ token: n, account: e.account, currency: e.currency });
                } catch {
                  s(
                    e(
                      `មិនអាចភ្ជាប់បាន។ សូមពិនិត្យកូដ កម្មវិធី Bridge និងការអនុញ្ញាត Local network នៅលើ Windows។`,
                      `Unable to connect. Check the code, running bridge and browser local network permission.`,
                    ),
                  );
                } finally {
                  a(!1);
                }
              },
              children: [
                (0, q.jsxs)(`label`, {
                  className: `field`,
                  children: [
                    `Bridge code`,
                    (0, q.jsx)(`input`, {
                      required: !0,
                      name: `token`,
                      autoComplete: `off`,
                      type: `password`,
                      pattern: `ATC-[A-Za-z0-9_\\-]{32}`,
                      title: `ATC- plus 32 characters`,
                      placeholder: `ATC-…`,
                    }),
                  ],
                }),
                o && (0, q.jsx)(`small`, { className: `neg`, children: o }),
                (0, q.jsx)(`button`, {
                  disabled: i,
                  className: `primary`,
                  children: i ? `…` : e(`ភ្ជាប់ MT5`, `Connect MT5`),
                }),
              ],
            }),
            (0, q.jsx)(`small`, {
              children: e(
                `កូដប្រើសម្រាប់ផ្ទាំងនេះប៉ុណ្ណោះ។ បិទ Bridge ដើម្បីបញ្ឈប់ការភ្ជាប់។`,
                `The code stays in this tab. Close the bridge to revoke access.`,
              ),
            }),
          ],
        }),
  });
}
function Ns({ id: e }) {
  return (0, q.jsx)(e === `light` ? Ae : e === `midnight` ? V : L, {
    size: 20,
  });
}
function Ps({ t: e, id: t, choose: n, close: r }) {
  return (0, q.jsxs)(J, {
    title: e(`រូបរាង និងពណ៌`, `Appearance`),
    close: r,
    children: [
      (0, q.jsx)(`div`, {
        className: `themes`,
        children: Object.keys(rt).map((r) => {
          let i = rt[r];
          return (0, q.jsxs)(
            `button`,
            {
              "aria-pressed": t === r,
              className: `themeChoice`,
              onClick: () => n(r),
              children: [
                (0, q.jsxs)(`svg`, {
                  viewBox: `0 0 104 67`,
                  "aria-hidden": `true`,
                  width: `104`,
                  height: `67`,
                  children: [
                    (0, q.jsx)(`rect`, {
                      width: `104`,
                      height: `67`,
                      rx: `9`,
                      fill: i.canvas,
                    }),
                    (0, q.jsx)(`path`, {
                      d: `M0 13H104M15 13V67`,
                      stroke: i.grid,
                      strokeWidth: `1.5`,
                    }),
                    (0, q.jsx)(`rect`, {
                      x: `5`,
                      y: `5`,
                      width: `19`,
                      height: `4`,
                      rx: `2`,
                      fill: i.accent,
                    }),
                    (0, q.jsx)(`rect`, {
                      x: `79`,
                      y: `4`,
                      width: `19`,
                      height: `6`,
                      rx: `2`,
                      fill: i.accent,
                    }),
                    [18, 31, 44].map((e) =>
                      (0, q.jsx)(
                        `rect`,
                        {
                          x: `4`,
                          y: e,
                          width: `7`,
                          height: `7`,
                          rx: `2`,
                          fill: e === 18 ? i.accent : i.grid,
                        },
                        e,
                      ),
                    ),
                    [48, 43, 38, 42, 44, 34, 29, 32, 27].map((e, t) =>
                      (0, q.jsxs)(
                        `g`,
                        {
                          stroke: t === 3 || t === 4 || t === 7 ? i.down : i.up,
                          children: [
                            (0, q.jsx)(`path`, {
                              d: `M` + (26 + 8 * t) + ` ` + (e - 8) + `v17`,
                            }),
                            (0, q.jsx)(`path`, {
                              d: `M` + (26 + 8 * t) + ` ` + (e - 4) + `v9`,
                              strokeWidth: `4.5`,
                            }),
                          ],
                        },
                        t,
                      ),
                    ),
                  ],
                }),
                (0, q.jsxs)(`span`, {
                  children: [
                    (0, q.jsx)(`strong`, { children: i.name }),
                    (0, q.jsx)(`small`, {
                      children:
                        r === `light`
                          ? e(`ស ប្រផេះស្រាល និងខៀវ`, `White, mist gray and blue`)
                          : r === `midnight`
                            ? e(`ខៀវចាស់ និងខៀវភ្លឺ`, `Navy and bright blue`)
                            : e(`ខ្មៅ និងបៃតងខ្ចី`, `Charcoal and mint`),
                    }),
                  ],
                }),
                (0, q.jsx)(`i`, {
                  children:
                    t === r && (0, q.jsx)(C, { size: 14, strokeWidth: 3 }),
                }),
              ],
            },
            r,
          );
        }),
      }),
      (0, q.jsx)(`small`, {
        children: e(
          `ជម្រើសពណ៌ត្រូវបានរក្សាទុកក្នុង Browser នេះ។`,
          `Your browser will remember this theme.`,
        ),
      }),
    ],
  });
}
var Fs = [`chart`, `lessons`, `news`, `calendar`, `brokers`],
  Is = Object.keys(G).slice(0, 7);
function Ls() {
  let [e, t] = (0, l.useState)(0),
    [n, r] = (0, l.useState)(!0),
    [i, a] = (0, l.useState)(`XAUUSD`),
    [o, s] = (0, l.useState)(`1h`),
    [c, u] = (0, l.useState)(!1),
    [d, f] = (0, l.useState)(!1),
    [p, m] = (0, l.useState)(``),
    [h, g] = (0, l.useState)(!1),
    [_, y] = (0, l.useState)(!0),
    [b, T] = (0, l.useState)(!1),
    [E, D] = (0, l.useState)(Is),
    [O, A] = (0, l.useState)(null),
    [j, M] = (0, l.useState)(`light`),
    P = rt[j],
    { quotes: ee, problem: te } = fs(i, E, O, e === 0 && !c),
    I = (e, t) => (n ? e : t),
    L = [
      I(`ក្រាហ្វតម្លៃ`, `Charts`),
      I(`មេរៀនវីដេអូ`, `Lessons`),
      I(`ព័ត៌មានទីផ្សារ`, `Market News`),
      I(`ប្រតិទិន P&L`, `P&L Calendar`),
      I(`ណែនាំ Broker`, `Brokers`),
    ],
    ie = [
      I(`ក្រាហ្វ`, `Chart`),
      I(`មេរៀន`, `Lessons`),
      I(`ព័ត៌មាន`, `News`),
      I(`ប្រតិទិន`, `Calendar`),
      `Broker`,
    ],
    ae = [x, F, ue, v, re],
    R = () => m(``);
  ((0, l.useEffect)(() => {
    let e = () => {
      (location.hash === `#tradingview` && u(!0),
        t(Math.max(Fs.indexOf(location.hash.slice(1)), 0)),
        T(!1),
        g(!1),
        R());
    };
    (e(),
      window.addEventListener(`hashchange`, e),
      r(qe(`khmer`, !0)),
      M(it(qe(`appearance`, `light`))));
    let n = qe(`symbols`, Is);
    Array.isArray(n) && D(n.filter((e) => Object.hasOwn(G, e)));
    let i = qe(`sym`, `XAUUSD`),
      o = qe(`tf`, `1h`);
    (Object.hasOwn(G, i) && a(i),
      Object.hasOwn(ze, o) && s(o),
      f(qe(`fold`, !1)));
    let c = (e) => {
      document.querySelector(`dialog[open]`) ||
        (e.key === `Escape` && (T(!1), g(!1)),
        (e.metaKey || e.ctrlKey) &&
          e.key.toLowerCase() === `k` &&
          (e.preventDefault(), m(`symbol`)));
    };
    return (
      window.addEventListener(`keydown`, c),
      () => {
        (window.removeEventListener(`hashchange`, e),
          window.removeEventListener(`keydown`, c));
      }
    );
  }, []),
    (0, l.useEffect)(() => {
      document.documentElement.lang = n ? `km` : `en`;
    }, [n]));
  function oe(t) {
    (a(t), Je(`sym`, t), T(!1), e !== 0 && (location.hash = `chart`));
  }
  function z(e) {
    (M(e), Je(`appearance`, e), R());
  }
  function B(e) {
    (D(e), Je(`symbols`, e));
  }
  function se() {
    B(E.includes(i) ? E.filter((e) => e !== i) : [i, ...E]);
  }
  function V() {
    (Je(`khmer`, !n), r(!n));
  }
  function le() {
    window.innerWidth <= 1050 ? T(!0) : y(!_);
  }
  (0, l.useEffect)(() => {
    let e = matchMedia(`(min-width: 1051px)`),
      t = () => {
        e.matches && T(!1);
      };
    return (
      e.addEventListener(`change`, t),
      () => e.removeEventListener(`change`, t)
    );
  }, []);
  let de = c ? `TradingView` : O ? `MT5` : I(`ទិន្នន័យសាកល្បង`, `Demo data`),
    W = (0, q.jsxs)(`button`, {
      className: `feed ` + (O && !c ? `connected` : ``),
      title: I(`ប្រភពទិន្នន័យ`, `Chart source`),
      onClick: () => m(`feed`),
      children: [
        (0, q.jsx)(`i`, {}),
        (0, q.jsx)(`span`, { children: de }),
        (0, q.jsx)(`span`, {
          className: `short`,
          children: O && !c ? `MT5` : c ? `TradingView` : `Demo`,
        }),
        (0, q.jsx)(w, { size: 14 }),
      ],
    });
  return (0, q.jsxs)(`main`, {
    "data-theme": j,
    className:
      `app ` +
      (n ? `kh ` : `en `) +
      (d ? `fold ` : ``) +
      (h ? `full ` : ``) +
      (_ ? `` : `nowatch `) +
      (b ? `narrow ` : ``),
    children: [
      b &&
        (0, q.jsx)(`button`, {
          "aria-label": `Close menu`,
          className: `veil`,
          onClick: () => T(!1),
        }),
      (0, q.jsxs)(`header`, {
        className: `masthead`,
        children: [
          (0, q.jsxs)(`a`, {
            className: `brand`,
            href: `#chart`,
            children: [
              (0, q.jsx)(`img`, { src: `/favicon.svg`, alt: `` }),
              (0, q.jsxs)(`span`, {
                children: [
                  (0, q.jsx)(`b`, { children: `ANGKOR` }),
                  (0, q.jsx)(`small`, { children: `TRADING COMMUNITY` }),
                ],
              }),
            ],
          }),
          (0, q.jsxs)(`button`, {
            className: `searchbox`,
            "aria-label": `Search symbols`,
            onClick: () => m(`symbol`),
            children: [
              (0, q.jsx)(Se, { size: 18 }),
              (0, q.jsx)(`span`, {
                children: I(`ស្វែងរកគូរូបិយប័ណ្ណ`, `Search symbols`),
              }),
              (0, q.jsx)(`kbd`, { children: `Ctrl K` }),
            ],
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          (0, q.jsxs)(`button`, {
            className: `themeToggle`,
            title: `Theme`,
            "aria-label": I(`ប្ដូរពណ៌`, `Change theme`),
            onClick: () => m(`theme`),
            children: [
              (0, q.jsx)(Ns, { id: j }),
              (0, q.jsx)(`span`, { children: P.name }),
              (0, q.jsx)(w, { size: 14 }),
            ],
          }),
          (0, q.jsxs)(`button`, {
            className: `lang`,
            title: `Language`,
            "aria-label": n ? `ខ្មែរ` : `EN`,
            onClick: () => m(`lang`),
            children: [
              (0, q.jsx)(`img`, {
                alt: ``,
                src: n ? `/flags/kh.svg` : `/flags/gb.svg`,
              }),
              n ? `ខ្មែរ` : `EN`,
              (0, q.jsx)(w, { size: 14 }),
            ],
          }),
          (0, q.jsx)(`i`, { className: `sep` }),
          (0, q.jsxs)(`button`, {
            className: O ? `outline linked` : `primary connect`,
            onClick: () => m(`connect`),
            children: [
              O ? (0, q.jsx)(Pe, { size: 17 }) : (0, q.jsx)(ge, { size: 18 }),
              (0, q.jsx)(`span`, {
                children: O ? O.account : I(`ភ្ជាប់ MT5`, `Connect MT5`),
              }),
              (0, q.jsx)(`span`, { className: `short`, children: `MT5` }),
            ],
          }),
          (0, q.jsx)(`button`, {
            className: `ic mobilePrefs`,
            title: `Settings`,
            onClick: () => m(`prefs`),
            children: (0, q.jsx)(we, {}),
          }),
        ],
      }),
      (0, q.jsxs)(`aside`, {
        className: `sidebar`,
        children: [
          (0, q.jsx)(`nav`, {
            children: L.map((t, n) => {
              let r = ae[n];
              return (0, q.jsxs)(
                `a`,
                {
                  href: `#` + Fs[n],
                  title: t,
                  "aria-label": t,
                  className: e === n ? `active` : ``,
                  "aria-current": e === n ? `page` : void 0,
                  children: [
                    (0, q.jsx)(r, { size: 23 }),
                    (0, q.jsx)(`span`, { children: ie[n] }),
                  ],
                },
                n,
              );
            }),
          }),
          (0, q.jsx)(`div`, { className: `grow` }),
          (0, q.jsxs)(`div`, {
            className: `utility`,
            children: [
              (0, q.jsxs)(`button`, {
                title: `Help`,
                onClick: () => m(`help`),
                children: [
                  (0, q.jsx)(k, {}),
                  (0, q.jsx)(`span`, { children: I(`ជំនួយ`, `Help`) }),
                ],
              }),
              (0, q.jsxs)(`button`, {
                title: `Settings`,
                onClick: () => m(`prefs`),
                children: [
                  (0, q.jsx)(we, {}),
                  (0, q.jsx)(`span`, { children: I(`ការកំណត់`, `Settings`) }),
                ],
              }),
              (0, q.jsx)(`button`, {
                className: `collapse`,
                "aria-label": `Toggle navigation`,
                title: I(`ប្ដូរទំហំម៉ឺនុយ`, `Resize menu`),
                onClick: () => {
                  (f(!d), Je(`fold`, !d));
                },
                children: d ? (0, q.jsx)(U, {}) : (0, q.jsx)(fe, {}),
              }),
            ],
          }),
        ],
      }),
      (0, q.jsx)(`div`, {
        className: `content`,
        children:
          e === 0
            ? (0, q.jsx)(`div`, {
                className: `terminal`,
                children: c
                  ? (0, q.jsx)(ms, {
                      sym: i,
                      tf: o,
                      choose: () => m(`symbol`),
                      t: I,
                      full: h,
                      theme: P,
                      feed: W,
                      expand: () => g(!h),
                    })
                  : (0, q.jsxs)(q.Fragment, {
                      children: [
                        (0, q.jsx)(ls, {
                          sym: i,
                          tf: o,
                          t: I,
                          session: O,
                          choose: m,
                          setTF: (e) => {
                            (s(e), Je(`tf`, e));
                          },
                          full: h,
                          expand: () => g(!h),
                          watch: le,
                          theme: P,
                          quote: ee[i],
                          feed: W,
                          favorite: E.includes(i),
                          star: se,
                        }),
                        (0, q.jsx)(ps, {
                          sym: i,
                          t: I,
                          quotes: ee,
                          problem: te,
                          symbols: E,
                          select: oe,
                          manage: () => m(`watch`),
                          hide: () => {
                            (T(!1), innerWidth > 1050 && y(!1));
                          },
                        }),
                      ],
                    }),
              })
            : e === 4
              ? (0, q.jsx)(js, {
                  t: I,
                  children: (0, q.jsx)(xs, {
                    tab: e,
                    route: Fs[e],
                    heading: I(`តំណ Broker ផ្ទាល់ខ្លួន`, `My private broker links`),
                    theme: P,
                    t: I,
                    session: O,
                    connect: () => m(`connect`),
                  }),
                })
              : (0, q.jsx)(xs, {
                  tab: e,
                  route: Fs[e],
                  heading: L[e],
                  theme: P,
                  t: I,
                  session: O,
                  connect: () => m(`connect`),
                }),
      }),
      p === `theme` && (0, q.jsx)(Ps, { t: I, id: j, close: R, choose: z }),
      (p === `watch` || p === `symbol`) &&
        (0, q.jsx)(us, {
          sym: i,
          t: I,
          symbols: E,
          setSymbols: B,
          select: oe,
          manage: p === `watch`,
          close: R,
        }),
      p === `lang` &&
        (0, q.jsx)(J, {
          title: `ភាសា · Language`,
          close: R,
          children: [!0, !1].map((e) =>
            (0, q.jsxs)(
              `button`,
              {
                className: `option`,
                onClick: () => {
                  (n !== e && V(), R());
                },
                children: [
                  (0, q.jsx)(`img`, {
                    width: `22`,
                    style: { borderRadius: `100%` },
                    src: e ? `/flags/kh.svg` : `/flags/gb.svg`,
                    alt: ``,
                  }),
                  e ? `ខ្មែរ` : `English`,
                  n === e && (0, q.jsx)(C, {}),
                ],
              },
              String(e),
            ),
          ),
        }),
      p === `feed` &&
        (0, q.jsxs)(J, {
          title: I(`ប្រភពទិន្នន័យ`, `Chart source`),
          close: R,
          children: [
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => {
                (A(null),
                  u(!1),
                  location.hash === `#tradingview` &&
                    history.replaceState(null, ``, `#chart`),
                  R());
              },
              children: [
                (0, q.jsx)(ne, {}),
                (0, q.jsxs)(`span`, {
                  children: [
                    I(`សាកល្បង`, `Demo data`),
                    (0, q.jsx)(`small`, {
                      children: I(
                        `តម្លៃគំរូសម្រាប់ហាត់គូសក្រាហ្វ`,
                        `Simulated prices for drawing practice`,
                      ),
                    }),
                  ],
                }),
                !c && !O && (0, q.jsx)(C, {}),
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => {
                (u(!0), R());
              },
              children: [
                (0, q.jsx)(S, {}),
                (0, q.jsxs)(`span`, {
                  children: [
                    `TradingView`,
                    (0, q.jsx)(`small`, {
                      children: I(
                        `បើក Widget ជាមួយឧបករណ៍របស់ TradingView`,
                        `Open the official advanced chart widget`,
                      ),
                    }),
                  ],
                }),
                c && (0, q.jsx)(C, {}),
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => {
                O ? (u(!1), R()) : m(`connect`);
              },
              children: [
                (0, q.jsx)(ce, {}),
                (0, q.jsxs)(`span`, {
                  children: [
                    `MetaTrader 5`,
                    (0, q.jsx)(`small`, {
                      children: I(
                        `ទិន្នន័យពី MT5 តាម Windows Bridge`,
                        `Read-only from your Windows terminal`,
                      ),
                    }),
                  ],
                }),
                O && !c && (0, q.jsx)(C, {}),
              ],
            }),
            O &&
              (0, q.jsx)(`small`, {
                children: I(
                  `ប្ដូរទៅសាកល្បងនឹងផ្តាច់ MT5។`,
                  `Switching to Demo disconnects MT5.`,
                ),
              }),
          ],
        }),
      p === `connect` &&
        (0, q.jsx)(Ms, {
          t: I,
          session: O,
          close: R,
          set: (e) => {
            (A(e),
              u(!1),
              location.hash === `#tradingview` &&
                history.replaceState(null, ``, `#chart`),
              R());
          },
        }),
      p === `prefs` &&
        (0, q.jsxs)(J, {
          title: I(`ការកំណត់`, `Settings`),
          close: R,
          children: [
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`theme`),
              children: [
                (0, q.jsx)(H, {}),
                ` `,
                I(`រូបរាង និងពណ៌`, `Appearance`),
                ` · `,
                P.name,
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`help`),
              children: [
                (0, q.jsx)(k, {}),
                ` `,
                I(`របៀបប្រើប្រាស់`, `Help & guide`),
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: V,
              children: [
                (0, q.jsx)(N, {}),
                n ? `Switch to English` : `ប្ដូរទៅភាសាខ្មែរ`,
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`connect`),
              children: [
                (0, q.jsx)(ge, {}),
                ` `,
                O ? O.account : I(`ភ្ជាប់ MT5`, `Connect MT5`),
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`feed`),
              children: [
                (0, q.jsx)(x, {}),
                ` `,
                I(`ប្រភពទិន្នន័យ`, `Chart source`),
                ` · `,
                de,
              ],
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`watch`),
              children: [
                (0, q.jsx)(pe, {}),
                ` `,
                I(`កែបញ្ជីតាមដាន`, `Edit watchlist`),
              ],
            }),
            (0, q.jsx)(`p`, {
              className: `muted`,
              children: I(
                `កំណត់ត្រាផ្ទាល់ខ្លួនរបស់អ្នកត្រូវបានរក្សាទុកតាមគណនី។ ទិន្នន័យពី Bridge បង្ហាញតែក្នុងកម្មវិធីរុករកនេះ។`,
                `Your entries are saved to your account. Bridge data stays in this browser session.`,
              ),
            }),
          ],
        }),
      p === `help` &&
        (0, q.jsxs)(J, {
          title: I(`របៀបប្រើប្រាស់`, `Quick guide`),
          close: R,
          children: [
            (0, q.jsx)(`p`, {
              children: I(
                `ចុចលើស្លាកទិន្នន័យនៅខាងលើក្រាហ្វ ដើម្បីប្ដូររវាងទិន្នន័យសាកល្បង TradingView និង MT5។`,
                `Use the source menu above the chart to switch between Demo, TradingView and MT5.`,
              ),
            }),
            (0, q.jsx)(`p`, {
              children: I(
                `ជ្រើសឧបករណ៍ ហើយចុចពីរចំណុច ឬអូសលើក្រាហ្វ។ ចុចលើគំនូរដើម្បីផ្លាស់ទី ប្ដូរពណ៌ ឬលុប។ ចុច Esc ដើម្បីបោះបង់ និង Ctrl + Z ដើម្បីត្រឡប់ក្រោយ។`,
                `Select a drawing tool, then drag or click two points on the chart. Select a drawing to move, recolor or delete it. Esc cancels and Ctrl + Z undoes.`,
              ),
            }),
            (0, q.jsx)(`p`, {
              children: I(
                `ទិន្នន័យសាកល្បងសម្រាប់ហាត់ប៉ុណ្ណោះ។ គេហទំព័រនេះមិនផ្ញើបញ្ជាទិញឬលក់ទេ។`,
                `Demo prices are for practice. This site cannot place orders.`,
              ),
            }),
            (0, q.jsxs)(`button`, {
              className: `option`,
              onClick: () => m(`connect`),
              children: [
                (0, q.jsx)(ce, {}),
                ` `,
                I(`របៀបភ្ជាប់ MT5`, `How to connect MT5`),
              ],
            }),
            (0, q.jsxs)(`small`, {
              children: [
                `TradingView Lightweight Charts™ © 2025–2026 `,
                (0, q.jsx)(`a`, {
                  href: `https://www.tradingview.com/`,
                  target: `_blank`,
                  rel: `noopener`,
                  children: `TradingView, Inc.`,
                }),
              ],
            }),
          ],
        }),
    ],
  });
}
export { Ls as default };
