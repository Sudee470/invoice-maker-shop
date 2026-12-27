# Invoice Maker Shop

Free invoice, quote and receipt maker with price calculators, at https://invoicemaker.shop. Plain HTML, CSS and JavaScript. Everything a visitor types stays in their browser.

- `make-pages.py` writes every page, `sitemap.xml` and `sw.js`. Change the words there, then run `python3 make-pages.py`.
- `paper.js` holds the money sums, the page layout and the PDF writer. `docs.js` is the editor, `books.js` the saved list, `calc.js` the calculators, `money.js` the expense tracker.
- Tax rates are in `docs.js` (`PLACES`) and `make-pages.py`. Check them against the CRA each January.
- The font is Hanken Grotesk, under the SIL Open Font License (`font-licence.txt`).

## Publishing

`invoicemaker.shop` is served by the Cloudflare Worker `invoicemaker-site`. Copy the site files (not the README, `make-pages.py`, `hosting` or `www-redirect`) into `hosting/site`, then run `wrangler deploy` in `hosting`. `www-redirect` sends the www address to the main one.
