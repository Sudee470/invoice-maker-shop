"use strict";
// Always use the secure address.
if (location.protocol === "http:" && location.hostname.endsWith("invoicemaker.shop")) location.replace("https:" + location.href.slice(5));
const $ = id => document.getElementById(id);
const make = (tag, text, cls, more) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return Object.assign(n, more || {}); };
// Reads 1200, 1,200.50, $1 200 and 12,5 the way people mean them.
function num(v) {
  let s = String(v ?? "").replace(/[^\d.,\-]/g, "");
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (/^-?\d{1,3}(,\d{2,3})*,\d{3}$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = parseFloat(s); return isFinite(n) ? n : NaN;
}
const or0 = v => num(v) || 0;
const tidy = (n, places = 2) => String(+n.toFixed(places));
// Everything is kept in this browser only.
const load = (key, other) => { try { return JSON.parse(localStorage.getItem("bar-" + key)) ?? other; } catch { return other; } };
const save = (key, value) => { try { localStorage.setItem("bar-" + key, JSON.stringify(value)); return true; } catch { return false; } };
const say = text => { $("live").textContent = ""; requestAnimationFrame(() => { $("live").textContent = text; }); };
let flashing;
const flash = text => { say(text); $("live").classList.add("on"); clearTimeout(flashing); flashing = setTimeout(() => $("live").classList.remove("on"), 3200); };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const again = (node, cls) => { node.classList.remove(cls); void node.getBoundingClientRect(); node.classList.add(cls); };
// Coins fall when an invoice is paid.
function coins() {
  if (calm()) return; const box = make("div", null, "coins", { ariaHidden: "true" });
  for (let i = 0; i < 34; i++) { const c = make("i", "$"); c.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "vw"); c.style.setProperty("--wait", (Math.random() * .7).toFixed(2) + "s"); c.style.setProperty("--size", (Math.random() * 16 + 18).toFixed(0) + "px"); c.style.setProperty("--spin", (Math.random() * 900 + 360).toFixed(0) + "deg"); box.append(c); }
  document.body.append(box); setTimeout(() => box.remove(), 3600);
}
async function copy(text, done = "Copied") { try { await navigator.clipboard.writeText(text); flash(done); } catch { flash("Your browser blocked copying. Select the text and copy it."); } }
function download(name, type, data) {
  const a = make("a", null, "", { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const asDate = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = asDate(s); d.setDate(d.getDate() + n); return day(d); };
// A month later, staying inside the month: 31 January becomes 28 February.
const nextMonth = s => { const [y, m, d] = s.split("-").map(Number); return day(new Date(y, m, Math.min(d, new Date(y, m + 1, 0).getDate()), 12)); };
const daysApart = (a, b) => Math.round((asDate(b) - asDate(a)) / 864e5);
const nice = s => /^\d{4}-\d\d-\d\d$/.test(s || "") ? asDate(s).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" }).replace(".", "") : "";

for (const b of document.querySelectorAll("[data-copy]")) b.onclick = () => copy($(b.dataset.copy).innerText, "Message copied");
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
window.addEventListener("beforeinstallprompt", e => { const b = $("install"); if (!b) return; e.preventDefault(); b.hidden = false; b.onclick = () => { b.hidden = true; e.prompt(); }; });
