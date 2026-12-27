// Refreshes the answers on the page from the data files of each dashboard (same origin, no keys).
// If a file cannot be read, the text written at build time stays, with its own date.
import { PROJECTS, lastRun, l1States, day, stamp } from './projects.js';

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

async function refreshGrid() {
  const fig = document.getElementById('l1');
  try {
    const g = l1States(await read('avalanche-l1-dashboard', 'summary'));
    put(fig, 'total', String(g.total));
    put(fig, 'used', String(g.used));
    put(fig, 'through', day(g.through));
    const kinds = g.states.flatMap(s => Array(s.n).fill(s.k));
    const box = fig.querySelector('.cells');
    if ([...box.children].map(c => c.className).join() !== kinds.join()) {
      box.replaceChildren(...kinds.map(k => Object.assign(document.createElement('i'), { className: k })));
    }
    for (const s of g.states) put(fig, 'n-' + s.k, String(s.n));
  } catch (e) { console.warn('l1 grid', e.message); }
}

// Off GitHub Pages (a local file, a fork) the data files are not there, so keep the built text.
refreshGrid();
PROJECTS.forEach(refresh);
