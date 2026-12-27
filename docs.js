"use strict";
/* The invoice, quote and receipt maker. */
const KIND = document.body.dataset.kind, EXAMPLE = JSON.parse(document.body.dataset.example), FIELDS = ["fromName", "fromInfo", "taxNo", "taxLabel", "toName", "toInfo", "no", "date", "terms", "due", "disc", "discKind", "ship", "paid", "method", "note", "pay", "cur", "size", "po", "preset"];
const PLACES = { none: [], AB: [["GST", 5]], BC: [["GST", 5], ["PST", 7]], MB: [["GST", 5], ["RST", 7]], NB: [["HST", 15]], NL: [["HST", 15]], NS: [["HST", 14]], NT: [["GST", 5]], NU: [["GST", 5]], ON: [["HST", 13]], PE: [["HST", 15]], QC: [["GST", 5], ["QST", 9.975]], SK: [["GST", 5], ["PST", 6]], YT: [["GST", 5]] };
let doc, logo = getLogo(), sign = getSign(), warned = false;

/* ---------- The form ---------- */
function show() {
  for (const k of FIELDS) { const n = $("f-" + k); if (n) n.value = doc[k] ?? ""; }
  if ($("f-terms") && !$("f-terms").value) { doc.terms = "own"; $("f-terms").value = "own"; }
  if ($("f-preset") && !$("f-preset").value) $("f-preset").value = doc.preset = doc.taxes.length ? "own" : "none";
  if ($("f-shipTax")) $("f-shipTax").checked = doc.shipTax;
  for (const r of document.querySelectorAll("[name=look], [name=color]")) r.checked = doc[r.name] === r.value;
  showColor(); for (const k of ["sign", "accept"]) if ($("f-" + k)) $("f-" + k).checked = doc[k]; $("sign-row").hidden = !sign; $("sign-open").textContent = sign ? "Change my signature" : "Add my signature";
  $("logo-off").hidden = !logo; $("rows").replaceChildren(); doc.items.forEach(addRow); showTaxes(); paint();
}
const showColor = () => { const own = doc.color[0] === "#"; $("own-color").value = own ? doc.color : ink(doc.color); $("own-color").parentNode.classList.toggle("on", own); };
function addRow(item) {
  const li = make("li", null, "item"), n = () => doc.items.indexOf(item), cell = (key, label, cls, more) => { const i = make("input", null, cls, { value: item[key], autocomplete: "off", ...more }); i.setAttribute("aria-label", label); i.oninput = () => { item[key] = i.value; if (key === "d") suggest(item, i.value, li); paint(); }; return i; };
  const d = cell("d", "Description", "what", { placeholder: "What you did or sold", enterKeyHint: "next" }); d.setAttribute("list", "past-items");
  const tick = make("input", null, "", { type: "checkbox", checked: item.x, onchange: () => { item.x = tick.checked; paint(); } }), taxed = make("label", null, "taxed"); taxed.append(tick, make("span", "Tax"));
  const last = cell("p", "Price each", "price", { inputMode: "decimal", placeholder: "0.00", enterKeyHint: "done" });
  last.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); if (n() === doc.items.length - 1) $("add").click(); else li.nextElementSibling.querySelector(".what").focus(); } };
  li.append(d, cell("q", "Quantity", "qty", { inputMode: "decimal" }), last, taxed, make("output", "", "amount"), make("button", "×", "x", { type: "button", ariaLabel: "Remove this line", onclick: () => { const at = n(); doc.items.splice(at, 1); li.remove(); if (!doc.items.length) $("add").click(); else { ($("rows").children[Math.min(at, doc.items.length - 1)]).querySelector(".what").focus(); paint(); } } }));
  $("rows").append(li); return li;
}
// Picking something you have billed before fills in its price.
let past = new Map();
function suggest(item, text, li) { if (!or0(item.p) && past.has(text)) { item.p = past.get(text); li.querySelector(".price").value = item.p; } }
function showTaxes() {
  if (!$("taxes")) return;
  $("taxes").replaceChildren(...doc.taxes.map(t => {
    const li = make("li", null, "tax"), name = make("input", null, "", { value: t.n, placeholder: "Tax name", ariaLabel: "Tax name", oninput: () => { t.n = name.value; own(); } }), rate = make("input", null, "", { value: t.r, inputMode: "decimal", ariaLabel: "Tax rate in percent", oninput: () => { t.r = rate.value; own(); } }), box = make("span", null, "unit"); box.append(rate);
    li.append(name, box, make("button", "×", "x", { type: "button", ariaLabel: `Remove ${t.n || "this tax"}`, onclick: () => { doc.taxes.splice(doc.taxes.indexOf(t), 1); own(); showTaxes(); $("add-tax").focus(); } })); return li;
  }));
  const own = () => { doc.preset = doc.taxes.length ? "own" : "none"; $("f-preset").value = doc.preset; paint(); };
}
function remember() {
  const me = load("me", {}), notes = { ...me.notes, [KIND]: doc.note };
  save("me", { ...me, ...only(doc, ["fromName", "fromInfo", "taxNo", "taxLabel", "cur", "color", "look", "size", "taxes", "preset", "sign"]), ...(KIND === "invoice" ? { pay: doc.pay, terms: doc.terms === "own" ? "14" : doc.terms } : {}), notes });
}

/* ---------- The paper ---------- */
let lastTotal = null, wasPaid = null;
function example() { const d = { ...doc, ...EXAMPLE, taxes: doc.taxes, done: false, kind: KIND }; if (doc.fromName) { d.fromName = doc.fromName; d.fromInfo = doc.fromInfo; } return cleanDoc(d); }
const plan = d => layout({ ...d, title: d.title || document.body.dataset.title || "" }, logo, false, sign);
function paint(keep = true) {
  const empty = blank(doc), shown = empty ? example() : doc, p = empty ? layout({ ...shown, title: document.body.dataset.title || "" }, logo, true, sign) : plan(doc), sum = totals(doc);
  $("paper").replaceChildren(...draw(p)); $("paper").classList.toggle("example", empty);
  const due = KIND === "invoice" && sum.paid > 0 && !doc.done ? sum.due : sum.total, count = doc.items.filter(used).reduce((a, i) => a + quantity(i), 0), text = KIND === "delivery" ? `${tidy(count)} item${count === 1 ? "" : "s"}` : money(due, doc.cur);
  for (const n of document.querySelectorAll("[data-total]")) { n.textContent = text; if (lastTotal !== null && text !== lastTotal) again(n, "tick"); } lastTotal = text;
  [...$("rows").children].forEach((li, i) => { li.querySelector(".amount").textContent = money(sum.lines[i], doc.cur); });
  $("rows").classList.toggle("no-tax", !sum.taxes.length);
  if (KIND === "invoice") $("due-label").textContent = doc.done ? "Paid in full" : "Amount due";
  const paid = doc.done || KIND === "receipt"; if (paid && !empty && wasPaid === false) { const s = $("paper").querySelector(".stamp"); if (s) s.classList.add("slam"); } wasPaid = paid && !empty;
  if ($("pay-toggle")) { $("pay-toggle").textContent = doc.done ? "Mark as not paid" : "Mark as paid"; $("pay-toggle").disabled = empty; }
  const twin = !empty && allDocs().find(d => d.kind === KIND && d.id !== doc.id && d.no && d.no === doc.no); $("twin").hidden = !twin; if (twin) $("twin").textContent = `You already used ${doc.no}${twin.toName ? " for " + twin.toName : ""}. Give this one its own number.`;
  $("hint").hidden = !empty; if ($("more")) $("more").hidden = empty;
  if (keep) { remember(); if (!empty || allDocs().some(d => d.id === doc.id)) if (!putDoc(doc) && !warned) { warned = true; flash("This browser isn’t saving. Download your PDF before you leave."); } }
}
function ready() {
  if (blank(doc)) { flash(KIND === "receipt" ? "Add who paid and what for first." : KIND === "order" ? "Add your supplier and at least one line first." : "Add your client and at least one line first."); (doc.toName ? $("rows").querySelector(".what") : $("f-toName")).focus(); return false; }
  if (!doc.fromName.trim()) { flash("Add your business name first."); $("f-fromName").focus(); return false; } return true;
}
const file = async () => new File([await pdf(plan(doc), title(doc))], fileName(doc), { type: "application/pdf" });
async function savePdf() { if (!ready()) return; const f = await file(); download(f.name, f.type, f); flash("PDF saved to your downloads"); }
function message() {
  const sum = totals(doc), who = doc.toName ? `Hi ${doc.toName},` : "Hi,", me = doc.fromName, total = `${money(KIND === "invoice" ? sum.due : sum.total, doc.cur)} ${doc.cur}`;
  if (KIND === "receipt" || doc.done) return `${who}\n\nThank you for your payment of ${money(sum.total, doc.cur)} ${doc.cur}. Your ${KIND} ${doc.no} is attached.\n\n${me}`;
  if (KIND === "quote") return `${who}\n\nThank you for asking. Quote ${doc.no} for ${total} is attached${doc.due ? `, and it’s good until ${nice(doc.due)}` : ""}. Reply to this message if you’d like to go ahead, or if you want anything changed.\n\n${me}`;
  if (KIND !== "invoice") return `${who}\n\n${title({ ...doc, fromName: "" })}${KIND === "delivery" ? "" : ` for ${total}`} is attached.${KIND === "order" ? `${doc.due ? ` We need it by ${nice(doc.due)}.` : ""} Please reply to confirm.` : KIND === "delivery" ? " Please check it against what you received." : doc.po ? ` It lowers what you owe on ${doc.po}.` : ""}\n\nThank you,\n${me}`;
  return `${who}\n\nInvoice ${doc.no} for ${total} is attached. ${doc.terms === "0" ? "It’s due on receipt." : doc.due ? `It’s due on ${nice(doc.due)}.` : ""}${doc.pay ? `\n\nHow to pay:\n${doc.pay}` : ""}\n\nThank you,\n${me}`;
}
function open(d, words) { doc = d; wasPaid = null; lastTotal = null; if (doc.title === document.body.dataset.title) doc.title = ""; show(); if (words) flash(words); }
const go = (d, words) => { putDoc(d); save("words", words); location.href = `${HOME[d.kind]}#open=${d.id}`; };

/* ---------- Buttons ---------- */
for (const k of FIELDS) {
  const n = $("f-" + k); if (!n) continue;
  n.addEventListener(n.tagName === "SELECT" ? "change" : "input", () => {
    doc[k] = n.value;
    if ((k === "terms" || k === "date") && /^\d+$/.test(doc.terms) && doc.date) { doc.due = addDays(doc.date, +doc.terms); if ($("f-due")) $("f-due").value = doc.due; }
    if (k === "due") { doc.terms = "own"; $("f-terms").value = "own"; }
    if (k === "preset" && n.value !== "own") { doc.taxes = PLACES[n.value].map(([a, r]) => ({ n: a, r: String(r) })); doc.taxLabel = n.value === "none" ? doc.taxLabel : "GST/HST no."; showTaxes(); }
    if (k === "preset" && n.value === "own") doc.taxLabel = "Tax no.";
    if (k === "preset" && n.value === "own" && !doc.taxes.length) { doc.taxes.push({ n: "", r: "" }); showTaxes(); $("taxes").querySelector("input").focus(); }
    if (k === "toName") { const old = allDocs().filter(d => d.id !== doc.id && d.toName === n.value && d.toInfo).pop(); if (old && !doc.toInfo) { doc.toInfo = old.toInfo; $("f-toInfo").value = doc.toInfo; } }
    paint();
  });
}
for (const r of document.querySelectorAll("[name=look], [name=color]")) r.onchange = () => { doc[r.name] = r.value; showColor(); paint(); };
$("own-color").oninput = e => { doc.color = e.target.value; for (const r of document.querySelectorAll("[name=color]")) r.checked = false; showColor(); paint(); };
for (const k of ["sign", "accept"]) if ($("f-" + k)) $("f-" + k).onchange = e => { doc[k] = e.target.checked; paint(); };
if ($("f-shipTax")) $("f-shipTax").onchange = e => { doc.shipTax = e.target.checked; paint(); };
$("add").onclick = () => { const item = { d: "", q: "1", p: "", x: true }; doc.items.push(item); const li = addRow(item); li.classList.add("new"); li.querySelector(".what").focus(); paint(); };
if ($("add-tax")) $("add-tax").onclick = () => { if (doc.taxes.length >= 6) return; doc.taxes.push({ n: "", r: "" }); doc.preset = $("f-preset").value = "own"; showTaxes(); $("taxes").lastChild.querySelector("input").focus(); };
for (const b of document.querySelectorAll("[data-pdf]")) b.onclick = savePdf;
$("print").onclick = () => { if (ready()) window.print(); };
$("send").onclick = async () => {
  if (!ready()) return; const f = await file();
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: title(doc), text: message() }); return; } catch (e) { if (e.name === "AbortError") return; } }
  download(f.name, f.type, f); copy(message(), "PDF saved and a message copied. Paste it into your email and attach the PDF.");
};
$("words").onclick = () => { if (ready()) copy(message(), "Message copied, ready to paste"); };
if ($("pay-toggle")) $("pay-toggle").onclick = () => { doc.done = !doc.done; doc.doneOn = doc.done ? day() : ""; paint(); if (doc.done) { flash("Paid. Nice work!"); setTimeout(coins, 350); } if (doc.done && innerWidth < 960) $("paper").scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" }); };
$("new").onclick = () => { history.replaceState(null, "", location.pathname); open(freshDoc(KIND), blank(doc) ? "" : `Saved. Here’s a new one.`); $("f-toName").focus(); };
$("again").onclick = () => { const n = copyDoc(doc); putDoc(n); open(n, `${n.no} is ready, dated ${nice(n.date)}`); };
if ($("to-invoice")) $("to-invoice").onclick = () => go(turnInto(doc, "invoice"), "Your quote is now an invoice");
if ($("to-receipt")) $("to-receipt").onclick = () => { const r = turnInto(doc, "receipt"); if (!doc.done) { doc.done = true; doc.doneOn = day(); putDoc(doc); } go(r, "Receipt made, and the invoice is marked as paid"); };
if ($("to-credit")) $("to-credit").onclick = () => go(turnInto(doc, "credit"), "Credit note made. Keep only the lines you are crediting.");
if ($("to-delivery")) $("to-delivery").onclick = () => go(turnInto(doc, "delivery"), "Delivery note made, without prices");
if ($("use-lines")) $("use-lines").onclick = () => { doc.items = doc.items.filter(used).concat(EXAMPLE.items.map(i => ({ d: i.d, q: i.q || "1", p: i.p, x: true }))); show(); flash("Added. Change the words and prices to match your job."); };
if ($("peek")) $("peek").onclick = () => $("paper").scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
$("logo").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return; const img = new Image(), url = URL.createObjectURL(f);
  try {
    img.src = url; await img.decode(); const w0 = img.naturalWidth || 400, h0 = img.naturalHeight || 200, s = Math.min(1, 520 / w0, 320 / h0), c = make("canvas", null, "", { width: Math.max(1, Math.round(w0 * s)), height: Math.max(1, Math.round(h0 * s)) }), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); logo = { w: c.width, h: c.height, src: c.toDataURL("image/jpeg", .92) };
    if (!save("logo", logo)) flash("Your logo is on this one, but the browser couldn’t save it for next time."); $("logo-off").hidden = false; paint();
  } catch { flash("That picture couldn’t be opened. Try a PNG or JPG."); } finally { URL.revokeObjectURL(url); }
};
$("logo-off").onclick = () => { logo = null; save("logo", null); $("logo-off").hidden = true; paint(); $("logo").focus(); };

/* ---------- Signature, drawn with a finger or the mouse ---------- */
$("sign-open").onclick = () => {
  const box = make("dialog", null, "sign-box", { ariaLabel: "Draw your signature" }), c = make("canvas", null, "", { width: 900, height: 330 }), g = c.getContext("2d"), row = make("div", null, "btns"); let drawn = false, last = null, area = null;
  const clean = () => { g.fillStyle = "#fff"; g.fillRect(0, 0, 900, 330); g.strokeStyle = "#14243c"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round"; drawn = false; area = [900, 330, 0, 0]; }; clean();
  const at = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 900, (e.clientY - b.top) / b.height * 330]; };
  const to = p => { g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; drawn = true; area = [Math.min(area[0], p[0]), Math.min(area[1], p[1]), Math.max(area[2], p[0]), Math.max(area[3], p[1])]; };
  c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); last = at(e); to(last); }; c.onpointermove = e => { if (last) for (const m of e.getCoalescedEvents?.() || [e]) to(at(m)); }; c.onpointerup = c.onpointercancel = () => { last = null; };
  row.append(make("button", "Use it", "btn main", { type: "button", onclick: () => {
    if (!drawn) return box.close(); const x = Math.max(0, area[0] - 12), y = Math.max(0, area[1] - 12), w = Math.min(900, area[2] + 12) - x, h = Math.min(330, area[3] + 12) - y, small = make("canvas", null, "", { width: Math.round(w / 1.5), height: Math.round(h / 1.5) }); small.getContext("2d").drawImage(c, x, y, w, h, 0, 0, small.width, small.height);
    sign = { w: small.width, h: small.height, src: small.toDataURL("image/jpeg", .92) }; save("sign", sign); doc.sign = true; show(); box.close(); flash("Your signature is on the page");
  } }), make("button", "Clear", "btn", { type: "button", onclick: clean }), make("button", "Cancel", "quiet", { type: "button", onclick: () => box.close() }));
  box.append(make("h2", "Sign here"), c, make("p", "Use your finger, a pen or the mouse. It stays on this device.", "fine"), row); box.onclose = () => box.remove(); document.body.append(box); box.showModal();
};
$("sign-off").onclick = () => { sign = null; save("sign", null); doc.sign = false; show(); };

/* ---------- Start ---------- */
function start() {
  const docs = allDocs(), id = (location.hash.match(/^#open=([\w-]+)$/) || [])[1], found = id && docs.find(d => d.id === id && d.kind === KIND);
  $("past-clients").replaceChildren(...[...new Set(docs.map(d => d.toName).filter(Boolean))].map(v => make("option", null, "", { value: v })));
  past = new Map(docs.flatMap(d => d.items).filter(i => i.d.trim()).map(i => [i.d, i.p])); $("past-items").replaceChildren(...[...past.keys()].slice(-200).map(v => make("option", null, "", { value: v })));
  const words = load("words", ""); if (words) save("words", ""); const hand = location.hash === "#hand" && load("hand", null);
  if (hand) { save("hand", null); history.replaceState(null, "", location.pathname); const n = freshDoc(KIND, { items: hand.items }); putDoc(n); return open(n, "Your hours are on a new invoice"); }
  if (id && !found) flash("That one isn’t saved in this browser.");
  open(found || freshDoc(KIND), words);
}
window.addEventListener("hashchange", start); start();
if (!calm()) $("paper").classList.add("arrive");
