"use strict";
/* Expenses, driving and profit for the year. */
const CUR = load("me", {}).cur || "CAD", cash = c => money(c, CUR), NAMES = ["Materials and stock", "Tools and equipment", "Software and phone", "Driving", "Travel and meals", "Advertising", "Rent and utilities", "Insurance and fees", "Subcontractors", "Other"];
let costs = load("costs", []); costs = Array.isArray(costs) ? costs.map(cleanCost).filter(Boolean) : [];
let year = String(new Date().getFullYear()), last = null;
$("cat").append(...NAMES.map(n => make("option", n, "", { value: n }))); $("date").value = day(); $("km-rate").value = load("km-rate", "");
// A receipt made from an invoice is the same money, so it is counted once.
const income = () => { const docs = allDocs().filter(d => d.cur === CUR && !blank(d)), numbers = new Set(docs.filter(d => d.kind === "invoice").map(d => d.no)); return docs.filter(d => d.kind === "invoice" && standing(d) === "paid" || d.kind === "receipt" && !numbers.has(d.po)).map(d => ({ date: d.kind === "invoice" && d.doneOn || d.date, ...totals(d) })); };
function show() {
  const money = income(), years = [...new Set([year, String(new Date().getFullYear()), ...money.map(m => m.date.slice(0, 4)), ...costs.map(c => c.date.slice(0, 4))])].sort().reverse(); $("year").replaceChildren(...years.map(y => make("option", y, "", { value: y }))); $("year").value = year;
  const inn = money.filter(m => m.date.startsWith(year)), out = costs.filter(c => c.date.startsWith(year)).sort((a, b) => b.date.localeCompare(a.date)), sum = (l, f) => l.reduce((a, x) => a + f(x), 0), got = sum(inn, m => m.total), collected = sum(inn, m => sum(m.taxes, t => t.amount)), spent = sum(out, c => c.cents), taxPaid = sum(out, c => c.tax), profit = got - collected - (spent - taxPaid);
  for (const [id, v] of [["in", got], ["out", spent], ["profit", profit]]) { const t = cash(v); if ($(id).textContent !== t) { $(id).textContent = t; if (last) again($(id), "tick"); } } last = 1; $("profit").closest("div").classList.toggle("bad", profit < 0);
  $("tax-line").textContent = collected || taxPaid ? `Sales tax: you collected ${cash(collected)} and paid ${cash(taxPaid)} on expenses. Profit leaves both out.` : "Paid invoices count as money in by themselves.";
  const by = NAMES.map(n => [n, sum(out.filter(c => c.cat === n || n === "Other" && !NAMES.includes(c.cat)), c => c.cents)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), most = by.length ? by[0][1] : 1;
  $("cats").replaceChildren(...by.map(([n, v]) => { const li = make("li"), bar = make("i"); bar.style.width = Math.max(1, v / most * 100) + "%"; const track = make("span", null, "track"); track.append(bar); li.append(make("span", n), make("b", cash(v)), track); return li; }));
  $("cats-card").hidden = !by.length; $("no-costs").hidden = !!out.length; $("no-costs").textContent = `No expenses in ${year} yet. Add your first one above.`;
  $("costs").replaceChildren(...out.map(c => { const li = make("li"); li.append(make("b", c.what || c.cat), make("span", `${nice(c.date)} · ${c.cat}${c.tax ? ` · tax ${cash(c.tax)}` : ""}`), make("strong", cash(c.cents)), make("button", "×", "x", { type: "button", ariaLabel: `Remove ${c.what || c.cat}`, onclick: () => { if (!confirm(`Remove ${c.what || c.cat} for ${cash(c.cents)}?`)) return; costs = costs.filter(x => x !== c); save("costs", costs); show(); } })); return li; }));
}
const kind = () => { const drive = $("cat").value === "Driving"; $("drive").hidden = !drive; $("spend").hidden = drive; if (drive) $("drive-sum").textContent = or0($("km").value) && or0($("km-rate").value) ? `${tidy(or0($("km").value))} × ${cash(units(or0($("km-rate").value), CUR))} = ${cash(units(or0($("km").value) * or0($("km-rate").value), CUR))}` : "Distance × your rate"; };
$("cat").onchange = $("km").oninput = $("km-rate").oninput = kind; $("year").onchange = e => { year = e.target.value; show(); };
$("tool").onsubmit = e => {
  e.preventDefault(); const drive = $("cat").value === "Driving", cents = drive ? units(or0($("km").value) * or0($("km-rate").value), CUR) : units(or0($("amount").value), CUR), tax = drive ? 0 : units(or0($("tax").value), CUR);
  if (!(cents > 0)) { flash(drive ? "Add the distance and your rate." : "Add the amount you paid."); return $(drive ? "km" : "amount").focus(); } if (tax > cents) { flash("The tax can’t be more than the amount."); return $("tax").focus(); }
  if (drive) save("km-rate", $("km-rate").value); const c = cleanCost({ id: newId(), date: $("date").value || day(), what: ($("what").value.trim() || (drive ? "Drive" : "")) + (drive ? ` (${tidy(or0($("km").value))} km or miles)` : ""), cat: $("cat").value, cents, tax });
  costs.push(c); if (!save("costs", costs)) flash("This browser isn’t saving."); else flash("Expense added"); year = c.date.slice(0, 4); for (const k of ["what", "amount", "tax", "km"]) $(k).value = ""; kind(); show(); $("what").focus();
};
const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
$("costs-csv").onclick = () => { const l = costs.filter(c => c.date.startsWith(year)); if (!l.length) return flash("There’s nothing to export yet."); const n = c => (c / 10 ** places(CUR)).toFixed(places(CUR)); download(`expenses-${year}.csv`, "text/csv", "\ufeff" + [["Date", "What", "Category", "Amount", "Tax in it", "Currency"], ...l.sort((a, b) => a.date.localeCompare(b.date)).map(c => [c.date, c.what, c.cat, n(c.cents), n(c.tax), CUR])].map(r => r.map(cell).join(",")).join("\r\n")); };
kind(); show();
