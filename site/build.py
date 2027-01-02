#!/usr/bin/env python3
"""Builds the ECO Technologies site into site/dist as plain HTML (no framework).

Run: python3 site/build.py    Output: site/dist (deployable to Cloudflare Pages as-is).
"""
import html
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
SITE = "https://www.ecotechnologiesgroup.com"
EMAIL = "info@ecotechnologiesgroup.com"
PHONE = "+254 721 285 697"
TEL = "tel:+254721285697"
PLAY = "https://play.google.com/store/apps/details?id=co.median.android.dyykxlr"
APPSTORE = "https://apps.apple.com/app/id6758142686"
UPDATED = "28 December 2026"

NAV = [("/eco-app/", "ECO App"), ("/ecoin/", "ECOIN"), ("/impact/", "Impact"), ("/partners/", "Partners"), ("/about/", "About")]

FONTS = (
    '<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/montserrat@5/latin-700.css">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/montserrat@5/latin-800.css">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nunito-sans@5/latin-400.css">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nunito-sans@5/latin-700.css">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/nunito-sans@5/latin-800.css">'
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5/latin-500.css">'
)


def stores(extra_class=""):
    return f"""<div class="store-row {extra_class}">
  <a class="store" href="{APPSTORE}" rel="noopener"><small>Download on the</small><strong>App Store</strong></a>
  <a class="store" href="{PLAY}" rel="noopener"><small>Get it on</small><strong>Google Play</strong></a>
</div>"""


def page(path, title, description, body, *, legal=False, ld=None):
    nav = "".join(
        f'<a href="{href}"{" aria-current=\"page\"" if href == path else ""}>{label}</a>' for href, label in NAV
    )
    canonical = SITE + path
    full_title = title if title.startswith("ECO") else f"{title} · ECO"
    doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(full_title)}</title>
<meta name="description" content="{html.escape(description)}">
<link rel="canonical" href="{canonical}">
<meta name="theme-color" content="#010a1c">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_KE">
<meta property="og:site_name" content="ECO Technologies">
<meta property="og:title" content="{html.escape(full_title)}">
<meta property="og:description" content="{html.escape(description)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE}/img/share.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="apple-itunes-app" content="app-id=6758142686">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
{FONTS}
{"<link rel=\"preload\" as=\"image\" href=\"/img/shot-impact.webp\">" if path == "/" else ""}
<link rel="stylesheet" href="/site.css">
{ld_tags(path, title, description, ld)}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="wrap">
    <a class="brand" href="/"><img src="/img/eco-mark.webp" alt="" width="36" height="36">ECO</a>
    <button class="menu-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav class="nav" id="nav" aria-label="Main">{nav}<a class="btn btn-primary btn-small" href="/#get-the-app">Get the app</a></nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="stack">
        <a class="brand" href="/"><img src="/img/eco-mark.webp" alt="" width="36" height="36">ECO Technologies</a>
        <p>Climate action you can prove, and get rewarded for. Nairobi, Kenya · Tanzania.</p>
        <p><a href="mailto:{EMAIL}">{EMAIL}</a></p>
      </div>
      <div><h2>Product</h2><ul><li><a href="/eco-app/">ECO App</a></li><li><a href="/ecoin/">ECOIN</a></li><li><a href="/impact/">Impact</a></li><li><a href="/support/">Support</a></li></ul></div>
      <div><h2>Company</h2><ul><li><a href="/about/">About</a></li><li><a href="/partners/">Geneva 2027 partners</a></li><li><a href="/partnerships/">Partnerships</a></li><li><a href="/contact/">Contact</a></li></ul></div>
      <div><h2>Legal</h2><ul><li><a href="/privacy-policy/">Privacy policy</a></li><li><a href="/terms/">Terms of service</a></li><li><a href="/delete-account/">Delete your account</a></li></ul></div>
    </div>
    <div class="foot-base"><p>© 2026 Grade AI Limited, trading as ECO. Nairobi, Kenya.</p><p>ECOIN has no cash value today. ECO never promises a price.</p></div>
  </div>
</footer>
<script>
  const t = document.querySelector('.menu-toggle'), n = document.getElementById('nav');
  t && t.addEventListener('click', () => {{ const o = n.classList.toggle('open'); t.setAttribute('aria-expanded', o); }});
</script>
</body>
</html>
"""
    out = DIST / path.strip("/") / "index.html" if path != "/404" else DIST / "404.html"
    if path == "/":
        out = DIST / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(doc, encoding="utf-8")


import json

ORG = {
    "@type": "Organization", "@id": SITE + "/#org", "name": "ECO Technologies", "alternateName": "ECO",
    "legalName": "Grade AI Limited", "url": SITE + "/", "logo": SITE + "/img/eco-mark.png", "email": EMAIL,
    "telephone": "+254721285697", "foundingDate": "2023-10",
    "address": {"@type": "PostalAddress", "addressLocality": "Kileleshwa, Nairobi", "addressCountry": "KE"},
    "areaServed": ["KE", "TZ"],
    "founder": {"@type": "Person", "name": "Miskel Raphael Guya", "jobTitle": "Founder and CEO", "sameAs": ["https://www.linkedin.com/in/miskelguya"]},
}
APP_LD = {
    "@type": "MobileApplication", "@id": SITE + "/#app", "name": "ECO App", "operatingSystem": "iOS, Android",
    "applicationCategory": "LifestyleApplication", "url": SITE + "/eco-app/", "publisher": {"@id": SITE + "/#org"},
    "description": "Prove the trees you plant with a photo and location, earn ECOIN every day with Daily earn, and keep a streak with friends.",
    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
    "installUrl": [PLAY, APPSTORE], "inLanguage": ["en", "sw", "fr", "pt", "es", "de", "ar", "zh", "it", "nl"],
}


def faq_ld(pairs):
    return {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in pairs]}


def ld_tags(path, title, description, extra):
    graph = [ORG, {"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": "ECO Technologies", "publisher": {"@id": SITE + "/#org"}, "inLanguage": "en"},
             {"@type": "WebPage", "@id": SITE + path + "#page", "url": SITE + path, "name": title, "description": description, "isPartOf": {"@id": SITE + "/#site"}}]
    if path != "/":
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": title.split(" · ")[0], "item": SITE + path}]})
    graph += extra or []
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False) + "</script>"


APP_FAQ = [
    ("Is ECO App free?", "Yes. ECO App is free on the App Store and Google Play, and supported by ads."),
    ("How do I sign in to ECO App?", "With Apple on iPhone, Google, or email and password. If you forget your password, the app emails you a 6-digit code to set a new one."),
    ("Why does ECO App need my camera and location?", "Only when you prove a tree: the camera photographs it, and your location confirms where it was planted."),
    ("Are ECO App ads connected to rewards?", "No. Watching an ad can unlock a profile badge, which is for show only and never changes your earnings."),
    ("How do I delete my ECO account?", "In the app, open Settings, then Delete my account. You can also ask by email at " + EMAIL + "."),
]
SUPPORT_FAQ = [
    ("How do I earn with Daily earn?", "On the Home screen, tap Start earning. Each session runs for 12 hours, two a day. When a session ends, tap Collect and start next session."),
    ("How does the ECO App streak work?", "A Daily earn session, a proved climate action, or a friend joining with your invite keeps your streak for the day. Freezes earned at 7, 30 and 100 days and for each friend who joins cover a missed day; you can hold up to three."),
    ("How do I prove a tree in ECO App?", "Tap Prove an action, allow camera and location, and photograph the planted seedling in daylight with the soil visible. After 30 days, take a follow-up photo from the same spot."),
    ("Can I withdraw ECOIN?", "Not today. ECOIN has no cash value and cannot be withdrawn, sold or exchanged. Withdrawals are planned only once ECO holds the required licence."),
]

# ---------------------------------------------------------------- Home
HOME = f"""
<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <h1>Plant a tree. Prove it with your phone. <em>Get rewarded.</em></h1>
      <p class="lede" style="margin-top:1.4rem">ECO App turns climate action into a daily habit. Photograph the tree you planted, come back to show it growing, and earn ECOIN every day with Daily earn.</p>
      <div id="get-the-app">{stores()}</div>
      <p class="where">Free, supported by ads. Live in Kenya and Tanzania, open worldwide, in 10 languages.</p>
    </div>
    <div class="device">
      <div class="phone"><img src="/img/shot-impact.webp" alt="The Your impact screen in ECO App, showing trees verified, follow-ups and this week’s climate action" width="600" height="1303" fetchpriority="high"></div>
      <div class="record" aria-label="Example of a tree evidence record">
        <div class="rec-title">Tree evidence <span class="ok">Verified</span></div>
        <dl>
          <dt>Photo</dt><dd>original</dd>
          <dt>Place</dt><dd>−0.0917, 34.7680</dd>
          <dt>Accuracy</dt><dd>±5 m</dd>
          <dt>Recheck</dt><dd>30 days, same spot</dd>
        </dl>
        <p class="note">Example record. Each submission gets one like it.</p>
      </div>
    </div>
  </div>
</section>

<section class="paper">
  <div class="wrap">
    <div class="section-head">
      <h2>How a tree becomes proof</h2>
      <p class="lede">Anyone can say they planted a tree. ECO asks for evidence, and checks it twice.</p>
    </div>
    <ol class="steps">
      <li><h3>Plant and photograph</h3><p class="muted">Photograph the seedling in daylight, soil visible. ECO records where it was taken.</p></li>
      <li><h3>ECO checks it</h3><p class="muted">Duplicate photos are refused. Each submission is reviewed before it counts.</p></li>
      <li><h3>Come back in 30 days</h3><p class="muted">Take a follow-up photo standing where you planted, to show the tree is growing.</p></li>
      <li><h3>Earn for each proof</h3><p class="muted">A verified tree earns far more than Daily earn, and each follow-up earns again.</p></li>
    </ol>
  </div>
</section>

<section>
  <div class="wrap split">
    <div class="stack">
      <h2>Daily earn: one tap, twice a day</h2>
      <p class="lede">Tap Start earning once. Each session runs for 12 hours. When it ends, one tap collects it and starts the next.</p>
      <ul class="ticks">
        <li>Two 12-hour sessions a day, with a reminder when one ends.</li>
        <li>Your balance is kept on ECO’s servers, so it is safe if you change phones.</li>
        <li>Watch a short ad if you like, for a profile badge. Badges are for show only.</li>
      </ul>
    </div>
    <div class="shot"><img src="/img/shot-sign-in.webp" alt="ECO App sign-in screen with email, Apple and Google sign-in" width="600" height="1303" loading="lazy"></div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="section-head">
      <h2>A streak that rewards what you actually do</h2>
      <p class="lede">Your streak grows every day you take part. Any one of these keeps it for the day:</p>
    </div>
    <dl class="ledger">
      <div><dt>A Daily earn session</dt><dd>Start or collect a session.</dd></div>
      <div><dt>A proved climate action</dt><dd>Submit a tree photo or a follow-up.</dd></div>
      <div><dt>A friend joins</dt><dd>Someone you invited signs up. Each friend also gives you a streak freeze.</dd></div>
      <div><dt>Milestones</dt><dd>At 7, 30 and 100 days you earn a freeze that covers a missed day. You can hold up to three.</dd></div>
    </dl>
    <p class="muted" style="margin-top:1.5rem">At 7 pm, if your streak is at risk, ECO reminds you. Your circle shows which friends were active today, and one tap nudges them.</p>
  </div>
</section>

<section class="paper">
  <div class="wrap">
    <div class="section-head">
      <h2>ECOIN, said plainly</h2>
      <p class="lede">ECOIN is ECO’s in-app reward for verified climate action and Daily earn.</p>
    </div>
    <div class="status-grid">
      <div><span class="tag tag-live">Live now</span><h3>Earn and track</h3><p class="muted">Earn ECOIN for verified trees, follow-ups and Daily earn, and see it in your wallet.</p></div>
      <div><span class="tag tag-planned">Planned, no date yet</span><h3>Withdrawals</h3><p class="muted">Only after ECO holds the required virtual-asset licence. Any change is announced in the app first.</p></div>
      <div><span class="tag tag-never">Never</span><h3>A price promise</h3><p class="muted">Today ECOIN has no cash value and cannot be withdrawn, sold or exchanged. ECO never promises a price.</p></div>
    </div>
    <p style="margin-top:1.5rem"><a href="/ecoin/">More about ECOIN</a></p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="callout">
      <div class="stack">
        <p class="when">Geneva · 21–24 June 2027</p>
        <h2>ECO represents Kenya at the UN’s AI for Good Global Summit</h2>
        <p class="muted">ECO won its session at the ITU AI for Good Innovation Factory and is a Grand Finale finalist. Partners confirmed by 31 January 2027 appear on our pitch and exhibition pod.</p>
      </div>
      <div><a class="btn btn-primary" href="/partners/">Become a partner</a></div>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap split">
    <div class="stack">
      <h2>Start today. It takes a minute.</h2>
      <p class="lede">Sign in with Apple, Google or email. Start Daily earn, then plant your first tree.</p>
    </div>
    <div>{stores()}</div>
  </div>
</section>
"""

# ---------------------------------------------------------------- ECO App
APP = f"""
<header class="page-head"><div class="wrap">
  <h1>ECO App</h1>
  <p class="lede">Climate action you can fit into your day: prove the trees you plant, earn every day, and keep each other going.</p>
  <div style="margin-top:1.8rem">{stores()}</div>
</div></header>

<section>
  <div class="wrap split">
    <div class="stack">
      <h2>What you can do</h2>
      <ul class="ticks">
        <li><strong>Prove a tree.</strong> Photograph it with location. Duplicate photos are refused.</li>
        <li><strong>Follow up.</strong> After 30 days, photograph it again from the same spot. Each follow-up earns again.</li>
        <li><strong>Daily earn.</strong> Two 12-hour sessions a day; one tap collects and starts the next.</li>
        <li><strong>Keep a streak.</strong> Kept by earning, proving an action, or a friend joining. Freezes cover missed days.</li>
        <li><strong>Your circle.</strong> See which friends were active today and nudge them.</li>
        <li><strong>Leaderboard.</strong> See how your community ranks each month.</li>
        <li><strong>Invite friends.</strong> You both get a bonus when they complete their first verified action.</li>
      </ul>
    </div>
    <div class="shot"><img src="/img/shot-impact.webp" alt="Your impact screen in ECO App" width="600" height="1303" loading="lazy"></div>
  </div>
</section>

<section class="paper">
  <div class="wrap">
    <div class="section-head"><h2>Questions</h2></div>
    <details><summary>Is ECO App free?</summary><div>Yes. ECO App is free on the App Store and Google Play, and supported by ads.</div></details>
    <details><summary>Which phones does it work on?</summary><div>iPhone and Android phones. It is available in English, Kiswahili, Français, Português, Español, Deutsch, العربية, 中文, Italiano and Nederlands.</div></details>
    <details><summary>How do I sign in?</summary><div>With Apple (on iPhone), Google, or email and password. If you forget your password, the app emails you a 6-digit code to set a new one.</div></details>
    <details><summary>Why does it need my camera and location?</summary><div>Only when you prove a tree: the camera photographs it, and your location confirms where it was planted. Photos are taken only when you tap the shutter.</div></details>
    <details><summary>Are the ads connected to my rewards?</summary><div>No. Watching an ad can unlock a profile badge, which is for show only and never changes your earnings.</div></details>
    <details><summary>How do I delete my account?</summary><div>In the app, open Settings, then Delete my account. This permanently deletes your account, balance and history. You can also <a href="/delete-account/">ask us by email</a>.</div></details>
  </div>
</section>
"""

# ---------------------------------------------------------------- ECOIN
ECOIN = """
<header class="page-head"><div class="wrap">
  <h1>ECOIN</h1>
  <p class="lede">ECOIN is ECO’s in-app reward for verified climate action and Daily earn. Here is exactly what it is today, and what it is not.</p>
</div></header>

<section class="paper">
  <div class="wrap">
    <div class="status-grid">
      <div><span class="tag tag-live">Live now</span><h3>Rewards for action</h3><p class="muted">Earned for verified trees, follow-up photos and Daily earn, and shown in your in-app wallet.</p></div>
      <div><span class="tag tag-planned">Planned, no date yet</span><h3>Withdrawals</h3><p class="muted">Only once ECO holds the required virtual-asset service provider licence. Any change is announced in the app first.</p></div>
      <div><span class="tag tag-never">Never</span><h3>A price promise</h3><p class="muted">ECOIN has no cash value today and cannot be withdrawn, sold or exchanged. ECO never promises a price or value.</p></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap legal stack">
    <h2 style="margin-top:0">The rule behind ECOIN</h2>
    <p class="lede">Every ECOIN reward is tied to something a person did: a verified climate action, or taking part in Daily earn. No proof, no reward for the action.</p>
    <h2>What ECOIN is not</h2>
    <ul class="ticks">
      <li>Not an investment product, and nothing on this site is financial advice.</li>
      <li>Not something you can buy from ECO.</li>
      <li>Not paid for watching ads. Ads only unlock cosmetic badges.</li>
    </ul>
    <p class="muted">Questions? <a href="/contact/">Contact us</a> or read the <a href="/terms/">terms of service</a>.</p>
  </div>
</section>
"""

# ---------------------------------------------------------------- Impact
IMPACT = """
<header class="page-head"><div class="wrap">
  <h1>Impact, measured honestly</h1>
  <p class="lede">Taking part in the app, documenting an action, estimating an outcome and independently measuring it are different things. We keep them apart.</p>
</div></header>

<section class="paper">
  <div class="wrap">
    <div class="table-scroll"><table>
      <thead><tr><th>Level</th><th>What it means</th><th>Status today</th></tr></thead>
      <tbody>
        <tr><th>Participation</th><td>What people do in the app, such as Daily earn sessions and streaks.</td><td>Recorded</td></tr>
        <tr><th>Evidence-backed actions</th><td>Actions submitted with a photo and location, then reviewed.</td><td>Live for tree planting</td></tr>
        <tr><th>Estimated outcomes</th><td>Modelled estimates using a stated method.</td><td>Not published yet</td></tr>
        <tr><th>Independently measured impact</th><td>Outcomes measured or checked by an independent party.</td><td>Not published yet</td></tr>
      </tbody>
    </table></div>
    <p class="muted" style="margin-top:1.25rem">We do not publish environmental figures until the data and the method behind them are reliable.</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><h2>How we guard against misuse</h2></div>
    <div class="cols-3">
      <div class="rule-top stack"><h3>Duplicate photos refused</h3><p class="muted">Each tree photo is fingerprinted, so the same picture cannot be submitted twice.</p></div>
      <div class="rule-top stack"><h3>Same-spot follow-ups</h3><p class="muted">The 30-day follow-up must be taken where the tree was planted.</p></div>
      <div class="rule-top stack"><h3>Review before reward</h3><p class="muted">Submissions are pending until reviewed, and can be verified or rejected.</p></div>
    </div>
  </div>
</section>
"""

# ---------------------------------------------------------------- About
ABOUT = f"""
<header class="page-head"><div class="wrap">
  <h1>Built in Nairobi, for everyone who plants</h1>
  <p class="lede">ECO builds technology that makes climate action easy to start, possible to prove, and worth keeping up.</p>
</div></header>

<section>
  <div class="wrap cols-2">
    <div class="stack">
      <h2>What we believe</h2>
      <p class="muted">The people doing climate work rarely earn from it, and funders struggle to trust the evidence. ECO starts with everyday action, asks for proof where it matters, and keeps participation separate from impact we have not yet measured.</p>
    </div>
    <div class="stack">
      <h2>Who runs ECO</h2>
      <p class="muted">ECO is founded and led by Miskel Raphael Guya, Founder and CEO, who leads product and architecture and built ECO App.</p>
      <p class="muted">ECO is operated by Grade AI Limited, a private limited company registered in Kenya, based in Kileleshwa, Nairobi. We operate in Kenya and Tanzania.</p>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap split">
    <div class="stack"><h2>Work with us</h2><p class="lede">Brands, funders, community groups and institutions: tell us what you want to achieve.</p></div>
    <div class="store-row"><a class="btn btn-primary" href="/partnerships/">Explore partnerships</a><a class="btn btn-ghost" href="mailto:{EMAIL}">Email us</a></div>
  </div>
</section>
"""

# ---------------------------------------------------------------- Partners (Geneva 2027)
PARTNERS = f"""
<header class="page-head"><div class="wrap">
  <p class="callout when" style="all:unset;font-family:var(--mono);color:var(--lime)">AI for Good Global Summit · Geneva, 21–24 June 2027</p>
  <h1 style="margin-top:1rem">Partner with ECO as Kenya takes the UN’s AI for Good stage</h1>
  <p class="lede">In October 2026, ECO won its session at the AI for Good Innovation Factory, the startup competition of the International Telecommunication Union (ITU), the UN agency for digital technologies. ECO is now a Grand Finale finalist. ITU provides the stage, passes and an exhibition pod, but not travel or accommodation.</p>
  <div class="store-row" style="margin-top:1.8rem"><a class="btn btn-primary" href="mailto:{EMAIL}?subject=ECO%20Geneva%202027%20partnership">Become a partner</a><a class="btn btn-ghost" href="{TEL}">Call {PHONE}</a></div>
</div></header>

<section class="paper">
  <div class="wrap">
    <div class="section-head"><h2>What ECO does</h2><p class="lede">ECO verifies climate action, and rewards the people who did it.</p></div>
    <ol class="steps">
      <li><h3>Record</h3><p class="muted">A planter photographs each tree in ECO App with GPS location and time.</p></li>
      <li><h3>Verify</h3><p class="muted">ECO checks the evidence and flags anything that looks wrong for review.</p></li>
      <li><h3>Approve and reward</h3><p class="muted">A person approves, and the planter is rewarded in the app.</p></li>
      <li><h3>Prove survival</h3><p class="muted">Follow-up photos of the same tree show whether it survived.</p></li>
    </ol>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><h2>The ask</h2><p class="lede">Join a small group of partners at USD 2,500, 5,000 or 10,000, in cash or in kind (for example flights, hotel nights, devices or data bundles for planters). In-kind support counts at its full value. Partners confirmed by 31 January 2027 appear on our pitch and exhibition pod in Geneva.</p></div>
    <div class="cols-3">
      <div class="rule-top stack"><h3>Lead Partner · USD 10,000</h3><ul class="ticks"><li>Logo on our Grand Finale pitch and exhibition pod in Geneva</li><li>A verified ECO planting site in your name, with its own impact page</li><li>Photos and content from Geneva, and a verified impact report</li></ul></div>
      <div class="rule-top stack"><h3>Partner · USD 5,000</h3><ul class="ticks"><li>Logo on our partner slide in Geneva</li><li>Recognition in our announcements, social media and ECO App</li><li>Verified impact report after the Summit</li></ul></div>
      <div class="rule-top stack"><h3>Supporter · USD 2,500</h3><ul class="ticks"><li>Name on our partner slide in Geneva</li><li>Thank-you in our announcements</li><li>Summary report after the Summit</li></ul></div>
    </div>
  </div>
</section>

<section class="paper">
  <div class="wrap">
    <div class="section-head"><h2>Exactly what your support pays for</h2></div>
    <div class="table-scroll"><table>
      <tbody>
        <tr><td>Return flights Nairobi–Geneva (4 people)</td><td class="num">USD 3,600</td></tr>
        <tr><td>Accommodation, Summit week (2 rooms × 6 nights)</td><td class="num">USD 5,400</td></tr>
        <tr><td>Local transport and meals</td><td class="num">USD 1,800</td></tr>
        <tr><td>Schengen visas</td><td class="num">USD 500</td></tr>
        <tr><td>Exhibition materials and demo setup</td><td class="num">USD 700</td></tr>
        <tr><th>Total</th><th class="num">USD 12,000</th></tr>
      </tbody>
    </table></div>
    <p class="muted" style="margin-top:1.25rem">Estimates, to be confirmed with quotes. Any single line can be sponsored on its own. Anything above the Geneva budget funds verified community planting in Kenya and Tanzania: seedlings, field coordinators, rewards for planters and survival checks.</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head"><h2>How it works once you say yes</h2></div>
    <ol class="steps" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      <li><h3>Call</h3><p class="muted">20 minutes to agree the level and what matters to you.</p></li>
      <li><h3>Agreement</h3><p class="muted">A one-page partnership letter.</p></li>
      <li><h3>Invoice</h3><p class="muted">Issued by Grade AI Limited, the Kenyan company that operates ECO.</p></li>
      <li><h3>Geneva</h3><p class="muted">Your name on our pitch and pod, 21–24 June 2027.</p></li>
      <li><h3>Report</h3><p class="muted">Verified impact report and a use-of-funds statement.</p></li>
    </ol>
    <div class="cols-2" style="margin-top:3.5rem">
      <div class="rule-top stack"><h3>Miskel Raphael Guya, Founder and CEO</h3><p class="muted">Kenyan founder working where technology, public policy and community development meet. MA in International Relations and Diplomacy (Distinction). Experience inside the National Assembly of Kenya and leading a 47-county digital programme for youth and women.</p></div>
      <div class="rule-top stack"><h3>Grade AI Limited</h3><p class="muted">ECO is operated by Grade AI Limited, a private limited company registered in Kenya, which issues partner invoices and receipts. Based in Kileleshwa, Nairobi.</p></div>
    </div>
    <p class="muted small" style="margin-top:2rem">Partnership is with ECO and does not imply endorsement by ITU or the United Nations. Partner list closes 31 January 2027.</p>
  </div>
</section>
"""

# ---------------------------------------------------------------- Partnerships
PARTNERSHIPS = f"""
<header class="page-head"><div class="wrap">
  <h1>Partnerships</h1>
  <p class="lede">We work with organisations that want to support climate action people can prove. The ideas below are possibilities, not claims of existing partnerships.</p>
</div></header>

<section>
  <div class="wrap cols-3">
    <div class="rule-top stack"><h3>Sponsored planting challenges</h3><p class="muted">An in-app challenge with a clear brief. You see participation and verified tree records.</p></div>
    <div class="rule-top stack"><h3>Brand-funded campaigns</h3><p class="muted">Invite your customers or staff to take part through ECO App, with agreed goals.</p></div>
    <div class="rule-top stack"><h3>Community programmes</h3><p class="muted">Local outreach paired with ECO’s participation and evidence tools.</p></div>
    <div class="rule-top stack"><h3>Environmental projects</h3><p class="muted">Tools to document planting and survival on a defined project.</p></div>
    <div class="rule-top stack"><h3>Verification pilots</h3><p class="muted">A climate fund shares 3 to 5 past project files; ECO runs a blind comparison against their own review over 4 to 6 weeks.</p></div>
    <div class="rule-top stack"><h3>Impact reporting pilots</h3><p class="muted">A report only where the data supports it, with its limits stated.</p></div>
  </div>
</section>

<section class="paper">
  <div class="wrap">
    <div class="section-head"><h2>Start a conversation</h2><p class="lede">Tell us about your organisation and what you want to achieve. This opens an email to our team.</p></div>
    <form class="form" data-mailto="{EMAIL}" data-subject="Partnership enquiry">
      <label>Your name<input name="Name" required autocomplete="name"></label>
      <label>Organisation<input name="Organisation" autocomplete="organization"></label>
      <label>Email<input name="Email" type="email" required autocomplete="email"></label>
      <label>What would you like to do?<textarea name="Message" required></textarea></label>
      <button class="btn btn-primary" type="submit">Write the email</button>
    </form>
  </div>
</section>
"""

MAILTO_JS = """<script>
document.querySelectorAll('form[data-mailto]').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  const body = [...new FormData(f)].map(([k, v]) => k + ': ' + v).join('\\n\\n');
  location.href = 'mailto:' + f.dataset.mailto + '?subject=' + encodeURIComponent(f.dataset.subject) + '&body=' + encodeURIComponent(body);
}));
</script>"""

# ---------------------------------------------------------------- Contact & support
CONTACT = f"""
<header class="page-head"><div class="wrap">
  <h1>Contact ECO</h1>
  <p class="lede">We are based in Kileleshwa, Nairobi, Kenya.</p>
</div></header>
<section>
  <div class="wrap cols-3">
    <div class="rule-top stack"><h3>Email</h3><p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div>
    <div class="rule-top stack"><h3>Phone</h3><p><a href="{TEL}">{PHONE}</a></p></div>
    <div class="rule-top stack"><h3>Help with the app</h3><p><a href="/support/">Support and questions</a></p></div>
  </div>
</section>
<section class="paper">
  <div class="wrap">
    <div class="section-head"><h2>Send a message</h2><p class="lede">This opens an email to our team.</p></div>
    <form class="form" data-mailto="{EMAIL}" data-subject="Message from the ECO website">
      <label>Your name<input name="Name" required autocomplete="name"></label>
      <label>Email<input name="Email" type="email" required autocomplete="email"></label>
      <label>Message<textarea name="Message" required></textarea></label>
      <button class="btn btn-primary" type="submit">Write the email</button>
    </form>
  </div>
</section>
"""

SUPPORT = f"""
<header class="page-head"><div class="wrap">
  <h1>Support</h1>
  <p class="lede">Answers to common questions about ECO App. Still stuck? Email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
</div></header>
<section class="paper">
  <div class="wrap">
    <details><summary>How do I earn with Daily earn?</summary><div>On the Home screen, tap Start earning. Each session runs for 12 hours, two a day. When a session ends, tap Collect and start next session.</div></details>
    <details><summary>How does my streak work?</summary><div>Any of these keeps your streak for the day: a Daily earn session, a proved climate action, or a friend joining with your invite. Freezes, earned at 7, 30 and 100 days and for each friend who joins, cover a missed day. You can hold up to three.</div></details>
    <details><summary>How do I prove a tree?</summary><div>Tap Prove an action, allow camera and location, and photograph the planted seedling in daylight with the soil visible. After 30 days, the app asks for a follow-up photo from the same spot.</div></details>
    <details><summary>My photo was refused as a duplicate</summary><div>Each photo can be submitted once. Take a new photo of the tree.</div></details>
    <details><summary>I forgot my password</summary><div>On the sign-in screen tap Forgot password?, enter your email, and use the 6-digit code we send you to choose a new password.</div></details>
    <details><summary>Can I withdraw ECOIN?</summary><div>Not today. ECOIN has no cash value and cannot be withdrawn, sold or exchanged. Withdrawals are planned only once ECO holds the required licence. <a href="/ecoin/">Read more</a>.</div></details>
    <details><summary>How do I turn off reminders?</summary><div>Notifications are managed in your phone’s settings for ECO App.</div></details>
    <details><summary>How do I delete my account?</summary><div>In the app: Settings, then Delete my account. Or <a href="/delete-account/">ask us by email</a>.</div></details>
  </div>
</section>
"""

DELETE = f"""
<header class="page-head"><div class="wrap">
  <h1>Delete your ECO account</h1>
  <p class="lede">You can delete your account and its data at any time.</p>
</div></header>
<section>
  <div class="wrap legal stack">
    <h2 style="margin-top:0">In the app</h2>
    <p>Open ECO App, go to Settings, tap Delete my account, then Delete forever. This permanently deletes your account, your ECOIN balance and your history. It cannot be undone.</p>
    <h2>By email</h2>
    <p>If you cannot open the app, email <a href="mailto:{EMAIL}?subject=Delete%20my%20ECO%20account">{EMAIL}</a> from the address you signed up with and ask us to delete your account. We confirm when it is done.</p>
    <h2>What is deleted</h2>
    <p>Your profile, sign-in details, balance, streak, earning history, tree photos and their locations. Records we must keep by law, if any, are kept only as long as required.</p>
  </div>
</section>
"""

# ---------------------------------------------------------------- Privacy policy
PRIVACY = f"""
<header class="page-head"><div class="wrap">
  <h1>Privacy policy</h1>
  <p class="lede">Last updated {UPDATED}</p>
</div></header>
<section>
  <div class="wrap legal">
    <h2 style="margin-top:0">Who we are</h2>
    <p>ECO App (“ECO”, “we”, “us”) is operated by Grade AI Limited, a private limited company registered in Kenya, based in Nairobi. This policy explains what personal information ECO App and this website collect, how we use it, and your choices.</p>

    <h2>Information we collect</h2>
    <ul>
      <li><strong>Account information:</strong> your email address and password (stored encrypted), or, if you sign in with Apple or Google, the name and email address they share with us. You may also add a display name and profile details.</li>
      <li><strong>Tree evidence:</strong> photos you take when you prove a tree, and the GPS location and time of each photo.</li>
      <li><strong>Activity:</strong> Daily earn sessions, your ECOIN balance and history, streaks, referrals, badges and leaderboard position.</li>
      <li><strong>Device and advertising information:</strong> device type, operating system, app version, and your device’s advertising identifier (IDFA on iOS, Advertising ID on Android) where you allow it.</li>
      <li><strong>Notifications:</strong> a push-notification token, if you allow notifications.</li>
    </ul>

    <h2>How we use it</h2>
    <ul>
      <li>To run your account and ECO App’s features.</li>
      <li>To check tree evidence, including refusing duplicate photos and confirming follow-ups are taken where the tree was planted.</li>
      <li>To calculate rewards, streaks and leaderboards.</li>
      <li>To send reminders you have allowed, such as when a Daily earn session ends or your streak is at risk.</li>
      <li>To show ads that keep ECO free, and to prevent fraud and abuse.</li>
      <li>To answer support requests and improve the app.</li>
    </ul>

    <h2>Location</h2>
    <p>ECO uses your location only when you take a photo to prove a tree or a follow-up, to record where the tree is. We do not track your location in the background and we do not sell location data.</p>

    <h2>Camera and photos</h2>
    <p>The camera is used only when you tap the shutter to photograph a tree. Photos are stored securely and used to verify your actions.</p>

    <h2>Advertising</h2>
    <p>ECO shows ads through Google AdMob. On iPhone, we ask your permission through App Tracking Transparency before your advertising identifier is used for tracking; ECO works the same whichever you choose. Where the law requires it, such as in the EEA and UK, Google’s consent form asks for your choices first, and you can change them in Settings under Privacy choices for ads. Rewarded ads only unlock cosmetic profile badges; they never pay ECOIN.</p>

    <h2>Who we share it with</h2>
    <p>We do not sell your personal information. We share it only with service providers that run ECO for us:</p>
    <ul>
      <li>Supabase, for secure data storage and sign-in.</li>
      <li>Google AdMob, for advertising.</li>
      <li>OneSignal, for push notifications.</li>
      <li>Apple and Google, when you choose to sign in with them.</li>
      <li>Our email provider, to send sign-in and password-reset emails.</li>
    </ul>
    <p>We may also disclose information where the law requires it.</p>

    <h2>How long we keep it</h2>
    <p>We keep your information while your account is active. When you delete your account, we delete your personal information, except records we must keep by law.</p>

    <h2>Your choices and rights</h2>
    <ul>
      <li>Delete your account any time in the app (Settings, then Delete my account), or see <a href="/delete-account/">how to delete your account</a>.</li>
      <li>Turn off notifications, camera, location or ad tracking in your phone’s settings.</li>
      <li>Ask us to access or correct your information by emailing <a href="mailto:{EMAIL}">{EMAIL}</a>.</li>
    </ul>
    <p>We handle personal data in line with Kenya’s Data Protection Act, 2019, and other laws that apply to you.</p>

    <h2>Children</h2>
    <p>ECO App is not intended for children under 13, and we do not knowingly collect their personal information.</p>

    <h2>Changes</h2>
    <p>If we change this policy, we will update the date above and, for important changes, tell you in the app.</p>

    <h2>Contact</h2>
    <p>Grade AI Limited (trading as ECO), Kileleshwa, Nairobi, Kenya. Email: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
  </div>
</section>
"""

TERMS = f"""
<header class="page-head"><div class="wrap">
  <h1>Terms of service</h1>
  <p class="lede">Last updated {UPDATED}</p>
</div></header>
<section>
  <div class="wrap legal">
    <h2 style="margin-top:0">Accepting these terms</h2>
    <p>By downloading or using ECO App, you agree to these terms. If you do not agree, do not use the app. ECO App is operated by Grade AI Limited, trading as ECO.</p>

    <h2>The service</h2>
    <p>ECO App is a climate-action rewards app. You can prove trees you plant with a photo and location, take part in Daily earn sessions, keep a streak, and invite friends. Some activities require evidence, which we review before it counts.</p>

    <h2>ECOIN</h2>
    <ul>
      <li>ECOIN is an in-app reward. Today it has no cash value and cannot be withdrawn, sold or exchanged.</li>
      <li>Withdrawals may be offered in future only once ECO holds the required licence. Any change will be announced in the app first.</li>
      <li>ECOIN is not an investment product. ECO makes no promise about its price or value, and nothing in ECO App or on this website is financial advice.</li>
      <li>We may change earning rates and app rules, and may correct balances that result from errors or rule breaking.</li>
    </ul>

    <h2>Your responsibilities</h2>
    <ul>
      <li>Submit only real photos of real trees, taken by you, at the place they were planted.</li>
      <li>Keep one account per person, and keep your sign-in details secure.</li>
      <li>Do not use location spoofing, emulators, bots, scripts or other automation.</li>
      <li>Do not try to reverse engineer, disrupt or misuse the app or our servers.</li>
    </ul>
    <p>We may reject submissions, remove rewards, or suspend accounts that break these rules.</p>

    <h2>Ads</h2>
    <p>ECO App is free and shows ads. Rewarded ads unlock cosmetic badges only and do not change your earnings.</p>

    <h2>Disclaimer and liability</h2>
    <p>ECO App is provided “as is”, without warranties of any kind. We do not guarantee uninterrupted or error-free operation. To the maximum extent permitted by law, Grade AI Limited is not liable for indirect, incidental, special, consequential or punitive damages arising from your use of ECO App.</p>

    <h2>Ending your use</h2>
    <p>You can stop using ECO App and delete your account at any time. See <a href="/delete-account/">how to delete your account</a>.</p>

    <h2>Governing law</h2>
    <p>These terms are governed by the laws of the Republic of Kenya. Disputes will be resolved in the courts of Nairobi, Kenya.</p>

    <h2>Contact</h2>
    <p>Questions about these terms: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
  </div>
</section>
"""

NOTFOUND = """
<header class="page-head"><div class="wrap">
  <h1>This page has moved or does not exist</h1>
  <p class="lede">Try the <a href="/">home page</a>, or <a href="/support/">support</a>.</p>
</div></header>
"""


def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / "static", DIST)
    page("/", "ECO App: plant trees, prove it with your phone, earn rewards", "ECO App turns climate action into a daily habit: prove the trees you plant with your phone, earn every day with Daily earn, and keep a streak with friends. Free on iPhone and Android.", HOME, ld=[APP_LD])
    page("/eco-app/", "ECO App: free climate action and tree planting app", "ECO App is a free climate action app: prove trees with a photo and location, earn ECOIN with Daily earn, keep a streak and invite friends. iPhone and Android.", APP, ld=[APP_LD, faq_ld(APP_FAQ)])
    page("/ecoin/", "ECOIN: ECO’s reward for verified climate action", "ECOIN is ECO’s in-app reward for verified climate action. It has no cash value today, and ECO never promises a price.", ECOIN)
    page("/impact/", "Impact", "How ECO separates participation, evidence-backed actions, estimates and independently measured impact.", IMPACT)
    page("/about/", "About ECO", "ECO is built in Nairobi and operated by Grade AI Limited. We make climate action easy to start, possible to prove and worth keeping up.", ABOUT)
    page("/partners/", "Partner with ECO at AI for Good 2027", "ECO represents Kenya at the AI for Good Global Summit in Geneva, 21–24 June 2027. Partner tiers, budget and how it works.", PARTNERS)
    page("/partnerships/", "Partnerships", "Ways brands, funders, community groups and institutions can work with ECO.", PARTNERSHIPS + MAILTO_JS)
    page("/contact/", "Contact", "Contact ECO in Nairobi, Kenya.", CONTACT + MAILTO_JS)
    page("/support/", "ECO App support and FAQ", "Help with ECO App: Daily earn, streaks, proving trees, passwords and deleting your account.", SUPPORT, ld=[faq_ld(SUPPORT_FAQ)])
    page("/delete-account/", "Delete your account", "How to delete your ECO App account and data.", DELETE)
    page("/privacy-policy/", "Privacy policy", "How ECO App collects, uses and protects your personal information.", PRIVACY)
    page("/terms/", "Terms of service", "The terms for using ECO App and ECOIN.", TERMS)
    page("/404", "Page not found", "This page does not exist.", NOTFOUND)

    # Old addresses keep working.
    (DIST / "_redirects").write_text(
        "/privacy /privacy-policy/ 301\n/privacy-policy /privacy-policy/ 301\n/terms /terms/ 301\n"
        "/eco-app /eco-app/ 301\n/ecoin /ecoin/ 301\n/impact /impact/ 301\n/about /about/ 301\n"
        "/partners /partners/ 301\n/partnerships /partnerships/ 301\n/contact /contact/ 301\n"
        "/support /support/ 301\n/credits / 301\n/delete-account /delete-account/ 301\n"
    )
    (DIST / "_headers").write_text(
        "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n"
        "/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/site.css\n  Cache-Control: public, max-age=86400\n"
        "/app-ads.txt\n  Content-Type: text/plain; charset=utf-8\n"
    )
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
    urls = ["/", "/eco-app/", "/ecoin/", "/impact/", "/about/", "/partners/", "/partnerships/", "/contact/", "/support/", "/delete-account/", "/privacy-policy/", "/terms/"]
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{SITE}{u}</loc><lastmod>2026-12-29</lastmod></url>\n" for u in urls)
        + "</urlset>\n"
    )
    print("built", sum(1 for _ in DIST.rglob("*.html")), "pages into", DIST)


if __name__ == "__main__":
    main()
