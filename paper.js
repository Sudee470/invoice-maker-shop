"use strict";
/* Money, page layout and the PDF file. One layout feeds the preview, the PDF and printing, so they always match. */

/* ---------- Money ---------- */
const CURRENCY = { CAD: "$", USD: "$", EUR: "€", GBP: "£", AUD: "$", NZD: "$", INR: "Rs ", NPR: "Rs ", SGD: "S$", HKD: "HK$", JPY: "¥", CHF: "CHF ", MXN: "MX$", PHP: "PHP ", ZAR: "R ", AED: "AED ", NGN: "NGN " };
const places = cur => cur === "JPY" ? 0 : 2;
const units = (n, cur) => { const v = n * 10 ** places(cur); return Math.sign(v) * Math.round(Math.abs(v) + 1e-7); };   // whole cents
const money = (cents, cur = "CAD") => {
  const p = places(cur), n = Math.abs(cents) / 10 ** p;
  return (cents < 0 ? "-" : "") + (CURRENCY[cur] ?? cur + " ") + n.toLocaleString(cur === "INR" || cur === "NPR" ? "en-IN" : "en-US", { minimumFractionDigits: p, maximumFractionDigits: p });
};
const used = i => String(i.d || "").trim() || or0(i.p);
const quantity = i => String(i.q ?? "").trim() === "" ? 1 : or0(i.q);
function totals(doc) {
  const cur = doc.cur, lines = doc.items.map(i => units(quantity(i) * or0(i.p), cur)), sub = lines.reduce((a, b) => a + b, 0);
  const off = sub <= 0 ? 0 : Math.min(sub, Math.max(0, doc.discKind === "$" ? units(or0(doc.disc), cur) : units(sub / 10 ** places(cur) * or0(doc.disc) / 100, cur)));
  const taxed = lines.reduce((a, b, i) => a + (doc.items[i].x === false ? 0 : b), 0), ship = units(Math.max(0, or0(doc.ship)), cur);
  // The discount is shared over every line, so only the taxed part of it lowers the tax.
  const base = taxed - (sub > 0 ? Math.round(off * taxed / sub) : 0) + (doc.shipTax === false ? 0 : ship);
  const taxes = (doc.taxes || []).filter(t => or0(t.r)).map(t => ({ name: `${t.n || "Tax"} ${tidy(or0(t.r), 3)}%`, amount: Math.round(base * or0(t.r) / 100) }));
  const total = sub - off + ship + taxes.reduce((a, t) => a + t.amount, 0);
  const full = doc.done || doc.kind === "receipt", paid = full ? total : Math.min(Math.max(0, units(or0(doc.paid), cur)), Math.max(0, total));
  return { lines, sub, off, ship, taxes, total, paid, due: total - paid };
}

/* ---------- Letter widths of Helvetica, for wrapping and lining up numbers ---------- */
const WIDE = "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584".split(" ").map(Number);
const BOLD = "278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584".split(" ").map(Number);
const MORE = { "\u00a0": 278, "€": 556, "£": 556, "¥": 556, "¢": 556, "–": 556, "—": 1000, "‘": [222, 278], "’": [222, 278], "“": [333, 500], "”": [333, 500], "•": 350, "…": 1000, "©": 737, "®": 737, "™": 1000, "°": 400, "×": 584, "·": 278, "½": 834, "¼": 834, "¾": 834, "ß": 611, "æ": 889, "Æ": 1000, "ø": 611, "Ø": 778, "œ": 944, "Œ": 1000, "«": 556, "»": 556, "¿": 611, "¡": 333, "§": 556, "²": 333, "³": 333, "±": 584, "í": 278, "ì": 278, "î": 278, "ï": 278 };
const HIGH = "€\0‚ƒ„…†‡ˆ‰Š‹Œ\0Ž\0\0‘’“”•–—˜™š›œ\0žŸ";   // character codes 128 to 159 in the PDF's built-in alphabet
const code = ch => { const c = ch.codePointAt(0); if (c >= 32 && c < 127 || c >= 160 && c < 256) return c; const i = c ? HIGH.indexOf(ch) : -1; return i < 0 ? 0 : 128 + i; };
let ruler;
function width(text, size, bold) {
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0), known = MORE[ch];
    if (c >= 32 && c < 127) w += (bold ? BOLD : WIDE)[c - 32];
    else if (known) w += Array.isArray(known) ? known[+!!bold] : known;
    else if (code(ch)) { const b = ch.normalize("NFD").charCodeAt(0); w += b >= 32 && b < 127 ? (bold ? BOLD : WIDE)[b - 32] : 556; }
    else { ruler ||= document.createElement("canvas").getContext("2d"); ruler.font = `${bold ? 700 : 400} 100px Helvetica, Arial, sans-serif`; w += ruler.measureText(ch).width * 10; }
  }
  return w * size / 1000;
}
function wrap(text, size, room, bold) {
  const out = [];
  for (const para of String(text ?? "").replace(/\t/g, " ").split(/\r?\n/)) {
    let line = "";
    for (let word of para.split(/ +/)) {
      if (line && width(line + " " + word, size, bold) > room) { out.push(line); line = ""; }
      while (width(word, size, bold) > room) { let n = [...word].length; const all = [...word]; while (n > 1 && width(all.slice(0, n).join(""), size, bold) > room) n--; out.push(all.slice(0, n).join("")); word = all.slice(n).join(""); }
      line = line ? line + " " + word : word;
    }
    out.push(line);
  }
  while (out.length && !out[out.length - 1]) out.pop();
  return out;
}

/* ---------- Layout: a list of things to draw on each page ---------- */
const COLORS = { green: "#00794f", blue: "#1d5fc4", purple: "#6a3fc0", coral: "#c93a2c", teal: "#0b7285", navy: "#1f3a6e", pink: "#b8246b", orange: "#ad4b00", black: "#22272e" };
// Any colour works: pale ones are made darker until white words on them are easy to read.
function ink(c) {
  if (COLORS[c]) return COLORS[c]; if (!/^#[0-9a-f]{6}$/i.test(c || "")) return COLORS.green;
  let v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const light = () => { const [r, g, b] = v.map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  while (1.05 / (light() + .05) < 4.6) v = v.map(n => Math.floor(n * .96)); return "#" + v.map(n => n.toString(16).padStart(2, "0")).join("");
}
const pale = c => "#" + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(c.slice(i, i + 2), 16)) * .13).toString(16).padStart(2, "0")).join("");
const WORDS = {
  invoice: { title: "INVOICE", to: "Bill to", no: "Invoice no.", date: "Date", total: "Total", due: "Amount due" },
  quote: { title: "QUOTE", to: "Prepared for", no: "Quote no.", date: "Date", total: "Quote total", due: "Quote total" },
  receipt: { title: "RECEIPT", to: "Received from", no: "Receipt no.", date: "Date paid", total: "Total paid", due: "Total paid" },
  order: { title: "PURCHASE ORDER", to: "Supplier", no: "Order no.", date: "Date", total: "Order total", due: "Order total" },
  delivery: { title: "DELIVERY NOTE", to: "Deliver to", no: "Delivery no.", date: "Date", total: "", due: "" },
  credit: { title: "CREDIT NOTE", to: "Credit to", no: "Credit no.", date: "Date", total: "Total credit", due: "Total credit" },
};
function layout(doc, logo, sample, sign) {
  const [W, H] = doc.size === "A4" ? [595, 842] : [612, 792], M = 48, R = W - M, INK = "#1c2733", SOFT = "#5c6875", LINE = "#d6dde3", color = ink(doc.color), words = WORDS[doc.kind], sum = totals(doc), cur = doc.cur;
  const pages = []; let ops, y;
  const text = (s, x, yy, size, o = {}) => { if (s) ops.push({ t: "text", s: String(s), x, y: yy, size, b: !!o.b, c: o.c || INK, a: o.a || "l" }); };
  const line = (x1, x2, yy, c = LINE, w = .8) => ops.push({ t: "rect", x: x1, y: yy - w / 2, w: x2 - x1, h: w, c });
  const rect = (x, yy, w, h, c) => ops.push({ t: "rect", x, y: yy, w, h, c });
  const fit = (s, size, room, b) => { while (size > 8 && width(s, size, b) > room) size -= .5; return size; };
  const frame = () => {
    ops = []; pages.push(ops);
    if (doc.look === "edge") rect(0, 0, 14, H, color);
    if (sample) ops.push({ t: "stamp", s: "SAMPLE", x: W / 2, y: H * .56, size: 96, c: "#eef1f4", turn: -28, bare: true });
  };
  const title = doc.title || words.title, name = doc.fromName || "Your business name";
  const lw = logo ? logo.w / logo.h : 0, box = (mw, mh) => { const h = Math.min(mh, mw / lw); return [h * lw, h]; };
  frame();
  if (doc.look === "band") {
    rect(0, 0, W, 104, color); let x = M;
    if (logo) { const [w, h] = box(130, 48); rect(M, 52 - h / 2 - 6, w + 12, h + 12, "#ffffff"); ops.push({ t: "img", x: M + 6, y: 52 - h / 2, w, h }); x += w + 26; }
    const ts = fit(title, 26, 230, true), room = R - width(title, ts, true) - 20 - x, ns = fit(name, 17, room, true);
    text(name, x, 58, ns, { b: true, c: "#ffffff" }); text(title, R, 61, ts, { b: true, c: "#ffffff", a: "r" }); y = 138;
  } else if (doc.look === "soft") {
    rect(0, 0, W, 112, pale(color)); rect(0, 112, W, 3, color); let x = M; if (logo) { const [w, h] = box(130, 48); rect(M, 56 - h / 2 - 6, w + 12, h + 12, "#ffffff"); ops.push({ t: "img", x: M + 6, y: 56 - h / 2, w, h }); x += w + 26; }
    const ts = fit(title, 25, 240, true); text(title, R, 65, ts, { b: true, c: color, a: "r" }); text(name, x, 62, fit(name, 16, R - width(title, ts, true) - 20 - x, true), { b: true }); y = 146;
  } else if (doc.look === "middle") {
    let top = 40; if (logo) { const [w, h] = box(160, 46); ops.push({ t: "img", x: (W - w) / 2, y: 26, w, h }); top = 90; }
    text(name, W / 2, top + 8, fit(name, 17, R - M, true), { b: true, a: "c" }); top += 26; const ts = fit(title, 12, 260, true), tw = width(title, ts, true) / 2 + 14; text(title, W / 2, top + 8, ts, { b: true, c: color, a: "c" }); line(M, W / 2 - tw, top + 4, color, 1.4); line(W / 2 + tw, R, top + 4, color, 1.4); y = top + 40;
  } else if (doc.look === "edge") {
    const ts = fit(title, 30, 300, true); text(title, M, 72, ts, { b: true, c: color });
    if (logo) { const [w, h] = box(150, 60); ops.push({ t: "img", x: R - w, y: 34, w, h }); } else text(name, R, 70, fit(name, 14, R - M - width(title, ts, true) - 24, true), { b: true, a: "r" });
    y = 124;
  } else {
    let x = M; if (logo) { const [w, h] = box(150, 56); ops.push({ t: "img", x: M, y: 36, w, h }); x += w + 14; }
    const ts = fit(title, 24, 230, true); text(title, R, 70, ts, { b: true, c: color, a: "r" });
    text(name, x, 69, fit(name, 16, R - width(title, ts, true) - 20 - x, true), { b: true });
    line(M, R, 106, color, 2); y = 134;
  }
  // From, to, and the numbers
  const column = (head, first, more, x, room) => {
    let yy = y; text(head, x, yy, 9, { b: true, c: color }); yy += 15;
    for (const l of wrap(first, 10.5, room, true)) { text(l, x, yy, 10.5, { b: true }); yy += 13.5; }
    for (const l of wrap(more, 9.5, room)) { text(l, x, yy, 9.5, { c: SOFT }); yy += 13; }
    return yy;
  };
  const mx = R - 160, tax = String(doc.taxNo || "").trim();
  const one = column("From", name, [doc.fromInfo, tax && `${doc.taxLabel || "Tax no."} ${tax}`].filter(Boolean).join("\n"), M, 158), two = column(words.to, doc.toName || (doc.kind === "receipt" ? "Customer name" : doc.kind === "order" ? "Supplier name" : "Client name"), doc.toInfo, M + 178, 160);
  let my = y;
  for (const [k, v, strong] of [[words.no, doc.no], [words.date, nice(doc.date)], ...(doc.kind === "receipt" ? [["Paid by", doc.method]] : doc.kind === "delivery" || doc.kind === "credit" ? [] : [[{ quote: "Valid until", order: "Needed by" }[doc.kind] || "Due", doc.terms === "0" && doc.kind === "invoice" ? "On receipt" : nice(doc.due), true]]), ...(doc.po ? [[doc.poLabel || "Reference", doc.po]] : [])]) {
    if (!v) continue; text(k, mx, my, 9.5, { c: SOFT }); const room = 160 - width(k, 9.5) - 8; text(v, R, my, fit(v, 9.5, room, true), { b: true, a: "r" }); my += 16;
  }
  y = Math.max(one, two, my) + 18;
  // Lines
  const END = H - 56, Q = R - 176, P = R - 88, bare = doc.kind === "delivery", QX = bare ? R - 10 : Q, descRoom = QX - 52 - M - 8;
  const head = () => { rect(M, y, R - M, 24, color); for (const [s, x, a] of [["Description", M + 10, "l"], ["Qty", QX, "r"], ...(bare ? [] : [["Price", P, "r"], ["Amount", R - 10, "r"]])]) text(s, x, y + 16, 9.5, { b: true, c: "#ffffff", a }); y += 24; };
  const turn = again => { frame(); y = 60; text(`${title} ${doc.no || ""}`.trim(), M, y - 8, 10, { b: true, c: SOFT }); y += 8; if (again) head(); };
  const rows = doc.items.map((i, n) => [i, sum.lines[n]]).filter(([i]) => used(i)); head();
  for (const [i, amount] of rows) {
    const mark = !bare && sum.taxes.length && i.x === false ? " (no tax)" : "", all = wrap((String(i.d || "").trim() || "Item") + mark, 10, descRoom), q = tidy(quantity(i), 3), price = money(units(or0(i.p), cur), cur);
    let first = true;
    for (let k = 0; k < all.length;) {   // a very long description may carry on to the next page
      if (y + Math.min(all.length - k, 3) * 13.5 + 14 > END) turn(true);
      const n = Math.min(all.length - k, Math.max(1, Math.floor((END - y - 14) / 13.5)));
      all.slice(k, k + n).forEach((l, j) => text(l, M + 10, y + 17 + j * 13.5, 10));
      if (first) { text(q, QX, y + 17, fit(q, 10, 48), { a: "r" }); if (!bare) { text(price, P, y + 17, fit(price, 10, 80), { a: "r" }); const s = money(amount, cur); text(s, R - 10, y + 17, fit(s, 10, 72, true), { a: "r", b: true }); } first = false; }
      y += n * 13.5 + 13; k += n; line(M, R, y);
    }
  }
  // Totals
  if (bare) y += 26; else {
  const list = [];
  if (sum.off || sum.ship || sum.taxes.length) list.push(["Subtotal", money(sum.sub, cur)]);
  if (sum.off) list.push([doc.discKind === "$" ? "Discount" : `Discount ${tidy(or0(doc.disc), 2)}%`, money(-sum.off, cur)]);
  if (sum.ship) list.push(["Shipping", money(sum.ship, cur)]);
  for (const t of sum.taxes) list.push([t.name, money(t.amount, cur)]);
  const settled = doc.kind === "invoice" && sum.paid > 0; if (settled) list.push(["Total", money(sum.total, cur), true], ["Paid", money(-sum.paid, cur)]);
  if (y + list.length * 18 + 62 > END) turn(false);
  const tx = R - 226, startY = y; y += 12;
  for (const [k, v, b] of list) { y += 14; text(k, tx + 10, y, 10, { c: b ? INK : SOFT, b }); text(v, R - 10, y, fit(v, 10, 110, b), { a: "r", b }); y += 4; }
  y += 8; rect(tx, y, R - tx, 34, color);
  const label = `${settled ? words.due : words.total} (${cur})`, big = money(settled ? sum.due : sum.total, cur); text(label, tx + 10, y + 21.5, 10.5, { b: true, c: "#ffffff" }); text(big, R - 10, y + 22.5, fit(big, 15, R - tx - 34 - width(label, 10.5, true), true), { b: true, c: "#ffffff", a: "r" });
  if (!sample && (doc.done || doc.kind === "receipt")) ops.push({ t: "stamp", s: "PAID", x: M + 128, y: Math.max(startY + 48, y - 2), size: 34, c: "#c93a2c", turn: -10, sub: doc.done && doc.doneOn && doc.kind === "invoice" ? nice(doc.doneOn) : "" });
  y += 34 + 26;
  }
  // Words under the totals
  for (const [h, body] of [[doc.payLabel || "How to pay", doc.kind === "invoice" && doc.pay], ["Notes", doc.note]]) {
    const all = wrap(body || "", 9.5, R - M - 10); if (!all.length) continue;
    if (y + 15 + Math.min(all.length, 2) * 13 > END) turn(false);
    text(h, M, y, 9.5, { b: true, c: color }); y += 15;
    for (const l of all) { if (y > END) { turn(false); y += 8; } text(l, M, y, 9.5); y += 13; }
    y += 12;
  }
  // Signatures: mine on the right, and a line for the client on the left
  const mine = doc.sign && sign, theirs = doc.accept && ["quote", "delivery", "order"].includes(doc.kind);
  if (mine || theirs) {
    if (y + 78 > END) turn(false); y += 58; const half = 210;
    if (mine) { const k = Math.min(150 / sign.w, 46 / sign.h); ops.push({ t: "img", k: "Sign", x: R - half + 6, y: y - 3 - sign.h * k, w: sign.w * k, h: sign.h * k }); line(R - half, R, y, INK, .8); text(wrap(`Signed by ${name}`, 9, half)[0], R - half, y + 13, 9, { c: SOFT }); }
    if (theirs) { line(M, M + half, y, INK, .8); text(doc.kind === "delivery" ? "Received by" : "Accepted by", M, y + 13, 9, { c: SOFT }); text("Date", M + half - 62, y + 13, 9, { c: SOFT }); }
  }
  if (pages.length > 1) pages.forEach((p, n) => p.push({ t: "text", s: `Page ${n + 1} of ${pages.length}`, x: W / 2, y: H - 26, size: 8.5, c: SOFT, a: "c" }));
  return { W, H, pages, pics: { Logo: logo, Sign: sign }, sum };
}

/* ---------- On screen ---------- */
const SVG = "http://www.w3.org/2000/svg";
const shape = (tag, at, text) => { const n = document.createElementNS(SVG, tag); for (const k in at) if (at[k] != null) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; return n; };
const edge = (o, w) => ({ x: -w / 2 - 12, y: -o.size * (o.sub ? .78 : .72), w: w + 24, h: o.size * (o.sub ? 1.75 : 1.38) });
function draw(plan) {
  return plan.pages.map((ops, n) => {
    const svg = shape("svg", { viewBox: `0 0 ${plan.W} ${plan.H}`, class: "sheet", role: "img", "aria-label": plan.pages.length > 1 ? `Preview, page ${n + 1}` : "Preview of your document", "font-family": "Helvetica, Arial, sans-serif" });
    svg.append(shape("rect", { width: plan.W, height: plan.H, fill: "#fff" }));
    for (const o of ops) {
      if (o.t === "rect") svg.append(shape("rect", { x: o.x, y: o.y, width: o.w, height: o.h, fill: o.c }));
      else if (o.t === "img") svg.append(shape("image", { x: o.x, y: o.y, width: o.w, height: o.h, href: plan.pics[o.k || "Logo"].src }));
      else if (o.t === "text") svg.append(shape("text", { x: o.x, y: o.y, "font-size": o.size, fill: o.c, "font-weight": o.b ? 700 : null, "text-anchor": { r: "end", c: "middle" }[o.a] }, o.s));
      else {
        const g = shape("g", { transform: `translate(${o.x} ${o.y}) rotate(${o.turn})` }), inner = shape("g", { class: o.bare ? null : "stamp" }), w = width(o.s, o.size, true), e = edge(o, w); g.append(inner);
        if (!o.bare) inner.append(shape("rect", { x: e.x, y: e.y, width: e.w, height: e.h, fill: "none", stroke: o.c, "stroke-width": 3.5, rx: 5 }));
        inner.append(shape("text", { x: 0, y: o.size * .33, "font-size": o.size, "font-weight": 700, fill: o.c, "text-anchor": "middle" }, o.s));
        if (o.sub) inner.append(shape("text", { x: 0, y: o.size * .73, "font-size": 9.5, "font-weight": 700, fill: o.c, "text-anchor": "middle" }, o.sub));
        svg.append(g);
      }
    }
    return svg;
  });
}

/* ---------- The PDF file ---------- */
const bytes64 = src => atob(src.split(",")[1]);
const simple = plan => plan.pages.every(p => p.every(o => !o.s || [...o.s].every(code)));
const f = n => String(+n.toFixed(2)), rgb = c => [1, 3, 5].map(i => f(parseInt(c.slice(i, i + 2), 16) / 255)).join(" ");
const quote = s => "(" + [...s].map(ch => { const c = String.fromCharCode(code(ch)); return "()\\".includes(c) ? "\\" + c : c; }).join("") + ")";
function assemble(W, H, contents, images, title) {
  // contents: one string of drawing orders per page. images: { name, w, h, data }
  const objects = [], add = s => objects.push(s), fonts = "<< /F1 3 0 R /F2 4 0 R >>";
  add("<< /Type /Catalog /Pages 2 0 R >>"); add("");
  for (const b of ["Helvetica", "Helvetica-Bold"]) add(`<< /Type /Font /Subtype /Type1 /BaseFont /${b} /Encoding /WinAnsiEncoding >>`);
  const pics = images.map(i => `/${i.name} ${add(`<< /Type /XObject /Subtype /Image /Width ${i.w} /Height ${i.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${i.data.length} >>\nstream\n${i.data}\nendstream`)} 0 R`).join(" ");
  const kids = contents.map(c => { const stream = add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`); return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font ${fonts} /XObject << ${pics} >> >> /Contents ${stream} 0 R >>`); });
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map(k => k + " 0 R").join(" ")}] >>`;
  const info = add(`<< /Title <FEFF${[...Array(title.length)].map((_, i) => title.charCodeAt(i).toString(16).padStart(4, "0")).join("").toUpperCase()}> >>`);
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n"; const at = objects.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), start = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Uint8Array.from(out, c => c.charCodeAt(0));
}
function orders(plan, ops) {
  const H = plan.H, put = (s, x, y, size, b, c, a) => `BT /F${b ? 2 : 1} ${f(size)} Tf ${rgb(c)} rg ${f(x - (a === "r" ? 1 : a === "c" ? .5 : 0) * width(s, size, b))} ${f(y)} Td ${quote(s)} Tj ET`;
  return ops.map(o => {
    if (o.t === "rect") return `${rgb(o.c)} rg ${f(o.x)} ${f(H - o.y - o.h)} ${f(o.w)} ${f(o.h)} re f`;
    if (o.t === "img") return `q ${f(o.w)} 0 0 ${f(o.h)} ${f(o.x)} ${f(H - o.y - o.h)} cm /${o.k || "Logo"} Do Q`;
    if (o.t === "text") return put(o.s, o.x, H - o.y, o.size, o.b, o.c, o.a);
    const r = -o.turn * Math.PI / 180, cos = Math.cos(r).toFixed(4), sin = Math.sin(r).toFixed(4), w = width(o.s, o.size, true), e = edge(o, w);
    return `q ${cos} ${sin} ${(-Math.sin(r)).toFixed(4)} ${cos} ${f(o.x)} ${f(H - o.y)} cm ${o.bare ? "" : `${rgb(o.c)} RG 3.5 w 1 j ${f(e.x)} ${f(-e.y - e.h)} ${f(e.w)} ${f(e.h)} re S `}${put(o.s, 0, -o.size * .33, o.size, true, o.c, "c")}${o.sub ? " " + put(o.sub, 0, -o.size * .73, 9.5, true, o.c, "c") : ""} Q`;
  }).join("\n");
}
// Names in scripts the PDF's built-in letters don't cover (Nepali, Arabic, Chinese…) are drawn as a sharp picture instead.
async function picture(plan, ops) {
  const S = 3, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = plan.W * S; c.height = plan.H * S; g.scale(S, S); g.fillStyle = "#fff"; g.fillRect(0, 0, plan.W, plan.H);
  const pics = {}; for (const k in plan.pics) if (plan.pics[k]) { pics[k] = new Image(); pics[k].src = plan.pics[k].src; await pics[k].decode(); }
  const put = (s, x, y, size, b, color, a) => { g.font = `${b ? 700 : 400} ${size}px Helvetica, Arial, sans-serif`; g.fillStyle = color; g.textAlign = { l: "left", r: "right", c: "center" }[a]; g.fillText(s, x, y); };
  for (const o of ops) {
    if (o.t === "rect") { g.fillStyle = o.c; g.fillRect(o.x, o.y, o.w, o.h); } else if (o.t === "img") g.drawImage(pics[o.k || "Logo"], o.x, o.y, o.w, o.h); else if (o.t === "text") put(o.s, o.x, o.y, o.size, o.b, o.c, o.a);
    else { g.save(); g.translate(o.x, o.y); g.rotate(o.turn * Math.PI / 180); const e = edge(o, width(o.s, o.size, true)); if (!o.bare) { g.strokeStyle = o.c; g.lineWidth = 3.5; g.strokeRect(e.x, e.y, e.w, e.h); } put(o.s, 0, o.size * .33, o.size, true, o.c, "c"); if (o.sub) put(o.sub, 0, o.size * .73, 9.5, true, o.c, "c"); g.restore(); }
  }
  return { w: c.width, h: c.height, data: bytes64(c.toDataURL("image/jpeg", .93)) };
}
async function pdf(plan, title) {
  if (simple(plan)) return assemble(plan.W, plan.H, plan.pages.map(p => orders(plan, p)), Object.entries(plan.pics).filter(([k, v]) => v && plan.pages.some(p => p.some(o => o.t === "img" && (o.k || "Logo") === k))).map(([name, v]) => ({ name, w: v.w, h: v.h, data: bytes64(v.src) })), title);
  const shots = []; for (const p of plan.pages) shots.push(await picture(plan, p));
  return assemble(plan.W, plan.H, shots.map((_, i) => `q ${plan.W} 0 0 ${plan.H} 0 0 cm /P${i} Do Q`), shots.map((s, i) => ({ ...s, name: "P" + i })), title);
}

/* ---------- What is saved ---------- */
const PREFIX = { invoice: "INV-001", quote: "QUO-001", receipt: "REC-001", order: "PO-001", delivery: "DEL-001", credit: "CR-001" }, HOME = { invoice: "./", quote: "quote-maker.html", receipt: "receipt-maker.html", order: "purchase-order.html", delivery: "delivery-note.html", credit: "credit-note.html" };
const allDocs = () => { const d = load("docs", []); return Array.isArray(d) ? d.map(cleanDoc).filter(Boolean) : []; };
const keepDocs = docs => save("docs", docs);
const getSign = () => getLogo("sign"), getLogo = (key = "logo") => { const l = load(key, null); return l && l.w > 0 && l.h > 0 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(l.src) ? l : null; };
// Only known fields of the right kind get in, whether from storage or from a backup file.
function cleanDoc(d) {
  if (!d || typeof d !== "object" || !WORDS[d.kind] || !/^[\w-]{3,40}$/.test(d.id || "")) return null;
  const out = { id: d.id, kind: d.kind, items: [], taxes: [] }, t = v => v == null ? "" : String(v).slice(0, 5000), date = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : "";
  for (const k of ["no", "terms", "fromName", "fromInfo", "taxNo", "toName", "toInfo", "disc", "ship", "paid", "method", "note", "pay", "po", "poLabel", "title", "preset", "taxLabel"]) out[k] = t(d[k]);
  out.date = date(d.date) || day(); out.due = date(d.due); out.doneOn = date(d.doneOn); out.discKind = d.discKind === "$" ? "$" : "%"; out.cur = CURRENCY[d.cur] ? d.cur : "CAD";
  out.color = COLORS[d.color] || /^#[0-9a-f]{6}$/i.test(d.color || "") ? d.color : "green"; out.sign = d.sign === true; out.accept = d.accept === true; out.look = ["band", "line", "edge", "soft", "middle"].includes(d.look) ? d.look : "band"; out.size = d.size === "A4" ? "A4" : "Letter"; out.done = d.done === true; out.shipTax = d.shipTax !== false; out.changed = +d.changed || 0;
  if (Array.isArray(d.items)) out.items = d.items.slice(0, 400).filter(i => i && typeof i === "object").map(i => ({ d: t(i.d), q: t(i.q), p: t(i.p), x: i.x !== false }));
  if (Array.isArray(d.taxes)) out.taxes = d.taxes.slice(0, 6).filter(i => i && typeof i === "object").map(i => ({ n: t(i.n), r: t(i.r) }));
  return out;
}
function nextNo(kind, docs = allDocs()) {
  const mine = docs.filter(d => d.kind === kind && d.no); if (!mine.length) return PREFIX[kind];
  const taken = new Set(mine.map(d => d.no)), last = mine.reduce((a, b) => { const n = d => +((d.no.match(/(\d+)\D*$/) || [])[1] || 0); return n(b) >= n(a) ? b : a; }); let no = last.no;
  do { no = /\d/.test(no) ? no.replace(/(\d+)(\D*)$/, (_, n, end) => String(+n + 1).padStart(n.length, "0") + end) : no + "-2"; } while (taken.has(no));
  return no;
}
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const blank = d => !d.toName.trim() && !d.items.some(used);
function freshDoc(kind, base = {}) {
  const me = load("me", {}), terms = kind === "quote" ? "30" : me.terms ?? "14", today = day();
  return cleanDoc({ fromName: me.fromName, fromInfo: me.fromInfo, taxNo: me.taxNo, taxLabel: me.taxLabel, pay: me.pay, note: (me.notes || {})[kind], cur: me.cur, color: me.color, look: me.look, size: me.size, taxes: me.taxes, preset: me.preset, method: "Cash", sign: !!me.sign && !!getSign(), accept: kind === "delivery", ...base,
    items: base.items?.length ? base.items : [{ d: "", q: "1", p: "" }], id: newId(), kind, no: nextNo(kind), date: today, terms, due: /^\d+$/.test(terms) ? addDays(today, +terms) : addDays(today, 14), done: false, doneOn: "", paid: "" });
}
function putDoc(doc) { const docs = allDocs(), i = docs.findIndex(d => d.id === doc.id); doc.changed = Date.now(); if (i < 0) docs.push(doc); else docs[i] = doc; return keepDocs(docs); }
const only = (d, keys) => Object.fromEntries(keys.map(k => [k, d[k]]));
const CONTENT = ["fromName", "fromInfo", "taxNo", "taxLabel", "toName", "toInfo", "items", "disc", "discKind", "ship", "shipTax", "taxes", "preset", "cur", "color", "look", "size", "note", "pay", "po", "poLabel", "sign"];
// The same work again, one month on. The new one is not paid and gets its own number.
function copyDoc(d) {
  const n = freshDoc(d.kind, only(d, CONTENT)); n.date = nextMonth(d.date); n.method = d.method; n.accept = d.accept; n.title = d.title; n.terms = d.terms;
  n.due = d.due ? (/^\d+$/.test(d.terms) ? addDays(n.date, +d.terms) : addDays(n.date, daysApart(d.date, d.due))) : ""; return n;
}
const turnInto = (d, kind) => { const keep = only(d, CONTENT.filter(k => k !== "note" && (k !== "pay" || d.pay))), n = freshDoc(kind, keep); n.po = d.no; n.poLabel = WORDS[d.kind].title[0] + WORDS[d.kind].title.slice(1).toLowerCase(); return n; };
const standing = d => { if (d.kind !== "invoice") return ""; if (d.done || (totals(d).total > 0 && totals(d).due === 0)) return "paid"; return d.due && d.due < day() ? "late" : "owed"; };
const fileName = d => `${WORDS[d.kind].title.toLowerCase()} ${d.no} ${d.toName}`.trim().replace(/[\\/:*?"<>|\s]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) + ".pdf";
const title = d => `${WORDS[d.kind].title[0]}${WORDS[d.kind].title.slice(1).toLowerCase()} ${d.no}${d.fromName ? " from " + d.fromName : ""}`;
const cleanCost = c => c && typeof c === "object" && /^[\w-]{3,40}$/.test(c.id || "") && /^\d{4}-\d\d-\d\d$/.test(c.date) && +c.cents >= 0 ? { id: c.id, date: c.date, what: String(c.what || "").slice(0, 200), cat: String(c.cat || "Other").slice(0, 40), cents: Math.round(+c.cents), tax: Math.max(0, Math.round(+c.tax || 0)) } : null;
