// Refreshes the answers on the page from the data files of each dashboard (same origin, no keys).
// If a file cannot be read, the text written at build time stays, with its own date.
import { PROJECTS, lastRun, monitor, day, stamp } from './projects.js';

const cache = new Map();
const read = (repo, file) => {
  const url = `/${repo}/data/${file}.json`;
  if (!cache.has(url)) {
    cache.set(url, fetch(url, { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json();
    }));
  }
  return cache.get(url);
};

const put = (root, key, value) => {
  const el = root && root.querySelector(`[data-f="${key}"]`);
  if (el && el.textContent !== value) el.textContent = value;
};

async function refresh(p) {
  const card = document.getElementById(p.repo);
  const row = document.getElementById('run-' + p.repo);
  try {
    const a = p.answer(await Promise.all(p.files.map(f => read(p.repo, f))));
    put(card, 'answer', a.answer);
    put(card, 'detail', a.detail);
    put(card, 'through', day(a.through));
    put(row, 'through', day(a.through));
  } catch (e) { console.warn(p.repo, e.message); }
  try {
    const r = await lastRun(p, read);
    // The daily jobs can start hours late, so a run counts as late after three days.
    const late = Date.now() - Date.parse(r.at) > 3 * 864e5;
    put(row, 'at', stamp(r.at));
    put(row, 'result', !r.ok ? 'Showing last good data' : late ? 'Late' : 'Passed');
    row.dataset.state = r.ok && !late ? 'ok' : 'warn';
  } catch (e) { console.warn(p.repo, e.message); }
}

async function refreshPanel() {
  const fig = document.getElementById('monitor');
  try {
    const d = monitor(await Promise.all(['kpis', 'meta', 'cchain'].map(f => read('avalanche-monitor', f))));
    for (const key of ['tx', 'change', 'before', 'from', 'through']) put(fig, key, d[key]);
    put(fig, 'tx2', d.tx);
    fig.querySelector('svg').innerHTML = d.bars;
    d.stats.forEach((s, i) => { put(fig, 'v' + i, s.value); put(fig, 'c' + i, s.change); });
  } catch (e) { console.warn('panel', e.message); }
}

// Off GitHub Pages (a local file, a fork) the data files are not there, so keep the built text.
refreshPanel();
PROJECTS.forEach(refresh);
