// Writes index.html and sitemap.xml from assets/projects.js and the live data files.
// Usage: node scripts/build.mjs   (Node 20+, no packages)
// Any missing file or field stops the build, so the page is never written with a hole in it.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { GROUPS, PROJECTS, lastRun, monitor, day, stamp } from '../assets/projects.js';
import { FACTS, ROLES, LISTS, DUNE } from '../assets/profile.js';

const SITE = 'https://ali3n110.github.io/';
const ROOT = new URL('../', import.meta.url);
const cache = new Map();
const read = (repo, file) => {
  const url = `${SITE}${repo}/data/${file}.json`;
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => {
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r.json();
  }));
  return cache.get(url);
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const data = await Promise.all(PROJECTS.map(async p => {
  for (const w of [640, 1280]) {
    if (!existsSync(new URL(`assets/shots/${p.repo}-${w}.webp`, ROOT))) throw new Error(`no screenshot for ${p.repo}`);
  }
  return { ...p, a: p.answer(await Promise.all(p.files.map(f => read(p.repo, f)))), run: await lastRun(p, read) };
}));
const top = monitor(await Promise.all(['kpis', 'meta', 'cchain'].map(f => read('avalanche-monitor', f))));

const code = p => `https://github.com/Ali3N110/${p.repo}`;

const card = p => `
      <article class="card${p.lead ? ' lead' : ''}" id="${p.repo}">
        <a class="shot" href="/${p.repo}/" tabindex="-1" aria-hidden="true"><img src="assets/shots/${p.repo}-1280.webp" srcset="assets/shots/${p.repo}-640.webp 640w, assets/shots/${p.repo}-1280.webp 1280w" sizes="${p.lead ? '(max-width: 900px) 92vw, 700px' : '(max-width: 720px) 92vw, 570px'}" width="1280" height="800" alt="" loading="lazy" decoding="async"></a>
        <div class="body">
          <p class="name">${esc(p.name)}</p>
          <h4><a href="/${p.repo}/">${esc(p.question)}</a></h4>
          <div class="now">
            <p class="answer" data-f="answer">${esc(p.a.answer)}</p>
            <p class="detail" data-f="detail">${esc(p.a.detail)}</p>
          </div>
          <p class="about">${esc(p.about)}</p>
          <p class="meta"><a href="/${p.repo}/" aria-label="Open dashboard: ${esc(p.name)}">Open dashboard</a><a href="${code(p)}" aria-label="Source code: ${esc(p.name)}">Source code</a><span>Data through <span data-f="through">${day(p.a.through)}</span></span></p>
        </div>
      </article>`;

const group = g => `
    <section class="group" aria-labelledby="g-${g.id}">
      <h3 id="g-${g.id}">${esc(g.title)}</h3>
      <div class="cards">${data.filter(p => p.group === g.id).map(card).join('')}
      </div>
    </section>`;

const row = p => `
          <tr id="run-${p.repo}" data-state="${p.run.ok ? 'ok' : 'warn'}"><th scope="row"><a href="/${p.repo}/">${esc(p.name)}</a></th><td data-f="through">${day(p.a.through)}</td><td class="at" data-f="at">${stamp(p.run.at)}</td><td class="result"><span data-f="result">${p.run.ok ? 'Passed' : 'Showing last good data'}</span></td></tr>`;

// A content hash in the address, so a browser never pairs a new page with an old cached file.
const asset = f => `assets/${f}?v=${createHash('sha256').update(readFileSync(new URL(`assets/${f}`, ROOT), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8)}`;
const title = 'Ali3N: onchain data analyst, Avalanche and DeFi';
const description = 'Onchain data analyst with 5+ years in DeFi and 700+ dashboards shipped. Ranked #1 among Avalanche ambassadors in Flipside\'s analyst program.';
const ld = {
  '@context': 'https://schema.org', '@type': 'ProfilePage', url: SITE,
  mainEntity: { '@type': 'Person', name: 'Ali3N', url: SITE, jobTitle: 'Onchain data analyst', memberOf: { '@type': 'Organization', name: 'Avalanche Team1', url: 'https://www.team1.network/' }, sameAs: ['https://x.com/0x_Ali3N', 'https://github.com/Ali3N110', DUNE.url] },
};

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f7f4f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e0d10" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}assets/og.png?v=3">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Ali3N, onchain data analyst for Avalanche and DeFi">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:creator" content="@0x_Ali3N">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${asset('style.css')}">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script type="importmap">{"imports":{"./assets/projects.js":"./${asset('projects.js')}"}}</script>
<script type="module" src="${asset('live.js')}"></script>
</head>
<body>
<!-- Written by scripts/build.mjs. Edit assets/projects.js or the script, not this file. -->
<a class="skip" href="#work">Skip to the work</a>
<header class="top wrap">
  <a class="logo" href="/">Ali3N</a>
  <nav aria-label="Main">
    <a href="#work">Work</a>
    <a href="#experience">Experience</a>
    <a href="#method">Method</a>
    <a href="#contact">Contact</a>
  </nav>
</header>
<main>
  <section class="hero wrap">
    <div class="intro">
      <h1>I turn onchain data into answers that protocol teams can act on</h1>
      <p class="sub">I am Ali3N, an onchain data analyst with more than five years in DeFi and over 700 dashboards behind me. I currently work with <a href="https://www.team1.network/">Team1</a>, the global Avalanche community, as an ecosystem analyst.</p>
      <p class="actions"><a class="btn" href="#work">See recent work</a><a class="btn quiet" href="https://x.com/0x_Ali3N">Follow on X</a></p>
    </div>
    <figure id="monitor">
      <figcaption>
        <p class="q">How is Avalanche doing today?</p>
        <p class="big"><span data-f="tx">${top.tx}</span> transactions a day</p>
        <p class="q">C-Chain average over 30 days, <span data-f="change">${top.change}</span> on the 30 days before</p>
      </figcaption>
      <svg viewBox="0 0 480 120" preserveAspectRatio="none" aria-hidden="true">${top.bars}</svg>
      <p class="axis"><span data-f="from">${top.from}</span><span data-f="through">${top.through}</span></p>
      <ul class="key"><li><i class="b" aria-hidden="true"></i>30 days before <b data-f="before">${top.before}</b></li><li><i class="n" aria-hidden="true"></i>Last 30 days <b data-f="tx2">${top.tx}</b></li></ul>
      <dl>${top.stats.map((s, i) => `<div><dt>${esc(s.label)}</dt><dd><b data-f="v${i}">${s.value}</b> <span data-f="c${i}">${s.change}</span></dd></div>`).join('')}</dl>
      <p class="src">Changes are against 30 days earlier. <a href="/avalanche-monitor/">Open Avalanche Monitor</a></p>
    </figure>
  </section>

  <section class="facts wrap" aria-label="Track record">
    <dl>${FACTS.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
  </section>

  <section class="work wrap" id="work">
    <div class="head">
      <h2>Recent work, running live</h2>
      <p>A selection of my newest dashboards, refreshed daily. The answers are live, the screenshots are from 27 December 2026.</p>
    </div>${GROUPS.map(group).join('')}
    <section class="earlier" aria-labelledby="earlier">
      <h3 id="earlier">Earlier work</h3>
      <div>
        <p>Most of my dashboards were built on Flipside and went offline when the platform shut down. My <a href="${DUNE.url}">Dune profile</a> still holds ${DUNE.dashboards} dashboards and ${DUNE.queries} queries that anyone can open.</p>
        <ul>${DUNE.picks.map(([n, u]) => `<li><a href="${u}">${esc(n)}</a></li>`).join('')}</ul>
      </div>
    </section>
  </section>

  <section class="experience" id="experience">
    <div class="wrap split">
      <div>
        <h2>Experience</h2>
        <ol class="roles">${ROLES.map(r => `
          <li><p class="when">${esc(r.when)}</p><div><h3>${esc(r.role)}, ${esc(r.org)}</h3><p>${esc(r.what)}</p></div></li>`).join('')}
        </ol>
      </div>
      <div class="lists">${LISTS.map(([h, xs]) => `
        <h3>${esc(h)}</h3>
        <p>${xs.map(esc).join(', ')}</p>`).join('')}
      </div>
    </div>
  </section>

  <section class="method" id="method">
    <div class="wrap split">
      <div class="rules">
        <h2>How the numbers are made</h2>
        <dl>
          <dt>Read from the source</dt>
          <dd>Contracts, event logs and public Avalanche APIs come first. Days are UTC, and an unfinished day is left out.</dd>
          <dt>Check before publishing</dt>
          <dd>Main figures are compared with a second source or a second calculation wherever one exists.</dd>
          <dt>Keep the last good data</dt>
          <dd>If a required check fails, nothing new is published and the page stays on the last data that passed.</dd>
          <dt>Say what is not known</dt>
          <dd>Missing data is never shown as zero. Each project lists its limits next to its method.</dd>
        </dl>
        <p class="stack">Built with Python, GitHub Actions and static pages. No backend and no keys in the browser. You can read <a href="https://github.com/Ali3N110/avalanche-monitor/blob/main/data/validation.json">the check results</a> behind Avalanche Monitor as an example.</p>
      </div>
      <div class="runs">
        <h3>Last run of the live dashboards</h3>
        <table>
          <thead><tr><th scope="col">Dashboard</th><th scope="col">Data through</th><th scope="col" class="at">Published, UTC</th><th scope="col">Checks</th></tr></thead>
          <tbody>${data.map(row).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="contact wrap" id="contact">
    <h2>Have a question the chain can answer?</h2>
    <p>Send it to me on X. The same goes for corrections: if a number looks wrong, tell me which one.</p>
    <ul>
      <li><a href="https://x.com/0x_Ali3N"><span>X</span>@0x_Ali3N</a></li>
      <li><a href="${DUNE.url}"><span>Dune</span>alik110</a></li>
      <li><a href="https://github.com/Ali3N110"><span>GitHub</span>Ali3N110</a></li>
      <li><a href="https://hobrista.com"><span>Website</span>hobrista.com</a></li>
    </ul>
  </section>
</main>
<footer class="wrap">
  <p>The dashboards are my own work and do not speak for Team1, Ava Labs, the Avalanche Foundation or the protocols covered. Nothing here is financial advice.</p>
</footer>
</body>
</html>
`;

if (/[\u2013\u2014]|undefined|NaN/.test(html)) throw new Error('dash or missing value in the page');
writeFileSync(new URL('index.html', ROOT), html);
writeFileSync(new URL('sitemap.xml', ROOT), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[SITE, ...data.map(p => `${SITE}${p.repo}/`)].map(u => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`);
for (const p of data) console.log(`${p.repo}: ${p.a.answer} | ${p.a.detail} | ${p.a.through}`);
