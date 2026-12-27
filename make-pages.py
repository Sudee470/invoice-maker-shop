#!/usr/bin/env python3
"""Writes every page of Invoice Maker Shop. Change the words here, then run: python3 make-pages.py"""
import json
from datetime import date
from html import escape
from pathlib import Path

NAME = "Invoice Maker Shop"
SITE = "https://invoicemaker.shop"  # change this if the site gets another address
REPO = "https://github.com/Sudee470/invoice-maker-shop"
HERE = Path(__file__).parent
ADS = '<meta name="google-adsense-account" content="ca-pub-5485156668753678">'
INDEXNOW = "b7f2c94e1a6d4f0c8e35d7a190c6b2f4"  # tells Bing and others that a page changed
VERIFY = ""  # the Google Search Console tag goes here
LOGO = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="#ffd23f" d="M9 5h17v22H9z" transform="rotate(8 17 16)"/><path fill="#fff" stroke="#08493a" stroke-width="2" stroke-linejoin="round" d="M5 3h18v26l-3-2.500-3 2.500-3-2.500-3 2.500-3-2.500L5 29z"/><path fill="none" stroke="#f0563f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m9.500 14 3.500 3.500 6-7"/></svg>'

GROUPS = [
    ("Make a document", "green", [
        ("index", "Invoice maker", "Bill a client and download a PDF"),
        ("quote-maker", "Quote and estimate maker", "Turns into an invoice in one tap"),
        ("receipt-maker", "Receipt maker", "Proof that you were paid"),
        ("rent-receipt", "Rent receipt", "For landlords and tenants"),
        ("purchase-order", "Purchase order", "Order from a supplier in writing"),
        ("delivery-note", "Delivery note", "What’s in the box, without prices"),
        ("credit-note", "Credit note", "Refund or correct an invoice"),
        ("invoice-template", "Invoice templates", "Word, Excel, Google and PDF files")]),
    ("Keep track", "teal", [
        ("my-documents", "My documents", "Who owes you, and what’s paid"),
        ("expense-tracker", "Expenses and profit", "What came in, what went out"),
        ("timesheet-calculator", "Timesheet", "Add up hours, then bill them")]),
    ("Price your work", "violet", [
        ("hourly-rate-calculator", "Hourly rate calculator", "What to charge to earn what you want"),
        ("profit-margin-calculator", "Profit margin calculator", "Margin, markup and profit"),
        ("markup-calculator", "Markup calculator", "From your cost to your price"),
        ("break-even-calculator", "Break-even calculator", "Sales you need to cover your costs"),
        ("payment-fee-calculator", "Card fee calculator", "What’s left after Stripe or PayPal"),
        ("late-fee-calculator", "Late fee calculator", "Interest on an overdue invoice"),
        ("sales-tax-calculator", "GST/HST calculator", "Add tax, or take it out"),
        ("discount-calculator", "Discount calculator", "Sale price and what it costs you"),
        ("salary-to-hourly", "Salary to hourly", "Compare a job with your own rate")]),
    ("Invoices by trade", "sky", [
        ("self-employed-invoice", "Self-employed invoice", "For hours worked, no company needed"),
        ("contractor-invoice", "Contractor invoice", "Labour, materials and deposits"),
        ("cleaning-invoice", "Cleaning invoice", "Regular visits and deep cleans"),
        ("photography-invoice", "Photography invoice", "Sessions, editing and usage"),
        ("consulting-invoice", "Consulting invoice", "Hours, days and retainers"),
        ("landscaping-invoice", "Landscaping invoice", "Mowing, planting and snow")]),
    ("Guides", "coral", [
        ("how-to-write-an-invoice", "How to write an invoice", "What goes on it, step by step"),
        ("get-paid-on-time", "Get paid on time", "Reminder messages you can copy"),
        ("gst-hst-on-invoices", "GST/HST on invoices", "Canadian rates and rules"),
        ("payment-terms", "Payment terms explained", "Net 30, due on receipt, deposits"),
        ("invoice-numbers", "Invoice numbers", "Formats and examples you can copy"),
        ("invoice-vs-receipt", "Invoice, receipt, quote or bill?", "Which one to send, and when")]),
]
href = lambda n: "./" if n == "index" else n + ".html"
listed = []
TONE = {n: g[1] for g in GROUPS for n, _, _ in g[2]}

BANDS = {"green": "#0b7a55", "teal": "#0a6f80", "violet": "#4f45c6", "sky": "#0b66a8", "coral": "#b83a28"}

def tools(now=""):
    def group(g, tone, items):
        return f'<div class="group {tone}"><h3>{g}</h3><ul class="tools">' + "".join(f'<li><a href="{href(n)}"><b>{t}</b><span>{d}</span></a></li>' for n, t, d in items if n != now) + "</ul></div>"
    return '<section class="wrap" id="all"><h2>All the tools</h2><div class="groups">' + "".join(group(*g) for g in GROUPS) + "</div></section>"

def faq(items): return '<section class="wrap faq"><h2>Common questions</h2>' + "".join(f"<h3>{q}</h3><p>{a}</p>" for q, a in items) + "</section>"
def files(k, word):
    return f'<ul class="files">' + "".join(f'<li><a href="files/{k}-template.{x}" download><b>{n}</b><span>{d}</span></a></li>' for x, n, d in [("docx", "Word", f"Edit it in Word or Google Docs"), ("xlsx", "Excel", "Adds up the total for you, also in Google Sheets"), ("pdf", "Printable PDF", f"Print this {word} and fill it in by hand")]) + "</ul>"
def block(title, body): return f'<section class="wrap words"><h2>{title}</h2>{body}</section>'
def grid(head, rows, cls=""): return f'<div class="scroll"><table class="{cls}"><thead><tr>' + "".join(f'<th scope="col">{h}</th>' for h in head) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(f'<th scope="row">{c}</th>' if i == 0 else f"<td>{c}</td>" for i, c in enumerate(r)) + "</tr>" for r in rows) + "</tbody></table></div>"

def page(name, title, about, h1, lead, body, scripts=(), kind="tool", data=None, below=""):
    url = f"{SITE}/{'' if name == 'index' else name}"; root = "/" if name == "404" else ""
    assert name == "404" or (len(title) <= 62 and 60 <= len(about) <= 165), (name, len(title), len(about))
    nav = "".join(f'<a href="{href(n)}"{" aria-current=page" if n == name else ""}>{t}</a>' for n, t in [("index", "Invoice"), ("quote-maker", "Quote"), ("receipt-maker", "Receipt"), ("my-documents", "Saved")]) + ('<a href="#all">All tools</a>' if 'id="all"' in below + body else '<a href="./#all">All tools</a>')
    me = {"@type": "Person", "name": "Sudeep Bhattarai", "url": "https://sudeepbhattarai.pages.dev/"}
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": title, "url": url, "description": about, "applicationCategory": "BusinessApplication", "operatingSystem": "Any", "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "CAD"}} if kind == "tool" else {"@context": "https://schema.org", "@type": "Article", "headline": title, "description": about, "url": url, "author": me}
    ld = [ld, {"@context": "https://schema.org", "@type": "WebSite", "name": NAME, "url": url}] if name == "index" else [ld, {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": NAME, "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": title, "item": url}]}]
    hidden = name in ("404", "my-documents")
    search = '<meta name="robots" content="noindex">' if hidden else f'''<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(about)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/share.png">
<meta name="twitter:card" content="summary_large_image">''' + (f'\n<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if kind != "plain" else "") + ("\n" + VERIFY if name == "index" and VERIFY else "")
    attrs = "".join(f' data-{k}="{escape(v)}"' for k, v in (data or {}).items())
    top = f'<div class="top wrap"><h1>{h1}</h1>{f"<p class=lead>{lead}</p>" if lead else ""}</div>'
    html = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; manifest-src 'self'; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'">
{ADS}
<title>{escape(title + (" | " + NAME if len(title + NAME) <= 62 else ""))}</title>
<meta name="description" content="{escape(about)}">
<link rel="icon" href="{root}icon.svg" type="image/svg+xml">
<link rel="icon" href="{root}icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="{root}icon-180.png">
<link rel="manifest" href="{root}site.webmanifest">
<meta name="theme-color" content="{BANDS[TONE.get(name, "green")]}">
<link rel="preload" href="{root}font.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}style.css">
{search}
</head>
<body class="{kind}" data-tone="{TONE.get(name, "green")}"{attrs}>
<a class="skip" href="#main">Skip to content</a>
<header><div class="bar"><a class="brand" href="{root or "./"}">{LOGO}{NAME}</a>{"" if name == "404" else f'<nav aria-label="Main tools">{nav}</nav>'}</div></header>
<main id="main">
''' + (f'<div class="desk">{top}<div class="wrap">{body}</div></div>\n{below}' if kind == "tool" else f'<div class="desk slim">{top}</div><article class="wrap prose">{body}</article>{below}') + f'''
</main>
<footer><div class="bar"><p>{NAME}. Free, with no sign-up.</p><button class="btn" type="button" id="install" hidden>Install the app</button>{"" if name == "404" else '<p><a href="about.html">About</a><a href="privacy.html">Privacy</a></p>'}</div></footer>
<div id="live" role="status"></div>
{"".join(f'<script src="{s}.js"></script>' for s in ("core",) + tuple(scripts)) if name != "404" else ""}
</body>
</html>
'''
    (HERE / f"{name}.html").write_text(html)
    if not hidden: listed.append(url)

NOJS = "<noscript><p class=note>This tool needs JavaScript, which is turned off in your browser.</p></noscript>"

# ---------- Invoice, quote and receipt ----------
def field(i, label, extra="", tag="input", small="", cls=""):
    body = f'<textarea id="f-{i}" rows="3"{extra}></textarea>' if tag == "textarea" else f'<input id="f-{i}" autocomplete="off"{extra}>'
    return f'<label class="field {cls}"><span>{label}</span>{body}{f"<small>{small}</small>" if small else ""}</label>'
def choose(i, label, options, cls=""): return f'<label class="field {cls}"><span>{label}</span><select id="f-{i}">' + "".join(f'<option value="{a}">{b}</option>' for a, b in options) + "</select></label>"
PROVINCES = [("none", "No tax"), ("AB", "Alberta: GST 5%"), ("BC", "British Columbia: GST 5% + PST 7%"), ("MB", "Manitoba: GST 5% + RST 7%"), ("NB", "New Brunswick: HST 15%"), ("NL", "Newfoundland and Labrador: HST 15%"), ("NT", "Northwest Territories: GST 5%"), ("NS", "Nova Scotia: HST 14%"), ("NU", "Nunavut: GST 5%"), ("ON", "Ontario: HST 13%"), ("PE", "Prince Edward Island: HST 15%"), ("QC", "Quebec: GST 5% + QST 9.975%"), ("SK", "Saskatchewan: GST 5% + PST 6%"), ("YT", "Yukon: GST 5%"), ("own", "Another country or my own rate")]
CURRENCIES = [("CAD", "CAD, Canadian dollar"), ("USD", "USD, US dollar"), ("EUR", "EUR, euro"), ("GBP", "GBP, British pound"), ("AUD", "AUD, Australian dollar"), ("NZD", "NZD, New Zealand dollar"), ("INR", "INR, Indian rupee"), ("NPR", "NPR, Nepali rupee"), ("SGD", "SGD, Singapore dollar"), ("HKD", "HKD, Hong Kong dollar"), ("JPY", "JPY, Japanese yen"), ("CHF", "CHF, Swiss franc"), ("MXN", "MXN, Mexican peso"), ("PHP", "PHP, Philippine peso"), ("ZAR", "ZAR, South African rand"), ("AED", "AED, UAE dirham"), ("NGN", "NGN, Nigerian naira")]

def maker(kind, trade=False, rent=False):
    inv, quote, rec, order, drop, credit = (kind == k for k in ("invoice", "quote", "receipt", "order", "delivery", "credit"))
    who = "Tenant" if rent else "Who paid" if rec else "Your supplier" if order else "Your client"
    you = "Landlord" if rent else "Your business"
    terms = [("0", "On receipt"), ("7", "7 days"), ("14", "14 days"), ("15", "15 days"), ("30", "30 days"), ("45", "45 days"), ("60", "60 days"), ("own", "Pick a date")] if inv else [("7", "7 days"), ("14", "14 days"), ("30", "30 days"), ("60", "60 days"), ("90", "90 days"), ("own", "Pick a date")]
    dates = field("no", {"invoice": "Invoice number", "quote": "Quote number", "receipt": "Receipt number", "order": "Order number", "delivery": "Delivery number", "credit": "Credit note number"}[kind]) + field("date", "Date paid" if rec else "Date", ' type="date"') + (choose("method", "Paid by", [(m, m) for m in ["Cash", "E-transfer", "Credit card", "Debit card", "Bank transfer", "Cheque", "PayPal", "Other"]]) if rec else field("po", "For invoice or order number") if drop or credit else choose("terms", "Due in" if inv else "Needed in" if order else "Good for", terms) + field("due", "Due date" if inv else "Needed by" if order else "Valid until", ' type="date"'))
    more = '<div class="two">' + '<div class="field"><label for="f-disc">Discount</label><div class="join"><input id="f-disc" inputmode="decimal" autocomplete="off" placeholder="0"><select id="f-discKind" aria-label="Discount in percent or money"><option value="%">%</option><option value="$">Money</option></select></div></div>' + field("ship", "Shipping", ' inputmode="decimal" placeholder="0.00"') + (field("paid", "Already paid", ' inputmode="decimal" placeholder="0.00"', small="A deposit, for example") + field("po", "Reference or PO number", small="If your client gave you one") if inv else "") + '</div><label class="check"><input type="checkbox" id="f-shipTax"> Charge tax on shipping</label>'
    taxes = "" if drop else f'<fieldset class="card"><legend>Tax and extras</legend>{choose("preset", "Tax", PROVINCES)}<ul id="taxes"></ul><button type="button" class="quiet" id="add-tax">Add a tax</button>{more}</fieldset>'
    accept = f'<label class="check"><input type="checkbox" id="f-accept"> {"Add a line for them to sign when it arrives" if drop else "Add a line for them to sign and accept"}</label>' if quote or order or drop else ""
    form = f'''<form id="tool" class="form" action="#" autocomplete="off">
<fieldset class="card"><legend>{you}</legend><div class="two">{field("fromName", "Name", ' maxlength="120"')}{field("taxNo", "GST/HST or tax number", ' maxlength="60"', small="Only if you’re registered")}</div>{field("fromInfo", "Address, phone and email", ' maxlength="600"', "textarea")}
<div class="logo-row"><label class="btn file"><input type="file" id="logo" accept="image/*">Add your logo</label><button type="button" class="quiet" id="logo-off" hidden>Remove logo</button></div></fieldset>
<fieldset class="card"><legend>{who}</legend>{field("toName", "Name", ' maxlength="120" list="past-clients"')}{field("toInfo", "Rental address" if rent else "Address and email", ' maxlength="600"', "textarea")}<datalist id="past-clients"></datalist></fieldset>
<fieldset class="card"><legend>Details</legend><div class="two">{dates}</div><p class="note warn" id="twin" hidden></p></fieldset>
<fieldset class="card"><legend>{"What’s in the delivery" if drop else "What you’re ordering" if order else "What you’re crediting" if credit else "What the payment was for" if rec else "What you’re charging for"}</legend><div class="labels" aria-hidden="true"><span>Description</span><span>Qty</span>{"" if drop else "<span>Price</span>"}</div><ul id="rows"></ul><datalist id="past-items"></datalist><div class="btns"><button type="button" class="btn" id="add">Add a line</button>{'<button type="button" class="quiet" id="use-lines">Use the example lines</button>' if trade else ""}</div></fieldset>
{taxes}
<fieldset class="card"><legend>Notes</legend>{field("pay", "How to pay you", ' maxlength="1500" placeholder="E-transfer to… or bank details"', "textarea") if inv else ""}{field("note", "Anything else", ' maxlength="3000"', "textarea")}</fieldset>
<fieldset class="card"><legend>Signature</legend><div class="btns"><button type="button" class="btn" id="sign-open">Add my signature</button><button type="button" class="quiet" id="sign-off">Remove</button></div><label class="check" id="sign-row" hidden><input type="checkbox" id="f-sign"> Show my signature on this one</label>{accept}</fieldset>
<fieldset class="card"><legend>Look</legend><div class="pick" role="group" aria-label="Style"><label><input type="radio" name="look" value="band"><span><i class="mini band"></i>Bold</span></label><label><input type="radio" name="look" value="line"><span><i class="mini line"></i>Classic</span></label><label><input type="radio" name="look" value="edge"><span><i class="mini edge"></i>Modern</span></label><label><input type="radio" name="look" value="soft"><span><i class="mini soft"></i>Soft</span></label><label><input type="radio" name="look" value="middle"><span><i class="mini middle"></i>Elegant</span></label></div>
<div class="swatches" role="group" aria-label="Colour">{"".join(f'<label class="sw-{c}"><input type="radio" name="color" value="{c}" aria-label="{c.title()}"><span></span></label>' for c in ["green", "teal", "blue", "navy", "purple", "pink", "coral", "orange", "black"])}<label class="own" title="My own colour"><input type="color" id="own-color" aria-label="My own colour"><span>+</span></label></div><div class="two">{choose("cur", "Currency", CURRENCIES)}{choose("size", "Paper", [("Letter", "Letter (Canada, US)"), ("A4", "A4 (most countries)")])}</div></fieldset>
</form>'''
    extra = '<button type="button" class="btn" id="to-receipt">Make a receipt</button><button type="button" class="btn" id="to-delivery">Make a delivery note</button><button type="button" class="btn" id="to-credit">Make a credit note</button>' if inv else '<button type="button" class="btn go" id="to-invoice">Turn into an invoice</button>' if quote else ""
    side = f'''<div class="side"><div class="sum"><div><small id="due-label">{"Total paid" if rec else "Quote total" if quote else "Order total" if order else "In this delivery" if drop else "Total credit" if credit else "Amount due"}</small><strong data-total>{"0 items" if drop else "$0.00"}</strong></div><button type="button" class="btn main" data-pdf>Download PDF</button></div>
<div id="paper"></div><p id="hint">This is an example. It changes to yours as you type.</p>
<div class="btns"><button type="button" class="btn" id="send">Send</button><button type="button" class="btn" id="print">Print</button><button type="button" class="btn" id="words">Copy email message</button>{'<button type="button" class="btn" id="pay-toggle">Mark as paid</button>' if inv else ""}</div>
<div class="btns" id="more" hidden>{extra}<button type="button" class="btn" id="again">Copy for next month</button><button type="button" class="btn" id="new">Start a new one</button></div>
<p class="fine">Saved on this device by itself, in <a href="my-documents.html">My documents</a>. Nothing is sent to us.</p></div>'''
    return NOJS + f'<div class="maker">{form}{side}</div><!--dock--><div id="dock"><button type="button" id="peek"><small>{"Paid" if rec else "Items" if drop else "Total"}</small><strong data-total>$0.00</strong><span>Preview</span></button><button type="button" class="btn main" data-pdf>Download PDF</button></div>'

def sample(items, to, info="", **more): return {**{"fromName": "Maple Lane Studio", "fromInfo": "12 Example Street\nToronto, ON\nhello@example.com", "toName": to, "toInfo": info, "items": [{"d": d, "q": q, "p": p} for d, q, p in items]}, **more}
def doc(name, title, about, h1, lead, kind, ex, below, trade=False, rent=False, heading=""):
    body, dock = maker(kind, trade, rent).split("<!--dock-->")
    page(name, title, about, h1, lead, body, ["paper", "docs"], data={"kind": kind, "example": json.dumps(ex, ensure_ascii=False), **({"title": heading} if heading else {})}, below=dock + below)

STORY = '''<section class="wrap story"><h2>From quote to paid</h2><p>One job, three documents. You only type it once.</p><ol>
<li><div class="leaf quote" aria-hidden="true"><b>Quote</b><i></i><i></i><i></i><u></u></div><h3>Send a quote</h3><p>Your client sees the price before you start. <a href="quote-maker.html">Make a quote</a></p></li>
<li><div class="leaf bill" aria-hidden="true"><b>Invoice</b><i></i><i></i><i></i><u></u></div><h3>Turn it into an invoice</h3><p>One tap when they say yes. The lines, prices and tax come along.</p></li>
<li><div class="leaf paid" aria-hidden="true"><b>Receipt</b><i></i><i></i><i></i><u></u><em>PAID</em></div><h3>Stamp it paid</h3><p>Mark it paid when the money arrives, and send a receipt.</p></li></ol></section>'''

doc("index", "Free invoice maker and generator: PDF, no sign-up", "Free invoice generator for freelancers and small businesses in Canada and beyond. Add your logo and GST/HST, and download a PDF. No sign-up, no watermark.",
    "Free invoice maker", "Fill it in, watch it appear, download the PDF. No sign-up and no watermark.", "invoice",
    sample([("Website design, home page", "1", "850"), ("Extra pages", "4", "120"), ("Photo editing (hours)", "3", "55")], "Client name", "45 Sample Avenue\nOttawa, ON", pay="E-transfer to hello@example.com", note="Thank you for your business."),
    STORY + tools("index") + block("How to make an invoice", '<ol><li>Type your business name and your client’s name.</li><li>Add a line for each thing you did, with a quantity and a price.</li><li>Pick your province for GST/HST, or “No tax” if you aren’t registered.</li><li>Choose when it’s due and say how to pay you.</li><li>Download the PDF, or press “Send” to email it.</li></ol><p>Would you rather use your own software? Get the <a href="invoice-template.html">free invoice template for Word, Excel and Google Docs</a>. New to this? Read <a href="how-to-write-an-invoice.html">how to write an invoice</a>.</p>') + faq([
        ("Is it really free?", "Yes. You can make as many invoices as you like, with your own logo, and nothing is added to your PDF."),
        ("Where are my invoices kept?", "In this browser, on this device. We never see them. If you clear your browser’s data they go too, so save a backup from <a href=\"my-documents.html\">My documents</a> now and then. You can also use it to move to another device."),
        ("Can I send the same invoice every month?", "Yes. Open the last one and press “Copy for next month”. You get a new number and new dates, and everything else stays."),
        ("How do I take a deposit?", "Put the amount in “Already paid”. The invoice then shows the total, what was paid and what is still due."),
        ("Do I have to charge GST or HST?", "In Canada, most small businesses have to register once their taxable sales pass $30,000 over four calendar quarters in a row. Until you’re registered, choose “No tax”. <a href=\"gst-hst-on-invoices.html\">See the rates and rules</a>."),
        ("Does it work on my phone?", "Yes, on phones, iPads and computers. Once you’ve opened it, it also works without internet. On iPhone, tap Share and then “Add to Home Screen” to keep it like an app."),
    ]))
doc("quote-maker", "Free quote maker and estimate template (PDF, Word, Excel)", "Make a clear quote or estimate, download it as a PDF, and turn it into an invoice in one tap when your client says yes. Free, with no sign-up.",
    "Quote and estimate maker", "Give a clear price now. Turn it into an invoice later with one tap.", "quote",
    sample([("Paint living room, two coats", "1", "640"), ("Paint and supplies", "1", "145"), ("Repair small wall cracks (hours)", "2", "50")], "Client name", "45 Sample Avenue\nOttawa, ON", note="Moving large furniture is not included. Work can start two weeks after you accept."),
    block("Free quote template for Word, Excel and PDF", "<p>Would you rather fill in a file? These are free to use and change.</p>" + files("quote", "quote")) + block("What to put on a quote", "<ul><li>What you’ll do, line by line, so the client can see what they’re paying for.</li><li>What is not included. This avoids most arguments later.</li><li>How long the price is good for. Material costs change, and 30 days is common.</li><li>When you can start, and whether you need a deposit first.</li></ul>") + faq([
        ("What’s the difference between a quote and an estimate?", "People use a quote for a fixed price and an estimate for a best guess that may change. Say which one yours is in the notes."),
        ("What happens when my client says yes?", "Press “Turn into an invoice”. Everything is copied to a new invoice, with the quote number on it."),
        ("Should I ask for a deposit?", "Many trades do for larger jobs, to cover materials. Write the amount and when it’s due in the notes, then enter it as “Already paid” on the invoice."),
    ]) + tools("quote-maker"))
doc("receipt-maker", "Free receipt maker and receipt template (PDF, Word, Excel)", "Give your customers a clear receipt for a payment you received. Add your logo, tax and how they paid, then download it as a PDF. No sign-up.",
    "Receipt maker", "Your customer paid you. Give them a tidy receipt as proof.", "receipt",
    sample([("Haircut and styling", "1", "60"), ("Shampoo, 300 ml", "1", "18")], "Customer name", method="Debit card", note="Thank you, and see you next time."),
    block("Free receipt template for Word, Excel and PDF", "<p>Print the PDF and keep a few beside the till, or change the Word file to suit you.</p>" + files("receipt", "receipt")) + block("What a receipt needs", "<ul><li>Your business name and how to reach you.</li><li>The date the money arrived, and how it was paid.</li><li>What was bought, the tax, and the total.</li><li>Your GST/HST number, if you charge that tax in Canada.</li></ul><p>Only make receipts for payments that you really received. A made-up receipt used for an expense claim, a refund or a tax return is fraud.</p>") + faq([
        ("Is a receipt the same as an invoice?", 'No. An invoice asks for money. A receipt shows that it was paid. If you haven’t been paid yet, <a href="./">make an invoice</a>.'),
        ("How long should I keep my copies?", "In Canada, keep business records for at least six years from the end of the last tax year they relate to. Other countries have their own rules."),
        ("Can I make a receipt from an invoice?", "Yes. Open the invoice and press “Make a receipt”. It copies everything and marks the invoice as paid."),
    ]) + tools("receipt-maker"))
doc("rent-receipt", "Free rent receipt template for Ontario and Canada (PDF)", "Make a rent receipt online with the tenant, address, month and amount, and download the PDF. For landlords in Ontario and the rest of Canada. Free.",
    "Rent receipt maker", "Name, address, month and amount. That’s all it takes.", "receipt",
    sample([("Rent for January", "1", "1650"), ("Parking space", "1", "75")], "Tenant name", "Unit 4, 45 Sample Avenue\nOttawa, ON", fromName="Landlord name", method="E-transfer"),
    block("What to write on a rent receipt", "<ul><li>The landlord’s name, and the name of the tenant who paid.</li><li>The full address of the rental, with the unit number.</li><li>The period it covers, such as “Rent for January 2027”.</li><li>The amount, the date it was paid and how.</li><li>The landlord’s signature. Press “Add my signature” to draw it.</li></ul>") + block("Rent receipts in Ontario", '<p>In Ontario, if a tenant asks for a receipt for rent, a rent deposit or another charge, the landlord has to give one and can’t charge for it. A former tenant can also ask, up to 12 months after the tenancy ended. This comes from the <a href="https://tribunalsontario.ca/documents/ltb/Brochures/A%20Guide%20to%20the%20Residential%20Tenancies%20Act.html">Landlord and Tenant Board’s guide</a>.</p><p>Tenants often need receipts at tax time to show how much rent they paid. One receipt for the whole year is easier for everyone than twelve.</p>') + faq([
        ("Does a landlord have to give a receipt?", "In Ontario, yes, if the tenant asks. Other provinces have their own rules, so check with your province’s rental office."),
        ("Can one receipt cover the whole year?", "Yes, if all the rent was paid. Write the period in the description, put 12 in the quantity and the monthly rent as the price."),
        ("How do I make next month’s?", "Press “Copy for next month”, then change the month in the description."),
    ]) + tools("rent-receipt"), rent=True, heading="RENT RECEIPT")

doc("purchase-order", "Free purchase order template: PDF, Word and Excel", "Make a purchase order with your own number, prices, tax and delivery date, then send it to your supplier as a PDF. Free, with no sign-up.",
    "Purchase order maker", "Put your order in writing, so you get what you asked for.", "order",
    sample([("Cotton T-shirts, black, medium", "50", "6.40"), ("Printing, one colour", "50", "2.10"), ("Delivery to shop", "1", "35")], "Supplier name", "200 Sample Road\nMississauga, ON", note="Please write the order number on your invoice and on the box."),
    block("Free purchase order template for Word, Excel and PDF", "<p>Fill in the form above, or download a file and use your own software.</p>" + files("purchase-order", "order")) + block("Why use a purchase order?", "<p>It says exactly what you’re buying, how many, at what price and by when. If the wrong thing arrives or the bill is higher than you agreed, you have it in writing.</p><ul><li>Give each order its own number, and ask the supplier to put it on their invoice.</li><li>Include sizes, colours and part numbers.</li><li>Say where and when it should be delivered.</li></ul>") + faq([
        ("Is a purchase order the same as an invoice?", "No. The buyer sends a purchase order to ask for goods. The seller sends an invoice to ask for money."),
        ("Does a small business need them?", "Not always. They’re worth it for larger orders, new suppliers, or when more than one person buys things."),
        ("Do I add tax?", "If your supplier charges it, yes, so that the total matches the invoice you’ll get."),
    ]) + tools("purchase-order"))
doc("delivery-note", "Free delivery note and packing slip maker (PDF)", "Make a delivery note or packing slip that lists what’s in the box, without prices, with a line to sign. Download the PDF free, with no sign-up.",
    "Delivery note maker", "List what’s in the box. No prices, with a line to sign.", "delivery",
    sample([("Handmade candle, vanilla", "6", ""), ("Gift box, large", "2", ""), ("Thank-you card", "1", "")], "Customer name", "45 Sample Avenue\nOttawa, ON", note="Please check everything today and tell us about anything missing or broken.", po="INV-001", poLabel="Reference"),
    block("When it helps", "<ul><li><b>The box and the bill go to different people.</b> A gift, for example, or a company with its own accounts team.</li><li><b>You deliver in parts.</b> Each note shows what came this time.</li><li><b>You want proof.</b> A signature shows that everything arrived.</li></ul>") + faq([
        ("Is a packing slip the same thing?", "Nearly. A packing slip goes inside the box, and a delivery note is often signed when it arrives. This page works for both."),
        ("Can I make one from an invoice?", "Yes. Open the invoice and press “Make a delivery note”. It copies the lines and leaves out the prices."),
    ]) + tools("delivery-note"))
doc("credit-note", "Free credit note maker: correct or refund an invoice", "Make a credit note to refund a client, fix a mistake or cancel an invoice, with the tax worked out. Download it as a PDF. Free, no sign-up.",
    "Credit note maker", "Fix a mistake or give money back, and keep your records right.", "credit",
    sample([("Returned: table lamp, blue", "1", "68"), ("Billed twice: delivery", "1", "15")], "Client name", "45 Sample Avenue\nOttawa, ON", note="This amount will be taken off your next invoice.", po="INV-014", poLabel="Invoice"),
    block("When to use one", "<ul><li>The client returned something, or you agreed on a lower price later.</li><li>You charged too much, or for the wrong thing.</li><li>You need to cancel an invoice that was already sent.</li></ul><p>Don’t delete or change an invoice your client already has. Send a credit note with the invoice number on it, so both sets of records still match.</p>") + faq([
        ("Do I credit the tax too?", "If you charged tax on those items and are giving it back, yes. Pick the same tax as on the invoice. In Canada, the CRA has rules for credit notes that include GST/HST, so ask them if you’re not sure."),
        ("Does it have to be paid back in cash?", "No. You can refund it or take it off the next invoice. Say which in the notes."),
        ("Can I make one from the invoice?", "Yes. Open it and press “Make a credit note”, then keep only the lines you’re crediting."),
    ]) + tools("credit-note"))

TRADES = [
    ("self-employed-invoice", "Self-employed", "Self-employed invoice template for hours worked (PDF)", "An invoice for self-employed people and freelancers with no company. Bill for hours worked, days or jobs, and download the PDF free. No sign-up.", "Bill for your hours in your own name. You don’t need a company.",
     [("Office cover, January 5 to 9 (hours)", "32", "28"), ("Extra Saturday shift (hours)", "6", "35"), ("Parking, receipt attached", "1", "18")], "Thank you for the work.",
     "<ul><li><b>Use your own name.</b> If you don’t have a business name, your legal name is fine at the top.</li><li><b>Keep your SIN off the invoice.</b> Invoices get forwarded and filed. If a client needs your SIN for a T4A tax slip, give it to them separately.</li><li><b>Show the dates and hours.</b> One line for each week is easy to check.</li><li><b>Don’t add GST/HST unless you’re registered.</b> Many people who are just starting aren’t.</li><li><b>Set some money aside.</b> Nobody takes tax off this payment for you.</li></ul>",
     [("Can I send an invoice without a business?", "Yes. If you work for yourself, you can invoice in your own name. Check with your province whether you need to register a business name."), ("How do I invoice for hours worked?", 'Add up your time in the <a href="timesheet-calculator.html">timesheet</a> and press “Put on an invoice”. Each day becomes a line with your rate.'), ("What if my client never pays?", 'Start with a friendly note. There are four <a href="get-paid-on-time.html">reminder emails you can copy</a>.')]),
    ("contractor-invoice", "Contractor", "Free contractor invoice template with PDF download", "A contractor invoice you can fill in online: labour, materials, deposits and tax worked out for you. Download the PDF free, with no sign-up.", "Labour, materials and the deposit, all added up for you.",
     [("Remove old deck and take away", "1", "480"), ("Build cedar deck, labour (hours)", "26", "65"), ("Cedar boards and hardware", "1", "1890"), ("City permit", "1", "150")], "Balance is due when the work is finished.",
     "<ul><li><b>Split labour and materials.</b> Clients ask about it, and it helps you see where your money goes.</li><li><b>Name the job and the address</b> in the client box, so an invoice for one site isn’t mixed up with another.</li><li><b>Show the deposit.</b> Put it in “Already paid”, and only the balance is asked for.</li><li><b>List changes on their own lines.</b> If the client added work halfway through, write “Added:” and the date they agreed.</li></ul>",
     [("Should I bill in stages?", "For jobs longer than a few weeks, many contractors do: a deposit, a payment halfway and the balance at the end. Make one invoice for each, and name the stage in the first line."), ("Do I charge tax on materials?", "In Canada, if you’re registered for GST/HST you normally charge it on the whole job, materials included. PST has its own rules in each province.")]),
    ("cleaning-invoice", "Cleaning", "Free cleaning invoice template with PDF download", "Invoice for house or office cleaning in a minute. Add visits, extras and supplies, then copy it for next month. Free PDF, with no sign-up.", "Bill by the visit or by the hour, then copy it next month.",
     [("House cleaning, 3 bedrooms (visits)", "4", "130"), ("Inside of oven", "1", "35"), ("Inside of windows", "1", "60")], "Next visit: every Thursday at 9 a.m.",
     "<ul><li><b>Write the visit dates</b> in the description. It answers the question “which weeks was this?” before it’s asked.</li><li><b>Put extras on their own lines,</b> such as the oven, fridge or windows, so the normal price stays clear.</li><li><b>Say who brings supplies.</b> If you do, either include it in your price or list it.</li></ul>",
     [("Is it better to charge by the hour or by the visit?", "A price for each visit is easier for the client, and you earn more as you get faster. An hourly price is safer for a first clean, when you don’t know the home yet."), ("How do I bill a regular client?", "Make the invoice once. Each month, press “Copy for next month” and change the number of visits.")]),
    ("photography-invoice", "Photography", "Free photography invoice template with PDF download", "An invoice for photographers: sessions, editing, prints and image use. Add your logo and deposit, and download a clean PDF. Free, no sign-up.", "Sessions, editing, prints and usage on one clean page.",
     [("Portrait session, 2 hours", "1", "350"), ("Edited photos", "20", "12"), ("Travel (km)", "40", "0.70"), ("Printed album, 20 pages", "1", "180")], "Photos are for personal use. Please ask about using them for business.",
     "<ul><li><b>Say how the photos may be used.</b> Personal use, a website and an advertising campaign are worth different amounts.</li><li><b>State how many edited photos are included,</b> and what an extra one costs.</li><li><b>Show the booking fee</b> as “Already paid”, so the client sees that it counted.</li></ul>",
     [("When should I send it?", "Many photographers take a booking fee to hold the date, and ask for the balance before they hand over the final photos."), ("Can I add my logo?", "Yes. Press “Add your logo” and pick a PNG or JPG. It stays on your device and is on your next invoice too.")]),
    ("consulting-invoice", "Consulting", "Free consulting and freelance invoice template (PDF)", "Invoice clients for hours, days, projects or a monthly retainer. Add a PO number and payment terms, then download the PDF. Free, no sign-up.", "Hours, days, projects or a retainer. PO number included.",
     [("Strategy workshop (days)", "2", "950"), ("Research and report (hours)", "14", "110"), ("Monthly support, January", "1", "600")], "Please write the invoice number on your payment.",
     "<ul><li><b>Ask about a PO number first.</b> Larger companies often can’t pay an invoice without one.</li><li><b>Describe the result,</b> not only the time: “Customer research and 12-page report” is easier to approve than “14 hours”.</li><li><b>Find out who pays.</b> Your contact and the accounts team are often different people. Send it to both.</li></ul>",
     [("How do I work out my rate?", 'Use the <a href="hourly-rate-calculator.html">hourly rate calculator</a>. It counts tax, costs, time off and hours you can’t bill.'), ("How do I bill for my hours?", 'Add them up in the <a href="timesheet-calculator.html">timesheet</a>, then press “Put on an invoice”.')]),
    ("landscaping-invoice", "Landscaping", "Free landscaping and lawn care invoice template (PDF)", "Bill for mowing, planting, clean-ups and snow clearing. Add plants and materials, then copy the invoice for next month. Free PDF, no sign-up.", "Mowing, planting, clean-ups and snow, ready for next month.",
     [("Lawn mowing and edging (visits)", "4", "55"), ("Garden bed clean-up (hours)", "3", "45"), ("Mulch, delivered (cubic yards)", "2", "68"), ("Shrubs, planted", "5", "38")], "Please water new shrubs every second day for two weeks.",
     "<ul><li><b>Bill the season simply.</b> A set monthly price is easier for both sides than counting visits, if the client agrees.</li><li><b>List plants and materials</b> with quantities, because clients compare them with garden centre prices.</li><li><b>For snow, write the dates</b> of each visit in the description.</li></ul>",
     [("Should I charge by visit or by month?", "By visit is fair when the weather decides the work. A monthly price gives you steady income and gives the client no surprises."), ("What about a deposit for plants?", "It’s common to ask for the cost of plants and materials first. Enter it as “Already paid” on the final invoice.")]),
]
for name, trade, title, about, lead, items, note, tips, qs in TRADES:
    doc(name, title, about, f"{trade} invoice", lead, "invoice", sample(items, "Client name", "45 Sample Avenue\nOttawa, ON", note=note), block(f"Tips for a {trade.lower()} invoice", tips) + faq(qs) + tools(name), trade=True)

page("my-documents", "My documents: invoices, quotes and receipts", "Every invoice, quote and receipt you made on this device, with who still owes you and what has been paid.", "My documents", "Everything you’ve made on this device.",
     NOJS + '''<div class="tiles"><div><small>Waiting to be paid</small><strong id="owed">$0.00</strong></div><div><small>Overdue</small><strong id="late">$0.00</strong></div><div><small>Paid this year</small><strong id="earned">$0.00</strong></div></div>
<div class="card shelf"><div class="filter"><div class="pills" role="group" aria-label="Show"><label><input type="radio" name="kind" value="all" checked><span>All</span></label><label><input type="radio" name="kind" value="invoice"><span>Invoices</span></label><label><input type="radio" name="kind" value="quote"><span>Quotes</span></label><label><input type="radio" name="kind" value="receipt"><span>Receipts</span></label><label><input type="radio" name="kind" value="other"><span>Other</span></label></div><input id="find" type="search" placeholder="Find a client or number" aria-label="Find a client or number"></div><ul id="list"></ul><p id="none" hidden></p><div class="btns"><a class="btn main" href="./">New invoice</a><a class="btn" href="quote-maker.html">New quote</a><a class="btn" href="receipt-maker.html">New receipt</a></div></div>
<div class="card shelf"><h2>Keep them safe</h2><p>Your documents are only in this browser. Save a backup file now and then. It holds your expenses, logo and signature too. You can also use it to move to another device.</p><div class="btns"><button type="button" class="btn" id="backup">Save a backup</button><label class="btn file"><input type="file" id="restore" accept=".json,application/json">Open a backup</label><button type="button" class="btn" id="csv">Export for a spreadsheet</button></div></div>''', ["paper", "books"], below=tools("my-documents"))

# ---------- Calculators ----------
def ask(i, label, small, value, unit="", mode="decimal"): return f'<label class="ask"><span id="{i}-label">{label}</span><span class="unit" data-unit="{unit}"><input id="{i}" inputmode="{mode}" autocomplete="off" value="{value}"></span>{f"<small>{small}</small>" if small else ""}</label>'
def modes(label, options): return f'<div class="pills" role="radiogroup" aria-label="{label}">' + "".join(f'<label><input type="radio" name="mode" value="{v}"{" checked" if i == 0 else ""}><span>{t}</span></label>' for i, (v, t) in enumerate(options)) + "</div>"
RESULT = '<div class="card result"><output id="big" aria-describedby="said">–</output><p id="said" aria-live="polite"></p>{0}<table class="lines"><tbody id="lines"></tbody></table><p id="note" class="note" hidden></p>{1}<div class="btns"><button type="button" class="btn" id="copy-result">Copy the result</button></div></div>'
BAR = '<div id="bar" aria-hidden="true" hidden></div><ul id="parts" hidden></ul>'
def calc(name, tool, title, about, h1, lead, asks, below, extra="", bar=BAR, after=""):
    page(name, title, about, h1, lead, NOJS + f'<div class="split"><form id="tool" class="card asks" action="#">{asks}</form>{RESULT.format(bar, extra)}</div>{after}', ["paper", "calc"], data={"tool": tool, "key": name}, below=below + tools(name))

pair = lambda m: (f"{m}%", f"{m / (100 - m) * 100:.1f}%", f"${100 / (1 - m / 100):.2f}")
MARGINS = grid(["Margin", "Same as a markup of", "Price if it costs you $100"], [pair(m) for m in (10, 20, 25, 30, 40, 50, 60)])
calc("profit-margin-calculator", "margin", "Profit margin calculator: margin, markup and price", "Work out your profit margin from cost and price, or find the price that gives you the margin you want. Shows markup and profit too. Free.",
     "Profit margin calculator", "See what you really keep from every sale.", modes("What do you know?", [("price", "I know my price"), ("margin", "I know my margin"), ("markup", "I know my markup")]) + ask("cost", "What it costs you", "Materials, stock, packaging", 24) + ask("value", "Selling price", "Before tax", 40) + ask("count", "How many you sell", "To see your total profit", 50),
     block("Margin and markup are not the same", f"<p>Both describe the same profit. Margin compares it with your <b>price</b>, and markup compares it with your <b>cost</b>. Buy for $60 and sell for $100, and your margin is 40% but your markup is 66.7%. Mixing them up is an easy way to charge too little.</p>{MARGINS}") + faq([
         ("How do I work out a profit margin?", "Take the cost away from the price, divide by the price and multiply by 100. For a price of $40 and a cost of $24: (40 − 24) ÷ 40 × 100 = 40%."),
         ("What’s a good profit margin?", "It depends on what you sell. Food shops live on thin margins and sell a lot, while services and software keep far more of each sale. Compare yourself with businesses like yours, and check that your margin covers rent, tools and your own pay."),
         ("Do I include sales tax?", "No. Tax you collect isn’t your money, so use the price before tax."),
     ]))
calc("markup-calculator", "margin", "Markup calculator: find your selling price from cost", "Type what something costs you and the markup you want, and get the price to charge, your profit and the margin it works out to. Free and instant.",
     "Markup calculator", "From what it costs you to what you should charge.", modes("What do you know?", [("markup", "I know my markup"), ("margin", "I know my margin"), ("price", "I know my price")]) + ask("cost", "What it costs you", "Materials, stock, packaging", 30) + ask("value", "Markup you want", "", 60, "%") + ask("count", "How many you sell", "To see your total profit", 20),
     block("How to work out a price", f"<p>Multiply the cost by one plus the markup. With a cost of $30 and a markup of 60%: 30 × 1.60 = $48.</p>{grid(['Markup', 'Price if it costs $30', 'Margin'], [(f'{m}%', f'${30 * (1 + m / 100):.2f}', f'{m / (100 + m) * 100:.1f}%') for m in (20, 40, 50, 60, 100, 150, 200)])}") + faq([
         ("What is keystone pricing?", "Doubling the cost, which is a 100% markup and a 50% margin. Shops have used it for a long time as a quick starting point."),
         ("What should I count as cost?", "Everything that goes up when you sell one more: the item, shipping to you, packaging and card fees. Rent and your phone are paid either way, so cover those with the profit."),
         ("Can I use the same markup for everything?", "You can start that way, but cheap items often carry a higher markup and expensive ones a lower one. Check what others charge too."),
     ]))
calc("break-even-calculator", "even", "Break-even calculator with chart: sales you need", "Find how many sales a month cover your costs, see it on a chart, and check your profit at any number of sales. Free, with no sign-up.",
     "Break-even calculator", "How many sales until you start making money?", ask("fixed", "Monthly costs", "Rent, insurance, phone, software", 1200) + ask("price", "Your price", "For one sale, before tax", 45) + ask("cost", "What each sale costs you", "Materials, shipping, card fee", 17) + ask("sales", "Sales you expect", "Each month", 60),
     faq([
         ("How is break-even worked out?", "Divide your monthly costs by what you keep from each sale. With $1,200 of costs, a price of $45 and a cost of $17 for each sale: 1,200 ÷ 28 = 42.9, so you need 43 sales."),
         ("Should I include my own pay?", "Yes, if you need to live on this. Add it to the monthly costs. Break-even then means your bills and you are both paid."),
         ("I sell services. What do I put?", "Use one job, or one hour, as a sale. If a job has no materials, what each sale costs you can be just the card fee, or 0."),
         ("How can I bring the number down?", "Raise the price, make each sale cheaper, or cut a monthly cost. Change one box at a time here to see which helps the most."),
     ]), bar="", extra="", after='<div class="card shelf"><h2>Where you start to earn</h2><div id="chart"></div><div class="scroll"><table id="steps"></table></div></div>')
calc("hourly-rate-calculator", "rate", "Freelance hourly rate calculator: what to charge", "Work out what to charge per hour as a freelancer, from the pay you want, tax, costs, time off and the hours you can really bill. Free.",
     "Hourly rate calculator", "Start with the pay you want. Get the rate that makes it happen.", ask("home", "Pay you want in a year", "After tax, in your pocket", 55000) + ask("tax", "Tax to set aside", "Your own guess, with pension payments", 25, "%") + ask("costs", "Business costs in a year", "Tools, software, insurance, phone", 6000) + ask("off", "Weeks off", "Holidays, sick days, slow weeks", 6) + ask("hours", "Hours you work a week", "", 40) + ask("billable", "Hours you can bill", "The rest is email, admin and finding work", 60, "%") + ask("spare", "Safety money", "For late payers and quiet months", 10, "%") + ask("job", "Price a job", "Hours it will take, if you like", 12, " h"),
     block("Why it’s higher than you expected", "<p>A salary of $55,000 looks like $26 an hour, but an employer also pays for holidays, equipment, slow weeks and part of the pension. When you work for yourself, your rate has to cover all of that, and only for the hours a client pays for.</p>") + faq([
         ("How many of my hours can I bill?", "Few people can bill all of them. Finding clients, quotes, invoices and learning take time. If you don’t know yet, try 60%, then use your own number after a month or two."),
         ("What do I put for tax?", 'It depends on your income and where you live. If you’re in Canada, the <a href="https://looniemath.pages.dev/">tax calculators at Loonie Math</a>, which I also made, can give you a closer number.'),
         ("Should I charge by the hour or by the job?", "Use the hourly rate to work out your price, then quote the job if you can. The client knows the cost up front, and you aren’t punished for being fast."),
         ("What if nobody pays that much?", "Look at which number pushes it up. More billable hours or lower costs often help more than you’d think. If it still doesn’t fit, look for clients who gain more from your work."),
     ]))
calc("payment-fee-calculator", "fee", "Card and PayPal fee calculator: what you receive", "See what’s left after card, Stripe or PayPal fees, or find what to charge so the full amount reaches you. Change the rate to match your own plan.",
     "Card fee calculator", "See what reaches you, or what to charge so it all does.", modes("What do you want to know?", [("keep", "What will I receive?"), ("get", "What should I charge?")]) + ask("amount", "Your customer pays", "Including any tax and tip", 250) + ask("percent", "Fee in percent", "From your payment company", 2.9, "%") + ask("fixed", "Fee for each payment", "Added every time", "0.30") + ask("extra", "Extra percent", "For cards from abroad, for example", 0, "%"),
     block("Common starting points", "<p>The boxes start at 2.9% plus 30 cents. That’s Stripe’s standard price for cards online in Canada and the United States, as listed in December 2026. PayPal in Canada lists 2.90% plus a fixed fee for most business payments. Both charge more for cards from other countries and for changing currency.</p><p>Rates change and some accounts have their own, so check yours: <a href=\"https://stripe.com/en-ca/pricing\">Stripe</a>, <a href=\"https://www.paypal.com/ca/business/fees\">PayPal</a>.</p>") + faq([
         ("Why can’t I just add 2.9% to my price?", "Because the fee is taken from the larger amount too. To receive $100, you charge (100 + 0.30) ÷ (1 − 0.029) = $103.30, not $103.20."),
         ("Can I pass the fee on to my customer?", "Sometimes. Card brands, provinces and states each have rules on extra charges for paying by card, and some places don’t allow it. Many businesses include it in their normal price instead."),
         ("How can I pay less?", "For larger invoices, ask for a bank transfer or an e-transfer. Many banks charge little or nothing for those."),
     ]))
page_dates = '<label class="ask"><span>Invoice was due</span><input type="date" id="due"></label><label class="ask"><span>Paid, or today</span><input type="date" id="paid"></label>'
calc("late-fee-calculator", "late", "Late fee calculator: interest on an overdue invoice", "Work out interest and late fees on an unpaid invoice, by month or by year, with the days counted for you. Includes the Canadian yearly rate rule.",
     "Late fee calculator", "Count the days and the interest on an overdue invoice.", modes("Interest is set", [("month", "By the month"), ("year", "By the year")]) + ask("amount", "Invoice amount", "Still unpaid", 1500) + page_dates + ask("rate", "Interest a month", "What you agreed with your client", 1.5, "%") + ask("flat", "Flat late fee", "If you agreed on one", 0),
     block("Before you add a fee", "<ul><li><b>Agree on it first.</b> Put your late fee in your contract or quote. Adding one that the client never accepted is hard to enforce.</li><li><b>In Canada, write the yearly rate as well.</b> Under <a href=\"https://laws-lois.justice.gc.ca/eng/acts/I-15/section-4.html\">section 4 of the Interest Act</a>, if a contract gives interest only by the day, week or month, you can’t collect more than 5% a year. “1.5% a month (18% a year)” shows both.</li><li><b>Keep it reasonable.</b> Many places have a legal limit on interest.</li></ul><p>This is general information, not legal advice.</p>") + faq([
         ("How is the interest worked out?", "It’s simple interest: the amount × the yearly rate × the days late ÷ 365. Interest isn’t charged on earlier interest."),
         ("Should I charge it every time?", 'It’s up to you. Many people offer to drop the fee if the invoice is paid this week. <a href="get-paid-on-time.html">Copy a polite reminder</a>.'),
     ]))
page("timesheet-calculator", "Timesheet calculator: add up hours and minutes", "Add your start, end and break times to total your hours and pay. Works past midnight, saves as you go, and puts your hours on an invoice.", "Timesheet calculator", "Add your start and end times. Then put the hours on an invoice.",
     NOJS + '<div class="split wide"><form id="tool" class="card" action="#"><ul id="days"></ul><div class="btns"><button type="button" class="btn" id="add-day">Add a day</button><button type="button" class="quiet" id="wipe">Clear all</button></div></form><div class="card result"><output id="big" aria-describedby="said">0 h 00</output><p id="said" aria-live="polite"></p><label class="ask"><span>Your hourly rate</span><input id="rate" inputmode="decimal" autocomplete="off"></label><div class="btns"><button type="button" class="btn main" id="bill">Put on an invoice</button><button type="button" class="btn" id="copy-result">Copy the hours</button></div><p class="fine">Saved on this device by itself.</p></div></div>', ["paper", "calc"], data={"tool": "hours", "key": "hours"}, below=faq([
         ("How do I turn minutes into hours?", "Divide by 60. So 7 hours 45 minutes is 7.75 hours, and 20 minutes is 0.33. Invoices use this decimal number, and this page works it out for you."),
         ("What if I work past midnight?", "Type the times as they were. If the end is earlier than the start, it counts as the next day."),
         ("Are breaks paid?", "That depends on your agreement and on local rules. If yours are paid, put 0 in the break box."),
     ]) + tools("timesheet-calculator"))

RATES = [("5", "Alberta: 5%"), ("5+7", "British Columbia: 5% + 7%"), ("5+7 ", "Manitoba: 5% + 7%"), ("15", "New Brunswick: 15%"), ("15 ", "Newfoundland and Labrador: 15%"), ("5 ", "Northwest Territories: 5%"), ("14", "Nova Scotia: 14%"), ("5  ", "Nunavut: 5%"), ("13", "Ontario: 13%"), ("15  ", "Prince Edward Island: 15%"), ("5+9.975", "Quebec: 5% + 9.975%"), ("5+6", "Saskatchewan: 5% + 6%"), ("5   ", "Yukon: 5%"), ("own", "Another rate")]
PLACE = '<label class="field"><span>Where your customer is</span><select id="place">' + "".join(f'<option value="{v}"{" selected" if v == "13" else ""}>{t}</option>' for v, t in RATES) + "</select></label>"
calc("sales-tax-calculator", "tax", "GST/HST calculator: add or remove sales tax", "Add GST, HST, PST or QST to a price, or take the tax out of a total to find the amount before tax. Every Canadian province, or your own rate.",
     "GST/HST calculator", "Add the tax to a price, or find the tax hidden inside a total.", modes("What do you want to do?", [("add", "Add tax"), ("out", "Take tax out")]) + ask("amount", "Amount", "", 100) + PLACE + ask("first", "GST or HST", "", 13, "%") + ask("second", "Provincial tax", "PST, RST or QST", 0, "%"),
     block("Taking tax out of a total", "<p>Divide the total by 1 plus the rate. A $113.00 total in Ontario is 113 ÷ 1.13 = $100.00 before tax. Don’t take 13% off the total: that gives $98.31, which is wrong.</p><p>See <a href=\"gst-hst-on-invoices.html\">what a Canadian invoice has to show</a>, or <a href=\"./\">put the tax on an invoice</a>.</p>") + faq([
         ("Which province do I pick?", "Usually where your customer receives the goods or service, not where you are."),
         ("Is everything taxed?", "No. Basic groceries, for example, have no GST/HST, and each province has its own list for PST."),
         ("Where are the rates from?", f'The <a href="https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-which-rate/calculator.html">Canada Revenue Agency</a>, checked in December 2026.'),
     ]))
calc("discount-calculator", "off", "Discount calculator: sale price and your real profit", "Find the sale price after a discount, add a second discount, and see how many more sales you need to earn the same profit. Free and instant.",
     "Discount calculator", "See the sale price, and what the discount really costs you.", modes("What do you know?", [("percent", "The discount"), ("money", "The sale price")]) + ask("price", "Normal price", "", 80) + ask("value", "Discount", "", 20, "%") + ask("also", "Another discount after that", "A coupon, for example", 0, "%") + ask("cost", "What it costs you", "To see your profit", 40),
     block("A small discount can take a lot of your profit", "<p>Say something sells for $80 and costs you $40. Take 20% off and the price falls by $16, but so does your profit: from $40 to $24. You’d have to sell 66.7% more just to earn the same.</p>") + faq([
         ("Do two discounts add up?", "No. The second one is taken from the lower price. 20% off and then 10% off is 28% off in total, not 30%."),
         ("What can I offer instead?", "Something that costs you less than it’s worth to the customer, such as free delivery, a small extra, or a lower price for buying three."),
     ]))
calc("salary-to-hourly", "salary", "Salary to hourly calculator, and hourly to yearly", "Turn a yearly or monthly salary into hourly, daily, weekly and two-week pay, or an hourly wage into a yearly salary. Set your own hours and weeks.",
     "Salary to hourly", "Turn a salary into an hourly wage, or the other way around.", modes("What do you know?", [("year", "Yearly pay"), ("month", "Monthly pay"), ("hour", "Hourly pay")]) + ask("amount", "Pay in a year", "Before tax", 60000) + ask("hours", "Hours a week", "", 40) + ask("weeks", "Paid weeks a year", "52 with paid holidays", 52),
     block("Comparing a job with working for yourself", "<p>Don’t compare the two hourly numbers directly. A job usually pays you for holidays and quiet days, and the employer pays part of your pension and gives you the tools. When you’re self-employed, all of that comes out of your rate. The <a href=\"hourly-rate-calculator.html\">hourly rate calculator</a> adds it in.</p>") + faq([
         ("How do I work it out by hand?", "Divide the yearly pay by the hours you’re paid for. For $60,000 and 40 hours a week: 60,000 ÷ (40 × 52) = $28.85 an hour."),
         ("Is this before or after tax?", "Before tax. What you take home depends on where you live and your deductions."),
     ]), bar="")
page("expense-tracker", "Free expense and profit tracker for small business", "Write down what you spend, log your driving, and see your profit for the year next to your paid invoices. Export it for tax time. No sign-up.", "Expenses and profit", "What came in, what went out and what’s left.",
     NOJS + '''<div class="tiles"><div><small>Money in</small><strong id="in">$0.00</strong></div><div><small>Expenses</small><strong id="out">$0.00</strong></div><div><small>Profit</small><strong id="profit">$0.00</strong></div></div>
<div class="split even"><form id="tool" class="card form" action="#"><h2>Add an expense</h2><label class="field"><span>What was it?</span><input id="what" autocomplete="off" maxlength="120"></label><div class="two"><label class="field"><span>Type</span><select id="cat"></select></label><label class="field"><span>Date</span><input id="date" type="date"></label></div><div class="two" id="spend"><label class="field"><span>Amount paid</span><input id="amount" inputmode="decimal" autocomplete="off" placeholder="0.00"><small>With tax</small></label><label class="field"><span>Sales tax in it</span><input id="tax" inputmode="decimal" autocomplete="off" placeholder="0.00"><small>From the receipt</small></label></div><div id="drive" hidden><div class="two"><label class="field"><span>Distance</span><input id="km" inputmode="decimal" autocomplete="off"></label><label class="field"><span>Rate for each km or mile</span><input id="km-rate" inputmode="decimal" autocomplete="off"></label></div><p class="fine" id="drive-sum"></p></div><div class="btns"><button class="btn main" type="submit">Add expense</button></div></form>
<div><div class="card"><label class="ask"><span>Year</span><select id="year"></select></label><p id="tax-line" class="note gap"></p></div><div class="card shelf" id="cats-card"><h2>Where it goes</h2><ul id="cats"></ul></div></div></div>
<div class="card shelf"><h2>All expenses</h2><ul id="costs"></ul><p id="no-costs"></p><div class="btns"><button type="button" class="btn" id="costs-csv">Export for a spreadsheet</button><a class="quiet" href="my-documents.html">Save a backup</a></div></div>''', ["paper", "money"], below=faq([
         ("Where does “Money in” come from?", 'From invoices you’ve marked as paid in <a href="my-documents.html">My documents</a>, and from receipts you made on their own. A receipt made from an invoice isn’t counted twice.'),
         ("Which driving rate should I use?", "Tax offices set their own rate or method, and it can change every year. In Canada, many self-employed people have to use their real car costs and not a set rate, so ask the CRA or your accountant which applies to you. The kilometre record is useful either way."),
         ("What can I count as a business expense?", "In general, what you spend to earn income. If something is partly personal, like a phone, count only the business part. Keep every receipt."),
         ("Is this enough for my taxes?", "It’s a clear list to give your accountant or use while filing. It isn’t full accounting software, and it doesn’t file anything."),
     ]) + tools("expense-tracker"))

# ---------- Guides ----------
def guide(name, title, about, h1, lead, body): page(name, title, about, h1, lead, body, kind="guide", below=tools(name))
guide("how-to-write-an-invoice", "How to write an invoice, step by step", "What to put on an invoice so it gets paid quickly: the details, the wording, payment terms, tax and the mistakes that slow payment down.", "How to write an invoice", "What goes on it, and what gets it paid.", '''
<p>An invoice answers four questions: who is asking, what for, how much, and how to pay. If your client has to write back about any of them, the payment waits. You can follow along in the <a href="./">invoice maker</a>.</p>
<h2>What to put on it</h2><ol><li><b>The word “Invoice”</b> and a number that you use only once.</li><li><b>Your name or business name,</b> address, email and phone.</li><li><b>Your client’s name</b> and the person or team who pays bills.</li><li><b>The date, and the date it’s due.</b> A real date, such as January 15, is clearer than “14 days”.</li><li><b>What you did,</b> one line for each thing, with a quantity and a price.</li><li><b>Tax,</b> if you’re registered to charge it, with your tax number.</li><li><b>The total,</b> less anything already paid.</li><li><b>How to pay,</b> with every detail they’ll need to do it right away.</li></ol>
<h2>Write lines people can approve</h2><p>The person who pays may never have met you. Compare these:</p>''' + grid(["Hard to approve", "Easy to approve"], [("Design work", "Logo design: three ideas and two rounds of changes"), ("Hours", "Kitchen plumbing repair, January 6 (3 hours)"), ("Misc.", "Paint and brushes, receipt attached")]) + '''
<h2>Numbers that make sense</h2><p>Start at INV-001 and go up by one. If you’d rather not show that a client is your first, start at 1001. Don’t reuse a number, even for a cancelled invoice, because it confuses your records and theirs.</p>
<h2>Send it the same day</h2><p>Send the invoice when the job is done, while the client still remembers how good it was. Attach it as a PDF, so nobody can change it by accident and it looks the same everywhere. Put the invoice number and the total in the email subject.</p>
<h2>Mistakes that slow payment down</h2><ul><li>No due date, or terms that nobody agreed to.</li><li>Sending it to your contact and not to the person who pays.</li><li>A missing PO number, when the company uses them.</li><li>A total that doesn’t match the quote, with no explanation.</li><li>Bank details that are hard to find.</li></ul>''')
MESSAGES = [("A few days before", "Subject: Invoice [number] is due on [date]\n\nHi [name],\n\nA quick note that invoice [number] for [amount] is due on [date]. I’ve attached it again so it’s easy to find.\n\nIf anything is missing, let me know and I’ll fix it today.\n\nThank you,\n[your name]"),
            ("One day late", "Subject: Invoice [number] was due yesterday\n\nHi [name],\n\nInvoice [number] for [amount] was due yesterday, and I haven’t seen the payment yet. It may already be on its way. If so, please ignore this.\n\nIf not, could you tell me when to expect it?\n\nThanks,\n[your name]"),
            ("Two weeks late", "Subject: Invoice [number], now two weeks overdue\n\nHi [name],\n\nInvoice [number] for [amount] was due on [date] and is now two weeks late. Is something holding it up?\n\nPlease send the payment by [new date], or call me on [phone] if there’s a problem. If you need to pay in two parts, I’m happy to talk about it.\n\n[your name]"),
            ("A month late", "Subject: Final reminder for invoice [number]\n\nHi [name],\n\nInvoice [number] for [amount] is now a month overdue, and my earlier messages have had no answer.\n\nPlease pay the full amount by [date]. If it hasn’t arrived by then, I’ll stop work on current jobs and look at other ways to collect it, including small claims court.\n\nI’d much rather settle this between us. You can reach me on [phone].\n\n[your name]")]
guide("get-paid-on-time", "How to get paid on time: reminder emails to copy", "Four polite payment reminder emails you can copy, from before the due date to a month late, with simple habits that get invoices paid sooner.", "Get paid on time", "Four reminders you can copy, and habits that mean you’ll need fewer of them.", '''
<h2>Before the job</h2><ul><li>Agree on the price, the due date and any late fee in writing. An email is enough to start with.</li><li>Ask for a deposit from new clients.</li><li>Ask who pays the bills, and whether they need a PO number.</li></ul>
<h2>Reminder messages</h2><p>Press copy, then fill in the parts in brackets. The invoice maker can also write a message with your numbers already in it: use “Copy email message”.</p>''' + "".join(f'<div class="msg"><div><h3>{h}</h3><button type="button" class="btn" data-copy="m{i}">Copy</button></div><p id="m{i}">{escape(m)}</p></div>' for i, (h, m) in enumerate(MESSAGES)) + '''
<h2>If they still don’t pay</h2><p>Phone before you write again. Many late invoices are lost, stuck with someone who’s away, or waiting on a question nobody asked you. If talking doesn’t work, send a letter with a final date. After that you can look at small claims court, which is made for people without a lawyer. In Ontario it handles claims up to $50,000. Other places have their own limits.</p>
<p>To add interest, use the <a href="late-fee-calculator.html">late fee calculator</a>, and check first that your client agreed to it.</p>''')
CRA = "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/"
guide("gst-hst-on-invoices", "GST/HST on invoices: Canadian rates and rules", "GST, HST and PST rates for every province, what the CRA wants to see on an invoice, and when a small business has to register. With sources.", "GST/HST on Canadian invoices", "Rates by province, and what has to be on the page.", f'''
<h2>Rates by province and territory</h2>''' + grid(["Where", "Federal or combined", "Provincial", "Together"], [("Alberta", "GST 5%", "None", "5%"), ("British Columbia", "GST 5%", "PST 7%", "12%"), ("Manitoba", "GST 5%", "RST 7%", "12%"), ("New Brunswick", "HST 15%", "Included", "15%"), ("Newfoundland and Labrador", "HST 15%", "Included", "15%"), ("Northwest Territories", "GST 5%", "None", "5%"), ("Nova Scotia", "HST 14%", "Included", "14%"), ("Nunavut", "GST 5%", "None", "5%"), ("Ontario", "HST 13%", "Included", "13%"), ("Prince Edward Island", "HST 15%", "Included", "15%"), ("Quebec", "GST 5%", "QST 9.975%", "14.975%"), ("Saskatchewan", "GST 5%", "PST 6%", "11%"), ("Yukon", "GST 5%", "None", "5%")]) + f'''<p class="fine">Checked in December 2026 with the <a href="{CRA}charge-collect-which-rate/calculator.html">CRA’s rate page</a>. The rate usually depends on where your customer receives the goods or service, not where you are.</p>
<h2>What the invoice has to show</h2><p>Your business customers can claim back the GST/HST they pay you, but only with the right details on paper. The CRA asks for more as the total goes up:</p>''' + grid(["Total", "What to include"], [("Under $100", "Your business name, the date and the total"), ("$100 to $499.99", "All of that, plus the GST/HST charged (or a note that it’s included), your GST/HST number, and which items are taxable if only some are"), ("$500 or more", "All of that, plus your customer’s name, a short description of what you sold, and the payment terms")], "wide") + f'''<p class="fine">Source: <a href="{CRA}calculate-prepare-report/input-tax-credit.html">CRA, input tax credits</a>.</p>
<h2>Do you have to register?</h2><p>Most businesses have to once their taxable sales, before expenses, go over <b>$30,000</b>:</p><ul><li><b>In one calendar quarter:</b> you charge GST/HST from the sale that took you over the limit.</li><li><b>Over four quarters in a row,</b> but not in a single one: you stop being a small supplier at the end of the month after that quarter, and charge tax from your next sale after that.</li></ul><p>Taxi and ride-share drivers have to register from the start. Anyone else can choose to register early, which lets you claim back the GST/HST on your own costs. <a href="{CRA}when-register-charge.html">Read the CRA’s rules on registering</a>.</p><p><b>If you aren’t registered, don’t charge GST/HST.</b> Choose “No tax” in the invoice maker.</p>
<h2>PST is separate</h2><p>British Columbia, Saskatchewan, Manitoba and Quebec run their own sales tax, with their own registration and their own list of what’s taxed. Many services have no PST, so check with your province before you add it. You can remove either tax in the <a href="./">invoice maker</a>.</p>
<p>This is general information. For your own case, ask the CRA or an accountant.</p>''')
guide("payment-terms", "Payment terms explained: net 30, due on receipt, 2/10", "What net 30, due on receipt, EOM and 2/10 net 30 mean on an invoice, how to pick terms for your clients, and wording you can use.", "Payment terms explained", "What the short forms mean, and which one to choose.", grid(["On the invoice", "What it means"], [("Due on receipt", "Pay as soon as you get it"), ("Net 7, 14, 30 or 60", "Pay within that many days of the invoice date"), ("EOM", "Pay by the end of the month"), ("2/10 net 30", "Take 2% off if you pay within 10 days. Otherwise pay it all within 30"), ("50% deposit", "Pay half before the work starts"), ("COD", "Pay when it’s delivered")], "wide") + '''
<h2>Which one should you choose?</h2><ul><li><b>People and households:</b> on receipt, or 7 days. They don’t have a payment process, so a long wait only means it’s forgotten.</li><li><b>Small businesses:</b> 14 days is fair to both sides.</li><li><b>Large companies:</b> they may insist on 30 days or more. Ask before you start, and plan for the gap.</li><li><b>New clients or large jobs:</b> a deposit first, then short terms.</li></ul>
<h2>Is an early payment discount worth it?</h2><p>With 2/10 net 30, you give up 2% to be paid 20 days sooner. On a $1,000 invoice that’s $20. Over a year it works out to about 37%, which is a lot more than most loans cost. It can still make sense if waiting would make you miss your own bills.</p>
<h2>Wording you can use</h2><div class="msg"><div><h3>For the notes on your invoice</h3><button type="button" class="btn" data-copy="t0">Copy</button></div><p id="t0">Payment is due within 14 days of the invoice date. Late payments are charged interest of 1.5% a month (18% a year). Please write the invoice number on your payment.</p></div><p>Use the late payment line only if your client agreed to it. In Canada, always include the yearly rate. The <a href="late-fee-calculator.html">late fee calculator</a> explains why.</p>
<p>To set terms on an invoice, pick “Due in” in the <a href="./">invoice maker</a>, and the date is worked out for you.</p>''')

page("invoice-template", "Free invoice template for Canada: Word, Excel, PDF", "Download a free invoice template for Word, Excel, Google Docs, Google Sheets or print. Has space for GST/HST and adds up the total. No sign-up.", "Free invoice templates", "Word, Excel, Google Docs or paper. Free to use and change.", '<h2>Download the invoice template</h2>' + files("invoice", "invoice") + '''<p>Each one has your details, your client’s, room for your lines, tax, any deposit and how to pay. The Excel file works out the amounts, the tax and the total.</p>
<h2>Or make it online, faster</h2><p>The <a href="./">invoice maker</a> does the numbering, dates and tax for you, remembers your clients, and gives you a clean PDF. It’s free too.</p><p><a class="btn main" href="./">Open the invoice maker</a></p>
<h2>How to use the template in Google Docs or Sheets</h2><ol><li>Download the Word or Excel file.</li><li>Open <a href="https://drive.google.com/">Google Drive</a>, press <b>New</b>, then <b>File upload</b>, and pick it.</li><li>Open it from the list. Google shows it in Docs or Sheets.</li><li>When it’s filled in, choose <b>File</b>, <b>Download</b>, <b>PDF</b>.</li></ol>
<h2>Using it in Canada</h2><ul><li>In the Excel file, type your rate in the yellow tax box: 13 for Ontario, 15 for New Brunswick, Newfoundland and Labrador or Prince Edward Island, 14 for Nova Scotia, or 5 where only GST applies.</li><li>In British Columbia, Saskatchewan, Manitoba and Quebec there’s a second, provincial tax. The <a href="./">invoice maker</a> shows both on their own lines.</li><li>If you aren’t registered for GST/HST, leave the rate at 0 and delete the line for the number.</li></ul><p>See <a href="gst-hst-on-invoices.html">what the CRA wants on an invoice</a>.</p>
<h2>Other templates</h2><ul><li><a href="receipt-maker.html">Receipt template</a></li><li><a href="quote-maker.html">Quote and estimate template</a></li><li><a href="purchase-order.html">Purchase order template</a></li><li><a href="rent-receipt.html">Rent receipt template</a></li></ul>
<h2>Before you send it</h2><p>Always send a PDF, not the Word or Excel file. It looks the same on every device, and nobody can change a number by accident.</p>''', kind="guide", below=tools("invoice-template"))
guide("invoice-numbers", "Invoice numbers: formats and examples you can copy", "How to number invoices: simple formats with examples, where to start, what to do after a mistake, and how it works with several clients.", "Invoice numbers", "What they’re for, and five formats you can copy.", '''
<p>An invoice number is a name for one bill. It lets you and your client find it, match the payment to it and prove that it was sent. The only firm rule for yourself is this: <b>use each number once</b>.</p><h2>Formats you can copy</h2>''' + grid(["Format", "Example", "Good for"], [("Simple count", "INV-001, INV-002", "Almost everyone starting out"), ("Year and count", "2027-001, 2027-002", "Seeing the year at a glance"), ("Year, month and count", "202701-01", "Many invoices each month"), ("Client and count", "ABC-001", "A few regular clients"), ("Project and count", "DECK-01, DECK-02", "Jobs billed in stages")], "wide") + '''
<h2>Where should I start?</h2><p>INV-001 is fine. If you’d rather not show that you’re new, start at 1001. Then go up by one each time.</p>
<h2>Do the numbers have to be in order?</h2><p>Keep them in order without gaps if you can. If a tax office ever checks your records, a missing number raises a question you’ll have to answer. Some countries require it, so check your own rules.</p>
<h2>What if I make a mistake?</h2><ul><li><b>You haven’t sent it:</b> fix it and keep the number.</li><li><b>You’ve sent it:</b> don’t reuse the number for something else. Cancel it with a <a href="credit-note.html">credit note</a>, then send a new invoice with the next number.</li></ul>
<h2>Is an invoice number the same as a PO number?</h2><p>No. You choose the invoice number. The client gives you the PO number, and larger companies want both on the page.</p>
<p>The <a href="./">invoice maker</a> counts up by itself from whatever format you type first, and warns you if a number was used before.</p>''')
guide("invoice-vs-receipt", "Invoice vs receipt vs quote vs bill: the difference", "An invoice asks for money, a receipt proves it was paid, and a quote gives the price first. See which one to send, with a simple table.", "Invoice, receipt, quote or bill?", "An invoice asks for money. A receipt shows that it was paid.", grid(["Document", "What it says", "When to send it"], [("Quote", "This is what it will cost", "Before the work"), ("Estimate", "This is about what it will cost", "Before the work, when you can’t be sure"), ("Purchase order", "We want to buy this", "The buyer sends it, before the work"), ("Invoice", "Please pay this by this date", "After the work, or at each stage"), ("Bill", "The same as an invoice", "It’s what the person paying calls it"), ("Delivery note", "This is what’s in the box", "With the goods"), ("Receipt", "You paid this on this date", "After the money arrives"), ("Credit note", "We owe you this back", "After a return or a mistake"), ("Statement", "All your invoices and what’s still open", "Each month, for regular clients")], "wide") + '''
<h2>Invoice vs receipt</h2><p>The difference is time. An <a href="./">invoice</a> comes before the payment and has a due date. A <a href="receipt-maker.html">receipt</a> comes after it and says how it was paid. If someone pays you on the spot, you can skip the invoice and give them only a receipt.</p>
<h2>Is an invoice proof of payment?</h2><p>No, it only shows that you asked. Once it’s paid, send a receipt or a copy of the invoice marked as paid.</p>
<h2>Invoice vs quote</h2><p>A <a href="quote-maker.html">quote</a> is an offer, so nobody owes anything yet. When the client says yes and the work is done, the same lines go on the invoice.</p>
<h2>Invoice vs purchase order</h2><p>They go in opposite directions. The buyer sends a <a href="purchase-order.html">purchase order</a> to the seller, and the seller sends an invoice back with the order number on it.</p>
<h2>An example from start to finish</h2><ol><li>You send Ana a quote for $900 to paint her kitchen.</li><li>She says yes and pays a $200 deposit. You give her a receipt for $200.</li><li>You finish, and send an invoice for $900 that shows $200 already paid and $700 due.</li><li>She pays the $700, and you send a receipt.</li></ol>''')

page("about", "About Invoice Maker Shop and who made it", "Who made Invoice Maker Shop, where the tax rates and rules come from, and how to report a problem with a tool.", "About", "", f'''<p>Invoice Maker Shop is a set of free tools for people who work for themselves: invoices, quotes, receipts, purchase orders, expenses, and the sums behind a fair price.</p>
<p>It was made by Sudeep Bhattarai, an IT support specialist in Waterloo, Ontario. <a href="https://sudeepbhattarai.pages.dev/">See Sudeep’s portfolio</a>.</p>
<h2>Where the rules come from</h2><p>The Canadian tax rates and invoice rules come from the <a href="{CRA}charge-collect-which-rate/calculator.html">Canada Revenue Agency</a>, and the interest rule from the <a href="https://laws-lois.justice.gc.ca/eng/acts/I-15/section-4.html">Interest Act</a>. They were last checked in December 2026. The site isn’t connected to the government, and it doesn’t give legal or tax advice.</p>
<h2>Report a problem</h2><p>Write on the <a href="{REPO}/issues">project page</a>. Say which tool you used and what went wrong. Anyone can read it, so leave out personal details and client names.</p>''', kind="plain", below=tools())
page("privacy", "Privacy at Invoice Maker Shop", "What Invoice Maker Shop does with your information: your invoices, clients and logo stay in your own browser.", "Privacy", "", '''<p>Your invoices, quotes, receipts, clients, expenses, logo and signature stay in your own browser, on your device. We can’t see them, and there are no accounts. PDFs are made on your device too.</p>
<h2>What is saved</h2><p>Your documents and business details are saved in your browser’s storage, so they’re there next time. The site also keeps a copy of its pages, so they open without internet. To delete a document, use <a href="my-documents.html">My documents</a>. To delete everything, clear your browser’s data for this site. On a shared computer, do that before you leave.</p>
<h2>Backups and sending</h2><p>A backup file holds all your documents, expenses and signature, and isn’t locked with a password, so keep it somewhere safe. “Send” passes your PDF to the app you choose, such as your email.</p>
<h2>Ads and cookies</h2><p>Invoice Maker Shop is free, and plans to show ads from Google AdSense to help pay for it. There are no ads yet, and today the site sets no cookies and has no analytics.</p><p>When ads start, this is how they work:</p><ul><li>Google and other advertising companies use cookies to show ads based on your visits to this website and others.</li><li>To show and measure ads, they receive details such as your IP address, browser type and the page you are on.</li><li>You can turn off personalised ads from Google in <a href="https://adssettings.google.com/">Google’s ad settings</a>, and from many other companies at <a href="https://optout.aboutads.info/">aboutads.info</a>.</li></ul><p>Google explains more in <a href="https://policies.google.com/technologies/partner-sites">how it uses information from sites that use its services</a>. We never give advertisers what you type.</p>''', kind="plain")
page("404", "Page not found", "This page doesn’t exist.", "Page not found", "", '<p>This address doesn’t lead anywhere. <a href="/">Go to the invoice maker</a>.</p>', kind="plain")

(HERE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{u}</loc><lastmod>{date.today()}</lastmod></url>\n" for u in listed) + "</urlset>\n")
(HERE / "_redirects").write_text("/invoice-maker / 301\n/invoice-generator / 301\n/estimate-maker /quote-maker 301\n/invoice-templates /invoice-template 301\n/receipt-template /receipt-maker 301\n/quote-template /quote-maker 301\n")
# no-transform stops Cloudflare from adding its own visitor counter to the pages.
(HERE / "_headers").write_text("/*\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n  Strict-Transport-Security: max-age=31536000\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n")
(HERE / "icon.svg").write_text(LOGO.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))
(HERE / "site.webmanifest").write_text(json.dumps({"name": NAME, "short_name": "Invoice Maker", "description": "Invoices, quotes, receipts and price calculators.", "start_url": "/", "display": "standalone", "background_color": "#eefaf3", "theme_color": "#0b7a55", "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}, {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1))
(HERE / f"{INDEXNOW}.txt").write_text(INDEXNOW)
(HERE / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
names = [n for g in GROUPS for n, _, _ in g[2]]
start = ["/"] + ["/" + n for n in names if n != "index"] + ["/style.css", "/core.js", "/paper.js", "/docs.js", "/books.js", "/calc.js", "/money.js", "/font.woff2"]
(HERE / "sw.js").write_text('''"use strict";
// Keeps the tools working without internet. Always asks the network first, so updates show at once.
const BOX = "pages-1";
const START = ''' + json.dumps(start) + ''';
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
      const kept = await box.match(url.pathname) || await box.match(url.pathname.replace(/(index)?\\.html$/, ""));
      if (kept) return kept;
      throw problem;
    }
  })());
});
''')
print(len(listed), "pages in the sitemap")
