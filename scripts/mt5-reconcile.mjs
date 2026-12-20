// Compare the website's P&L with a History Report saved from MT5 itself. Reads both; changes nothing, sends nothing.
//   1. Connect the demo account on the website and open each month you want to check.
//   2. In your own MT5: History tab, right-click, All History, then right-click, Report, Open XML or HTML: save as HTML.
//   3. node scripts/mt5-reconcile.mjs "C:\path\ReportHistory.html" --zone UTC+3 [--member pilot-XXXXXXXX]
// --zone is the trade server's clock, the same value as server_timezone in the connector's config.json.
// The report must be in English (MT5: View, Languages, English). The login is never printed in full.
// Compared: every deal (profit, commission, swap, fee, volume, direction, time), the figures the calendar shows by day, week
// and month, account type, currency and balance. MT5's own "Gross Profit" in the report's results counts costs in; the website's
// does not. So gross figures are computed here from the report's deals, not read from that line.
// Exit code: 0 everything matches, 1 differences, 2 could not compare.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { fromMicro, toMicro } from "../lib/decimal.ts";
import { khParts, khWeekStart, zonedToUtc } from "../lib/time.ts";

class Stop extends Error {}

/** MT5 writes the report as UTF-16 with a byte order mark; a re-saved copy may be UTF-8. */
function text(file) {
  const b = readFileSync(file);
  if (b[0] === 0xff && b[1] === 0xfe) return b.toString("utf16le").slice(1);
  return b.toString("utf8").replace(/^\uFEFF/, "");
}

const clean = (html) =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
const COSTS = ["profit", "commission", "swap", "fee"];
const DIRECTIONS = ["in", "out", "in/out", "out by"]; // the same order as DEAL_ENTRY_* in MT5
const amount = (s) => toMicro(s.replace(/[\s\u00a0]/g, "") || "0");

/** The "Deals" table of an MT5 history report: one entry per deal, with the clock time exactly as printed. */
export function reportDeals(html) {
  const out = [];
  let columns = null;
  for (const [, row] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [];
    for (const [, attrs, inner] of row.matchAll(/<t[dh]([^>]*)>([\s\S]*?)<\/t[dh]>/gi)) {
      const span = Number(/colspan\s*=\s*"?(\d+)/i.exec(attrs)?.[1] || 1);
      cells.push(clean(inner), ...Array(span - 1).fill(""));
    }
    if (cells.includes("Deal") && cells.includes("Direction") && cells.includes("Profit")) {
      columns = Object.fromEntries(cells.map((c, i) => [c, i]).filter(([c]) => c));
      continue;
    }
    if (!columns) continue;
    const at = (name) => (columns[name] === undefined ? "" : (cells[columns[name]] ?? ""));
    const when = /^(\d{4})\.(\d\d)\.(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(at("Time"));
    if (!when || !/^\d+$/.test(at("Deal"))) {
      if (out.length) break; // the totals row ends the table
      continue;
    }
    const type = at("Type").toLowerCase();
    // A column an older MT5 does not print stays undefined: it is not compared, and never taken for zero.
    const money = Object.fromEntries(["Profit", "Commission", "Swap", "Fee"].map((k) => [k.toLowerCase(), columns[k] === undefined ? undefined : amount(at(k))]));
    out.push({
      ticket: at("Deal"),
      clock: when.slice(1).map(Number),
      type,
      trading: type === "buy" || type === "sell" || /commission/.test(type), // deposits, credit, corrections... are not P&L
      net: COSTS.reduce((sum, k) => sum + (money[k] ?? 0n), 0n),
      ...money,
      volume: Number(at("Volume").replace(/[\s\u00a0]/g, "")) || 0,
      entry: DIRECTIONS.includes(at("Direction").toLowerCase()) ? DIRECTIONS.indexOf(at("Direction").toLowerCase()) : undefined,
    });
  }
  return out;
}

/** Server clock -> UTC ms. Same zone names as the connector: UTC, UTC+3, Europe/Athens, NY+7. */
export function toUtc([y, mo, d, h, mi, s], zone) {
  const fixed = /^UTC([+-]\d{1,2}(?:\.5)?)?$/.exec(zone);
  if (fixed) return Date.UTC(y, mo - 1, d, h, mi, s) - Number(fixed[1] || 0) * 3600e3;
  const ny = /^NY([+-]\d{1,2})$/.exec(zone);
  const w = new Date(Date.UTC(y, mo - 1, d, h, mi, s) - (ny ? Number(ny[1]) * 3600e3 : 0));
  return zonedToUtc(w.getUTCFullYear(), w.getUTCMonth() + 1, w.getUTCDate(), w.getUTCHours(), w.getUTCMinutes(), ny ? "America/New_York" : zone) + s * 1000;
}

/** Compare by ticket and by Cambodia day, only for months the website finished reading. */
export function compare(report, site, months, zone) {
  const done = new Set(months);
  const days = {};
  const problems = [];
  const mine = new Map(site.map((d) => [d.ticket, d]));
  const skipped = new Set();
  let checked = 0;
  const add = (date, side, net) => ((days[date] ||= { report: 0n, site: 0n })[side] += net);
  for (const d of new Map(report.map((d) => [d.ticket, d])).values()) {
    const utc = toUtc(d.clock, zone);
    const date = khParts(utc).date;
    if (!done.has(date.slice(0, 7))) {
      skipped.add(date.slice(0, 7));
      // The website may have put this deal in a month we do check: then it stays in `mine` and is reported below.
      continue;
    }
    const s = mine.get(d.ticket);
    mine.delete(d.ticket);
    checked++;
    if (d.trading) add(date, "report", d.net);
    if (!s) {
      problems.push(`deal ${d.ticket} (${date}) is in the MT5 report but not on the website`);
      continue;
    }
    if (s.included) add(s.date, "site", s.net);
    if (!!s.included !== d.trading) problems.push(`deal ${d.ticket} (${date}): "${d.type}" is ${s.included ? "counted" : "not counted"} on the website`);
    else if (d.trading && s.net !== d.net) problems.push(`deal ${d.ticket} (${date}): MT5 ${fromMicro(d.net)}, website ${fromMicro(s.net)}`);
    else
      for (const k of COSTS) // also when the sum is right, and for deposits and withdrawals
        if (d[k] !== undefined && s[k] !== undefined && s[k] !== d[k]) problems.push(`deal ${d.ticket} (${date}): ${k} MT5 ${fromMicro(d[k])}, website ${fromMicro(s[k])}`);
    if (d.volume && s.volume !== undefined && Math.abs(s.volume - d.volume) > 1e-9) problems.push(`deal ${d.ticket} (${date}): volume MT5 ${d.volume}, website ${s.volume}`);
    if (d.entry !== undefined && s.entry != null && s.entry !== d.entry) problems.push(`deal ${d.ticket} (${date}): direction MT5 "${DIRECTIONS[d.entry]}", website "${DIRECTIONS[s.entry]}"`);
    if (s.utc !== utc) problems.push(`deal ${d.ticket}: the website's time differs by ${(s.utc - utc) / 3600e3} h from zone ${zone}`);
  }
  for (const s of mine.values()) {
    if (s.included) add(s.date, "site", s.net);
    problems.push(`deal ${s.ticket} (${s.date}) is on the website but not in the MT5 report for these months`);
  }
  return { days, problems, checked, skipped: [...skipped].sort(), trading: report.filter((d) => d.trading).length };
}

const FIGURES = ["gross profit", "gross loss", "commission", "swap", "fee", "net profit"];
/** The figures the website shows, computed from the report itself by the rules in docs/PANDL_RECONCILIATION.md. */
export function reportFigures(report, months, zone) {
  const done = new Set(months);
  const days = {};
  for (const d of new Map(report.map((d) => [d.ticket, d])).values()) {
    const date = khParts(toUtc(d.clock, zone)).date;
    if (!d.trading || !done.has(date.slice(0, 7))) continue;
    const t = (days[date] ||= Object.fromEntries(FIGURES.map((f) => [f, 0n])));
    const profit = d.profit ?? 0n;
    if (d.type !== "buy" && d.type !== "sell") t.commission += profit; // a separate commission posting is a cost, not a trade
    else if (profit > 0n) t["gross profit"] += profit;
    else t["gross loss"] += profit;
    t.commission += d.commission ?? 0n;
    t.swap += d.swap ?? 0n;
    t.fee += d.fee ?? 0n;
    t["net profit"] += d.net;
  }
  return days;
}

/** Add days up into weeks (Monday to Sunday), months or one total. `key` names the period of a day. */
export function addUp(days, key) {
  const out = {};
  for (const [date, t] of Object.entries(days).sort()) {
    const sum = (out[key(date)] ||= Object.fromEntries(FIGURES.map((f) => [f, 0n])));
    for (const f of FIGURES) sum[f] += t[f];
  }
  return out;
}

/** Compare the report's figures with the daily totals the calendar shows. */
export function compareFigures(mt5, site) {
  const problems = [];
  const tables = {};
  for (const [name, key] of [["Days", (d) => d], ["Weeks from Monday", khWeekStart], ["Months", (d) => d.slice(0, 7)], ["All checked months", () => "total"]]) {
    const [a, b] = [addUp(mt5, key), addUp(site, key)];
    for (const period of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort())
      for (const f of FIGURES) {
        const [x, y] = [a[period]?.[f] ?? 0n, b[period]?.[f] ?? 0n];
        if (x !== y) problems.push(`${name}, ${period}: ${f} MT5 ${fromMicro(x)}, website ${fromMicro(y)}`);
        if (name !== "Days" && (f === "net profit" || period === "total")) (tables[name] ||= {})[period === "total" ? f : period] = { MT5: fromMicro(x), website: fromMicro(y), difference: fromMicro(y - x) };
      }
  }
  return { problems, tables };
}

/** The balance printed under the report's results, or null. */
export function reportBalance(html) {
  const found = /\bBalance:\s*(-?\d[\d\s\u00a0]*(?:\.\d+)?)/.exec(html.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " "));
  return found ? amount(found[1]) : null;
}

/** Whose report is it? The login and the server name printed at its top. */
export function reportAccount(html) {
  const head = /Account:[\s\S]{0,300}/.exec(html.replace(/<[^>]*>/g, " "))?.[0] ?? "";
  return { login: /^[\s\S]{0,210}?(\d{4,12})/.exec(head)?.[1], words: (/\(([^)]*)\)/.exec(head)?.[1] ?? "").split(",").map((w) => w.trim()) };
}

/** The one website account this report belongs to. Never guesses: when two fit, it stops. */
function pick(all, { login, words }) {
  if (!all.length) throw new Stop("No connected MT5 account. Connect it on the website first; deleting an account there also deletes its history.");
  const mine = login ? all.filter((c) => login.endsWith(/(\d+)$/.exec(c.login_masked || "")?.[1] ?? "")) : all;
  if (!mine.length) throw new Stop("This report belongs to another account than the one connected on the website.");
  const exact = mine.filter((c) => words.includes(c.server));
  const found = exact.length ? exact : mine;
  if (found.length === 1) return found[0];
  const users = [...new Set(found.map((c) => c.user))];
  if (users.length > 1) throw new Stop("Several members are connected. Add --member <id>: " + users.join(", "));
  throw new Stop("Several accounts of this member fit the report (same last digits: " + found.map((c) => c.server + " " + c.login_masked).join(", ") + "), so nothing was compared.");
}

function website(file, member, account) {
  if (!existsSync(file)) throw new Stop("No website database at " + file);
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const found = db
      .prepare("SELECT id, user, server, provider, login_masked, currency, account_type FROM broker_connections WHERE state = 'verified' AND provider LIKE 'self%'")
      .all()
      .filter((c) => !member || c.user === member);
    const c = pick(found, account);
    return {
      ...c,
      months: db.prepare("SELECT month FROM broker_sync WHERE connection_id = ? AND state = 'ok' ORDER BY month").all(c.id).map((r) => r.month),
      deals: db
        .prepare("SELECT * FROM broker_deals WHERE connection_id = ?")
        .all(c.id)
        .map((r) => ({
          ticket: String(r.ticket),
          utc: r.time_utc,
          date: r.kh_date,
          included: r.included,
          type: r.type,
          net: BigInt(r.net_micro),
          ...Object.fromEntries(COSTS.map((k) => [k, BigInt(r[k + "_micro"])])),
          volume: r.volume,
          entry: r.entry,
          position: r.position_id,
        })),
      // What the calendar shows, not a second sum made here.
      days: Object.fromEntries(
        db
          .prepare("SELECT * FROM daily_pnl WHERE connection_id = ?")
          .all(c.id)
          .map((r) => [r.kh_date, Object.fromEntries(FIGURES.map((f, i) => [f, BigInt(r[["gain_micro", "loss_micro", "commission_micro", "swap_micro", "fee_micro", "net_micro"][i]])]))]),
      ),
      snapshot: db.prepare("SELECT balance_micro, at FROM account_snapshots WHERE connection_id = ? ORDER BY at DESC LIMIT 1").get(c.id),
    };
  } finally {
    db.close();
  }
}

function main(args) {
  const option = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : undefined);
  const [zone, member, dbFile] = [option("--zone"), option("--member"), option("--db")];
  const file = args[0];
  if (!file || !zone) throw new Stop('Usage: node scripts/mt5-reconcile.mjs "ReportHistory.html" --zone UTC+3 [--member <id>]');
  if (!existsSync(file)) throw new Stop("Report not found: " + file);
  const html = text(file);
  const report = reportDeals(html);
  if (!report.length) throw new Stop("No deals table found. Save the report from MT5 in English, as HTML, with at least one deal.");
  const who = reportAccount(html);
  const c = website(dbFile || process.env.ATC_DB_FILE || path.join(import.meta.dirname, "..", "data", "angkor.db"), member, who);
  if (!c.months.length) throw new Stop("The website has not finished reading any month. Open the months in the calendar first.");
  let r, sums;
  try {
    r = compare(report, c.deals, c.months, zone);
    const mine = Object.fromEntries(Object.entries(c.days).filter(([d]) => c.months.includes(d.slice(0, 7))));
    sums = compareFigures(reportFigures(report, c.months, zone), mine);
  } catch (e) {
    if (e instanceof RangeError) throw new Stop("Unknown zone: " + zone);
    throw e;
  }
  console.log(`${c.provider === "self-hosted" ? "" : "SIMULATED DATA. "}${c.server} ${c.login_masked} ${c.currency}, months ${c.months.join(", ")}, server clock ${zone}`);
  console.table(Object.fromEntries(Object.entries(r.days).sort().map(([d, v]) => [d, { MT5: fromMicro(v.report), website: fromMicro(v.site), difference: fromMicro(v.site - v.report) }])));
  for (const [name, table] of Object.entries(sums.tables)) {
    console.log(name + (name.startsWith("Weeks") ? " (a week that reaches into a month that was not checked is partial)" : ""));
    console.table(table);
  }
  r.problems.push(...sums.problems);
  const currency = who.words.find((w) => /^[A-Z]{3,4}$/.test(w));
  if (currency && currency !== c.currency) r.problems.push(`currency: MT5 ${currency}, website ${c.currency}`);
  const kind = who.words.find((w) => /^(demo|real)$/i.test(w))?.toLowerCase();
  if (kind && kind !== c.account_type) r.problems.push(`account type: MT5 ${kind}, website ${c.account_type}`);
  const balance = reportBalance(html);
  if (balance !== null && c.snapshot) {
    const own = BigInt(c.snapshot.balance_micro);
    console.log(`Balance: MT5 ${fromMicro(balance)}, website ${fromMicro(own)} (read ${new Date(c.snapshot.at + 7 * 3600e3).toISOString().slice(0, 16).replace("T", " ")}, Cambodia time).`);
    if (own !== balance) r.problems.push(`balance: MT5 ${fromMicro(balance)}, website ${fromMicro(own)}`);
  } else console.log("Balance: NOT CHECKED (" + (c.snapshot ? "the report has no balance line" : "the website has not read it yet") + ").");
  const checked = c.deals.filter((d) => c.months.includes(d.date.slice(0, 7)));
  const funding = checked.filter((d) => d.type === "DEAL_TYPE_BALANCE");
  const sum = (list) => fromMicro(list.reduce((n, d) => n + d.profit, 0n));
  console.log(`Left out of P&L: ${funding.length} deposits and withdrawals (in ${sum(funding.filter((d) => d.profit > 0n))}, out ${sum(funding.filter((d) => d.profit < 0n))}).`);
  const closes = {};
  for (const d of checked) if (d.position && (d.entry === 1 || d.entry === 3)) closes[d.position] = (closes[d.position] || 0) + 1;
  console.log(`Closed in parts: ${Object.values(closes).filter((n) => n > 1).length} positions. Each part is one deal above.`);
  for (const p of r.problems.slice(0, 50)) console.log("DIFFERENT: " + p);
  if (r.problems.length > 50) console.log(`... and ${r.problems.length - 50} more`);
  if (r.skipped.length) console.log("NOT CHECKED (open these months on the website first): " + r.skipped.join(", "));
  const trades = Object.keys(r.days).length;
  if (!r.problems.length && !trades) throw new Stop("No trading deals in the checked months, so profit accuracy is not verified. Do not open a trade to create data.");
  console.log(r.problems.length ? `RESULT: ${r.problems.length} difference(s) in ${r.checked} deals.` : `RESULT: all ${r.checked} deals and ${trades} day(s) match the MT5 report.`);
  console.log("The server clock itself is checked separately: see the 'server clock' line in the connector's log.");
  // The pilot script asks for this note: which kind of account has matched. Simulated accounts prove nothing.
  if (!r.problems.length && c.provider === "self-hosted" && process.env.ATC_MATCHED_DIR) writeFileSync(path.join(process.env.ATC_MATCHED_DIR, `${c.account_type}-report-matched`), new Date().toISOString());
  return r.problems.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.error(e.message);
    process.exitCode = 2;
  }
}
