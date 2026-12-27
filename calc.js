"use strict";
/* The calculators. Each one turns the numbers on its page into { big, said, parts, rows, note }. */
const TOOL = document.body.dataset.tool, CUR = load("me", {}).cur || "CAD", cash = n => money(units(n, CUR), CUR);
const v = id => num($(id).value), z = id => or0($(id).value), mode = () => document.querySelector("[name=mode]:checked")?.value;
const whole = n => cash(Math.round(n)).replace(/\.00$/, "");
const pct = n => tidy(n, 1) + "%";
const TOOLS = {
  margin() {
    const m = mode(), cost = v("cost"), x = v("value"), n = Math.max(1, z("count") || 1); $("value-label").textContent = { price: "Selling price", margin: "Margin you want", markup: "Markup you want" }[m]; $("value").parentNode.dataset.unit = m === "price" ? "" : "%";
    if (!(cost >= 0) || isNaN(x)) return { ask: "Fill in both numbers to see your profit." };
    if (m === "margin" && x >= 100) return { ask: "A margin has to be under 100%, because part of every price pays for the cost." };
    const price = m === "price" ? x : m === "margin" ? cost / (1 - x / 100) : cost * (1 + x / 100), profit = price - cost; if (!(price > 0)) return { ask: "The selling price has to be more than zero." };
    const margin = profit / price * 100, markup = cost > 0 ? profit / cost * 100 : null, loss = profit < 0;
    return { big: m === "price" ? pct(margin) : cash(price), bad: loss, said: m === "price" ? (loss ? `You lose ${cash(-profit)} on each sale.` : `is your profit margin. You keep ${cash(profit)} of every ${cash(price)}.`) : `is the price to charge. You keep ${cash(profit)} on each sale.`,
      parts: loss ? [] : [["Your profit", profit, cash(profit), 1], ["Your cost", cost, cash(cost), 2]], rows: [["Selling price", cash(price)], ["Cost", cash(cost)], ["Profit on each", cash(profit)], ["Margin", pct(margin)], ["Markup", markup === null ? "No cost" : pct(markup)], ...(n > 1 ? [[`Profit on ${tidy(n)} sales`, cash(profit * n)]] : [])] };
  },
  even() {
    const fixed = v("fixed"), price = v("price"), cost = z("cost"), plan = z("sales"), each = price - cost; chart(null);
    if (isNaN(fixed) || isNaN(price)) return { ask: "Fill in your monthly costs and your price." };
    if (each <= 0) return { ask: "Your price has to be higher than what each sale costs you, or more sales only lose more money." };
    const need = Math.ceil(fixed / each - 1e-9), at = plan * each - fixed; chart({ fixed, price, cost, need, plan });
    return { big: need.toLocaleString("en-US"), said: `sale${need === 1 ? "" : "s"} a month to break even. After that, each one earns you ${cash(each)}.`, rows: [["You keep from each sale", cash(each)], ["Sales money at break-even", cash(need * price)], ["About how many a week", tidy(need * 12 / 52, 1)], ...(plan ? [[`If you make ${tidy(plan)} sales`, `${cash(Math.abs(at))} ${at < 0 ? "loss" : "profit"}`]] : [])],
      table: [["Sales a month", "Money in", "Money out", "Profit"], ...[0, .5, 1, 1.5, 2].map(k => Math.round(need * k)).filter((n, i, a) => a.indexOf(n) === i).map(n => [n.toLocaleString("en-US"), whole(n * price), whole(fixed + n * cost), whole(n * each - fixed)])] };
  },
  rate() {
    const home = v("home"), tax = z("tax"), costs = z("costs"), off = z("off"), hours = v("hours"), bill = v("billable"), spare = z("spare");
    if (isNaN(home) || !(hours > 0) || !(bill > 0)) return { ask: "Fill in the pay you want, your hours and how many you can bill." };
    if (tax >= 100 || off >= 52 || bill > 100 || hours > 112) return { ask: "Check your percentages, weeks off and hours. One of them is too high." };
    const before = home / (1 - tax / 100), need = before + costs, extra = need * spare / 100, year = (52 - off) * hours * bill / 100, rate = (need + extra) / year, job = z("job"), per = x => cash(x / year);
    return { big: cash(rate), said: `an hour gets you there, with ${tidy(year / (52 - off), 1)} paid hours a week.`, parts: [["Your pay", home, per(home), 1], ["Tax set aside", before - home, per(before - home), 2], ["Business costs", costs, per(costs), 3], ["Safety money", extra, per(extra), 4]].filter(p => p[1] > 0),
      rows: [["Paid hours a year", Math.round(year).toLocaleString("en-US")], ["Day rate (8 hours)", cash(rate * 8)], ["To bill each month", cash((need + extra) / 12)], ["To bill in a year", cash(need + extra)], ...(job ? [[`A ${tidy(job)}-hour job`, cash(rate * job)]] : [])] };
  },
  fee() {
    const m = mode(), x = v("amount"), p = z("percent") + z("extra"), fix = z("fixed"); $("amount-label").textContent = m === "get" ? "You want to receive" : "Your customer pays";
    if (!(x > 0)) return { ask: "Type an amount to see the fee." }; if (p >= 100) return { ask: "The percentages have to add up to less than 100." };
    const pays = m === "get" ? Math.ceil((x + fix) / (1 - p / 100) * 100 - 1e-6) / 100 : x, fee = Math.round((pays * p / 100 + fix) * 100 + 1e-7) / 100, get = pays - fee;
    if (get <= 0) return { ask: "The fee is more than the payment. Try a bigger amount." };
    return { big: cash(m === "get" ? pays : get), said: m === "get" ? `is what to charge, so you receive ${cash(get)} after the fee.` : `is what reaches you. The fee is ${cash(fee)}.`, parts: [["You receive", get, cash(get), 1], ["Fee", fee, cash(fee), 2]], rows: [["Customer pays", cash(pays)], ["Fee", cash(fee)], ["You receive", cash(get)], ["Real cost of this payment", tidy(fee / pays * 100, 2) + "%"], ["Fees on 10 like this", cash(fee * 10)]] };
  },
  tax() {
    const x = v("amount"), m = mode(), where = $("place").value; if ($("place").dataset.was !== where) { $("place").dataset.was = where; if (where !== "own") { const [a, b] = where.split("+"); $("first").value = a.trim(); $("second").value = (b || "0").trim(); } }
    const a = z("first"), b = z("second"); if (!(x > 0)) return { ask: "Type an amount to see the tax." };
    const all = 1 + (a + b) / 100, before = m === "add" ? x : Math.round(x / all * 100) / 100, r = n => Math.round(before * n + 1e-7) / 100, first = r(a), second = m === "add" ? r(b) : b ? Math.round((x - before - first) * 100) / 100 : 0, one = m === "add" || b ? first : Math.round((x - before) * 100) / 100, total = before + one + second;
    return { big: cash(m === "add" ? total : before), said: m === "add" ? `with ${cash(one + second)} of tax.` : `before tax. The tax inside is ${cash(one + second)}.`, parts: [["Before tax", before, cash(before), 1], ["GST or HST", one, cash(one), 2], ["Provincial tax", second, cash(second), 3]].filter(p => p[1] > 0), rows: [["Before tax", cash(before)], ["All the tax", cash(one + second)], ["With tax", cash(total)]] };
  },
  off() {
    const m = mode(), x = v("price"), y = v("value"), cost = z("cost"), also = z("also"); $("value-label").textContent = m === "percent" ? "Discount" : "Sale price"; $("value").parentNode.dataset.unit = m === "percent" ? "%" : "";
    if (!(x > 0) || isNaN(y)) return { ask: "Fill in the price and the discount." }; if (m === "percent" && (y < 0 || y > 100) || also < 0 || also > 100) return { ask: "A discount has to be between 0% and 100%." };
    const now = (m === "percent" ? x * (1 - y / 100) : y) * (1 - also / 100), saved = x - now; if (now < 0 || saved < 0) return { ask: "The sale price has to be lower than the normal price." }; const was = x - cost, left = now - cost;
    return { big: m === "percent" ? cash(now) : pct(saved / x * 100), bad: cost > 0 && left < 0, said: m === "percent" ? `is the sale price. The customer saves ${cash(saved)}.` : `off. The customer saves ${cash(saved)}.`, parts: [["Customer pays", now, cash(now), 1], ["Discount", saved, cash(saved), 4]].filter(p => p[1] > 0),
      rows: [["Total discount", pct(saved / x * 100)], ...(cost ? [["Your profit before", cash(was)], ["Your profit now", cash(left)], ...(was > 0 && left > 0 ? [["Extra sales to earn the same", pct((was / left - 1) * 100)]] : [])] : [])], note: cost && left < 0 ? "You would lose money on every sale at this price." : "" };
  },
  salary() {
    const x = v("amount"), m = mode(), h = v("hours"), w = v("weeks"); $("amount-label").textContent = { year: "Pay in a year", month: "Pay in a month", hour: "Pay for an hour" }[m];
    if (!(x > 0) || !(h > 0) || !(w > 0) || h > 112 || w > 53) return { ask: "Fill in your pay, hours and weeks." }; const year = m === "year" ? x : m === "month" ? x * 12 : x * h * w, hour = year / (h * w);
    return { big: cash(m === "hour" ? year : hour), said: m === "hour" ? "a year, before tax." : "an hour, before tax.", rows: [["An hour", cash(hour)], [`A day (${tidy(h / 5, 1)} hours)`, cash(hour * h / 5)], ["A week", cash(hour * h)], ["Every two weeks", cash(year / 26)], ["A month", cash(year / 12)], ["A year", cash(year)]] };
  },
  late() {
    const x = v("amount"), r = z("rate"), m = mode(), a = $("due").value, b = $("paid").value, flat = z("flat"); $("rate").parentNode.dataset.unit = "%"; $("rate-label").textContent = m === "month" ? "Interest a month" : "Interest a year";
    if (!(x > 0) || !a || !b) return { ask: "Fill in the invoice amount and both dates." }; const days = daysApart(a, b); if (days <= 0) return { big: cash(x), said: "The invoice isn’t late, so there’s nothing to add.", rows: [] };
    const year = m === "month" ? r * 12 : r, interest = x * year / 100 * days / 365, all = x + interest + flat;
    return { big: cash(interest + flat), said: `to add, because it’s ${days} day${days === 1 ? "" : "s"} late. The new total is ${cash(all)}.`, parts: [["Invoice", x, cash(x), 1], ["Interest", interest, cash(interest), 2], ["Flat fee", flat, cash(flat), 3]].filter(p => p[1] > 0), rows: [["Days late", String(days)], ["Interest for each day", cash(x * year / 100 / 365)], ["Yearly rate", pct(year)], ["Total to collect", cash(all)]], note: m === "month" && r ? `Write both rates on your invoice: “${tidy(r, 3)}% a month (${tidy(year, 3)}% a year)”.` : "" };
  },
};
function run() {
  const r = TOOLS[TOOL](); if ($("place")) kept.place = $("place").value; for (const i of document.querySelectorAll("#tool input")) if (i.type === "radio" ? i.checked : i.type !== "date") kept[i.type === "radio" ? "mode" : i.id] = i.value; save("calc-" + document.body.dataset.key, kept);
  const big = r.ask ? "–" : r.big; if ($("big").textContent !== big) { $("big").textContent = big; again($("big"), "tick"); } $("said").textContent = r.ask || r.said; $("big").classList.toggle("bad", !!r.bad);
  const parts = r.parts || [], sum = parts.reduce((a, p) => a + p[1], 0), bar = $("bar");
  if (bar) { bar.hidden = $("parts").hidden = !parts.length; while (bar.children.length > parts.length) bar.lastChild.remove(); parts.forEach((p, i) => { const s = bar.children[i] || bar.appendChild(make("i")); s.className = "tone" + p[3]; s.style.flexGrow = Math.max(p[1] / sum, .004); s.title = `${p[0]}: ${p[2]} (${pct(p[1] / sum * 100)})`; });
    $("parts").replaceChildren(...parts.map(p => { const li = make("li"); li.append(make("i", null, "tone" + p[3]), make("span", p[0]), make("b", p[2]), make("small", pct(p[1] / sum * 100))); return li; })); }
  $("lines").replaceChildren(...(r.rows || []).map(([a, b]) => { const tr = make("tr"); tr.append(make("th", a, "", { scope: "row" }), make("td", b)); return tr; }));
  if ($("steps")) { const t = r.table || []; $("steps").hidden = !t.length; $("steps").replaceChildren(...t.map((row, i) => { const tr = make("tr"); tr.append(...row.map((c, j) => make(i && j ? "td" : "th", c, "", { scope: i ? "row" : "col" }))); return tr; })); }
  if ($("note")) { $("note").hidden = !r.note; $("note").textContent = r.note || ""; }
  result = r.ask ? "" : `${r.big} ${r.said}\n${(r.rows || []).map(x => x.join(": ")).join("\n")}`;
}
/* Break-even picture: money in and money out, crossing where you start to earn. */
const NS = "http://www.w3.org/2000/svg", svg = (t, a, text) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (text != null) n.textContent = text; return n; };

function chart(d) {
  const box = $("chart"); if (!box) return; if (!d || !d.need) { box.replaceChildren(); return; }
  const W = 520, H = 270, L = 8, R = 8, T = 22, B = 30, max = Math.max(d.need * 2, d.plan * 1.1), top = Math.max(max * d.price, d.fixed + max * d.cost), X = n => L + n / max * (W - L - R), Y = m => H - B - m / top * (H - T - B), out = n => d.fixed + n * d.cost;
  const s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Money in passes money out at ${d.need} sales. The table below has the numbers.` });
  const xN = d.fixed / (d.price - d.cost); s.append(svg("path", { class: "gain", d: `M${X(xN)} ${Y(xN * d.price)}L${X(max)} ${Y(max * d.price)}L${X(max)} ${Y(out(max))}Z` }), svg("line", { class: "axis", x1: L, x2: W - R, y1: H - B, y2: H - B }));
  s.append(svg("line", { class: "out", x1: X(0), y1: Y(d.fixed), x2: X(max), y2: Y(out(max)) }), svg("line", { class: "in", x1: X(0), y1: Y(0), x2: X(max), y2: Y(max * d.price) }), svg("line", { class: "drop", x1: X(xN), x2: X(xN), y1: Y(xN * d.price), y2: H - B }), svg("circle", { class: "dot", cx: X(xN), cy: Y(xN * d.price), r: 6 }));
  s.append(svg("text", { x: X(xN), y: H - 9, "text-anchor": "middle", class: "strong" }, `${d.need.toLocaleString("en-US")} sales`), svg("text", { x: L, y: H - 9 }, "0"), svg("text", { x: W - R, y: H - 9, "text-anchor": "end" }, tidy(Math.round(max))));
  const hair = svg("line", { class: "hair", y1: T, y2: H - B, visibility: "hidden" }); s.append(hair); const tip = make("p", "Move over the chart, or drag a finger, to see any number of sales.", "tip");
  const move = e => { const b = s.getBoundingClientRect(), n = Math.round(Math.min(max, Math.max(0, ((e.clientX - b.left) / b.width * W - L) / (W - L - R) * max))), p = n * d.price - out(n); hair.setAttribute("x1", X(n)); hair.setAttribute("x2", X(n)); hair.setAttribute("visibility", "visible"); tip.textContent = `${n.toLocaleString("en-US")} sales: ${cash(n * d.price)} in, ${cash(out(n))} out, ${cash(Math.abs(p))} ${p < 0 ? "loss" : "profit"}`; };
  s.addEventListener("pointermove", move); s.addEventListener("pointerdown", move);
  const key = make("p", null, "key"); key.append(make("i", null, "tone1"), "Money in", make("i", null, "tone4"), "Money out"); box.replaceChildren(key, s, tip);
}

/* ---------- Timesheet ---------- */
function timesheet() {
  let rows = load("hours", null); if (!Array.isArray(rows) || !rows.length) rows = [{ day: day(), a: "09:00", b: "17:00", rest: "30", what: "" }];
  $("rate").value = load("hours-rate", ""); const mins = t => { const m = /^(\d\d):(\d\d)$/.exec(t || ""); return m ? m[1] * 60 + +m[2] : NaN; };
  // Ending "before" the start means the shift ran past midnight.
  const length = r => { let n = mins(r.b) - mins(r.a); if (isNaN(n)) return 0; if (n < 0) n += 1440; return Math.max(0, n - or0(r.rest)); }, clock = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
  const total = () => {
    save("hours", rows); save("hours-rate", $("rate").value); const m = rows.reduce((a, r) => a + length(r), 0), rate = or0($("rate").value), pay = cash(rows.reduce((a, r) => a + units(+(length(r) / 60).toFixed(2) * rate, CUR), 0) / 10 ** places(CUR));
    const big = clock(m); if ($("big").textContent !== big) { $("big").textContent = big; again($("big"), "tick"); } $("said").textContent = rate ? `is ${tidy(m / 60)} hours, or ${pay}.` : `is ${tidy(m / 60)} hours. Add your rate to see the money.`;
    [...$("days").children].forEach((li, i) => { li.querySelector("output").textContent = clock(length(rows[i])); }); result = rows.map(r => `${nice(r.day)}${r.what ? " " + r.what : ""}: ${clock(length(r))}`).join("\n") + `\nTotal: ${big}${rate ? ", " + pay : ""}`;
  };
  const add = r => {
    const li = make("li", null, "shift"), one = (k, type, label, more) => { const l = make("label", null, "k-" + k), i = make("input", null, "", { type, value: r[k] ?? "", autocomplete: "off", oninput: () => { r[k] = i.value; total(); }, ...more }); l.append(make("span", label), i); return l; };
    li.append(one("day", "date", "Day"), one("a", "time", "Start"), one("b", "time", "End"), one("rest", "text", "Break (min)", { inputMode: "numeric" }), one("what", "text", "What you did", { placeholder: "Optional" }), make("output"), make("button", "×", "x", { type: "button", ariaLabel: "Remove this day", onclick: () => { rows.splice(rows.indexOf(r), 1); li.remove(); if (!rows.length) $("add-day").click(); total(); } })); $("days").append(li);
  };
  rows.forEach(add); total(); $("rate").oninput = total;
  $("add-day").onclick = () => { const l = rows[rows.length - 1], r = l ? { ...l, day: l.day ? addDays(l.day, 1) : day(), what: "" } : { day: day(), a: "09:00", b: "17:00", rest: "30", what: "" }; rows.push(r); add(r); total(); };
  $("wipe").onclick = () => { if (!confirm("Clear every day on this timesheet?")) return; rows.length = 0; $("days").replaceChildren(); $("add-day").click(); };
  $("bill").onclick = () => { const w = rows.filter(r => length(r) > 0); if (!w.length) return flash("Add some hours first."); if (!or0($("rate").value)) { flash("Add your hourly rate first."); return $("rate").focus(); } save("hand", { items: w.map(r => ({ d: `${nice(r.day)}${r.what ? ": " + r.what : ""} (hours)`, q: tidy(length(r) / 60), p: $("rate").value })) }); location.href = "./#hand"; };
}

let result = "", kept = {};
$("copy-result").onclick = () => result ? copy(result) : flash("Fill in your numbers first.");
if (TOOL === "hours") timesheet();
else {
  const old = load("calc-" + document.body.dataset.key, {}); kept = old && typeof old === "object" ? old : {};
  if ($("place") && kept.place) { $("place").value = kept.place; $("place").dataset.was = kept.place; }
  for (const i of document.querySelectorAll("#tool input")) { if (i.type === "radio") { if (kept.mode) i.checked = kept.mode === i.value; } else if (i.type === "date") i.value = i.id === "due" ? addDays(day(), -30) : day(); else if (typeof kept[i.id] === "string") i.value = kept[i.id]; }
  $("tool").addEventListener("input", e => { if (/^(first|second)$/.test(e.target.id)) { $("place").value = "own"; $("place").dataset.was = "own"; } run(); }); run();
}
