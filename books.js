"use strict";
/* The list of everything made on this device. */
let shownKind = "all", find = "";
const BADGE = { paid: "Paid", late: "Overdue", owed: "Waiting" };
const act = (text, cls, onclick) => make("button", text, cls, { type: "button", onclick });
function list() {
  const all = allDocs().filter(d => !blank(d)).sort((a, b) => b.date.localeCompare(a.date) || b.changed - a.changed), inv = all.filter(d => d.kind === "invoice"), year = String(new Date().getFullYear());
  const add = pick => { const by = {}; for (const d of inv) { const v = pick(d); if (v) by[d.cur] = (by[d.cur] || 0) + v; } return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([c, v]) => `${money(v, c)}${Object.keys(by).length > 1 || c !== "CAD" ? " " + c : ""}`).join(" + ") || money(0, load("me", {}).cur || "CAD"); };
  $("owed").textContent = add(d => standing(d) === "paid" ? 0 : totals(d).due); $("late").textContent = add(d => standing(d) === "late" ? totals(d).due : 0); $("earned").textContent = add(d => standing(d) === "paid" && (d.doneOn || d.date).startsWith(year) ? totals(d).total : 0);
  $("late").closest("div").classList.toggle("bad", inv.some(d => standing(d) === "late"));
  const some = all.filter(d => (shownKind === "all" || d.kind === shownKind || shownKind === "other" && !["invoice", "quote", "receipt"].includes(d.kind)) && `${d.no} ${d.toName} ${d.items.map(i => i.d).join(" ")}`.toLowerCase().includes(find));
  $("none").hidden = !!some.length; $("none").textContent = all.length ? "Nothing matches that." : "Nothing here yet. Everything you make is listed here by itself.";
  $("list").replaceChildren(...some.map(d => {
    const li = make("li", null, "doc " + (standing(d) || d.kind)), s = standing(d), main = make("a", null, "", { href: `${HOME[d.kind]}#open=${d.id}` }), row = make("div", null, "acts");
    const late = s === "late" ? daysApart(d.due, day()) : 0;
    main.append(make("b", d.toName || "No name yet"), make("span", `${title({ ...d, fromName: "" })} · ${nice(d.date)}`), make("strong", d.kind === "delivery" ? "" : money(totals(d).total, d.cur)), make("em", s ? BADGE[s] + (late ? ` ${late} day${late === 1 ? "" : "s"}` : "") : title({ kind: d.kind, no: "" }).trim(), "badge"));
    if (d.kind === "invoice") row.append(act(d.done ? "Not paid" : "Mark as paid", "quiet", () => { d.done = !d.done; d.doneOn = d.done ? day() : ""; putDoc(d); list(); if (d.done) { flash(`${d.no} is paid. Nice work!`); coins(); } }));
    if (s === "late" || s === "owed") row.append(act("Copy a reminder", "quiet", () => copy(`Hi ${d.toName || "there"},\n\n${s === "late" ? `Invoice ${d.no} for ${money(totals(d).due, d.cur)} ${d.cur} was due on ${nice(d.due)}, and I haven’t seen the payment yet. It may already be on its way. If not, could you tell me when to expect it?` : `A quick note that invoice ${d.no} for ${money(totals(d).due, d.cur)} ${d.cur} is due${d.due ? " on " + nice(d.due) : ""}.`}${d.pay ? `\n\nHow to pay:\n${d.pay}` : ""}\n\nThank you,\n${d.fromName}`, "Reminder copied, ready to paste")));
    row.append(act("PDF", "quiet", async () => { const l = layout(d, getLogo(), false, getSign()); download(fileName(d), "application/pdf", await pdf(l, title(d))); }), act("Copy for next month", "quiet", () => { const n = copyDoc(d); putDoc(n); save("words", `${n.no} is ready, dated ${nice(n.date)}`); location.href = `${HOME[n.kind]}#open=${n.id}`; }), act("Delete", "quiet", () => { if (confirm(`Delete ${d.no}${d.toName ? " for " + d.toName : ""}? This can’t be undone.`)) { keepDocs(allDocs().filter(x => x.id !== d.id)); list(); flash("Deleted"); } }));
    li.append(main, row); return li;
  }));
}
for (const r of document.querySelectorAll("[name=kind]")) r.onchange = () => { shownKind = r.value; list(); };
$("find").oninput = e => { find = e.target.value.trim().toLowerCase(); list(); };
// A cell starting with = + - or @ could run as a formula in a spreadsheet, so it gets a quote mark in front.
const cell = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
$("csv").onclick = () => {
  const all = allDocs().filter(d => !blank(d) && d.kind !== "delivery"); if (!all.length) return flash("There’s nothing to export yet.");
  const n = (v, d) => (v / 10 ** places(d.cur)).toFixed(places(d.cur)), rows = all.map(d => { const t = totals(d); return [d.kind, d.no, d.date, ["receipt", "credit"].includes(d.kind) ? "" : d.due, d.toName, d.cur, n(t.sub - t.off + t.ship, d), n(t.taxes.reduce((a, x) => a + x.amount, 0), d), n(t.total, d), n(["invoice", "receipt"].includes(d.kind) ? t.paid : 0, d), { paid: "Paid", late: "Overdue", owed: "Waiting" }[standing(d)] || "", d.doneOn]; });
  download("invoices.csv", "text/csv", "\ufeff" + [["Type", "Number", "Date", "Due", "Client", "Currency", "Before tax", "Tax", "Total", "Paid", "Status", "Paid on"], ...rows].map(r => r.map(cell).join(",")).join("\r\n"));
};
$("backup").onclick = () => { download(`invoice-maker-shop-backup-${day()}.json`, "application/json", JSON.stringify({ app: "invoice-maker-shop", docs: allDocs(), me: load("me", {}), logo: getLogo(), sign: getSign(), costs: load("costs", []) })); flash("Backup saved. Keep it somewhere safe."); };
$("restore").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try {
    const b = JSON.parse(await f.text()); if (b.app !== "invoice-maker-shop" || !Array.isArray(b.docs)) throw 0;
    const now = new Map(allDocs().map(d => [d.id, d])); let n = 0; for (const d of b.docs.map(cleanDoc)) if (d && (!now.has(d.id) || now.get(d.id).changed < d.changed)) { now.set(d.id, d); n++; }
    if (!keepDocs([...now.values()])) return flash("This browser doesn’t have room for that backup.");
    if (!load("me", null) && b.me && typeof b.me === "object") { const c = cleanDoc({ ...b.me, id: "abc", kind: "invoice" }); save("me", { ...only(c, ["fromName", "fromInfo", "taxNo", "taxLabel", "pay", "terms", "cur", "color", "look", "size", "taxes", "preset"]), notes: Object.fromEntries(["invoice", "quote", "receipt"].map(k => [k, String(b.me.notes?.[k] || "").slice(0, 5000)])) }); }
    if (!getLogo() && b.logo) { save("logo", b.logo); if (!getLogo()) save("logo", null); }
    if (!getSign() && b.sign) { save("sign", b.sign); if (!getSign()) save("sign", null); }
    if (Array.isArray(b.costs)) { const have = load("costs", []), ids = new Set(have.map(c => c.id)), more = b.costs.map(cleanCost).filter(c => c && !ids.has(c.id)); if (more.length) { save("costs", have.concat(more)); n += more.length; } }
    list(); flash(n ? `${n} item${n === 1 ? "" : "s"} brought back` : "Everything in that backup is already here.");
  } catch { flash("That isn’t a backup from this site."); }
};
list();
