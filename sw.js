"use strict";
// Keeps the tools working without internet. Always asks the network first, so updates show at once.
const BOX = "pages-1";
const START = ["/", "/quote-maker", "/receipt-maker", "/rent-receipt", "/purchase-order", "/delivery-note", "/credit-note", "/invoice-template", "/my-documents", "/expense-tracker", "/timesheet-calculator", "/hourly-rate-calculator", "/profit-margin-calculator", "/markup-calculator", "/break-even-calculator", "/payment-fee-calculator", "/late-fee-calculator", "/sales-tax-calculator", "/discount-calculator", "/salary-to-hourly", "/self-employed-invoice", "/contractor-invoice", "/cleaning-invoice", "/photography-invoice", "/consulting-invoice", "/landscaping-invoice", "/how-to-write-an-invoice", "/get-paid-on-time", "/gst-hst-on-invoices", "/payment-terms", "/invoice-numbers", "/invoice-vs-receipt", "/style.css", "/core.js", "/paper.js", "/docs.js", "/books.js", "/calc.js", "/money.js", "/font.woff2"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(c => Promise.allSettled(START.map(u => c.add(u))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k !== BOX).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX);
    try {
      const r = await fetch(e.request);
      if (r.ok && r.type === "basic" && !r.redirected) e.waitUntil(box.put(url.pathname, r.clone()));
      return r;
    } catch (problem) {
      const kept = await box.match(url.pathname) || await box.match(url.pathname.replace(/(index)?\.html$/, ""));
      if (kept) return kept;
      throw problem;
    }
  })());
});
