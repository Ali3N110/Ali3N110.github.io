// One entry per dashboard. Used twice: by scripts/build.mjs to write index.html,
// and by assets/live.js in the browser to refresh the answers from each dashboard's own data files.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function day(iso, withYear = true) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}${withYear ? ' ' + y : ''}`;
}

export function num(v, digits = 1) {
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('missing number');
  const a = Math.abs(v);
  if (a >= 1e9) return (v / 1e9).toFixed(2) + 'B';
  if (a >= 1e8) return (v / 1e6).toFixed(0) + 'M';
  if (a >= 1e6) return (v / 1e6).toFixed(digits) + 'M';
  if (a >= 1e4) return (v / 1e3).toFixed(0) + 'K';
  return Math.round(v).toLocaleString('en-US');
}

const pct = v => {
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('missing percentage');
  return v.toFixed(0) + '%';
};

const change = v => {
  if (typeof v !== 'number' || !isFinite(v)) throw new Error('missing change');
  const a = Math.abs(v).toFixed(1);
  return a === '0.0' ? 'unchanged' : `${v > 0 ? 'up' : 'down'} ${a}%`;
};

const text = s => {
  if (typeof s !== 'string' || !s) throw new Error('missing text');
  return s;
};

const price = v => '$' + v.toFixed(2);

export const GROUPS = [
  { id: 'network', title: 'The network' },
  { id: 'protocols', title: 'Protocols' },
  { id: 'assets', title: 'Assets and prices' },
];

// files: read from /<repo>/data/. answer(f) gets them in the same order.
// Each answer returns { answer, detail, through }, or throws, and then the last written text stays.
export const PROJECTS = [
  {
    repo: 'avalanche-monitor', group: 'network', lead: true,
    name: 'Avalanche Monitor',
    question: 'How is Avalanche doing today?',
    about: 'C-Chain activity, AVAX burned, staking, L1s, DeFi and price on one page, with network upgrades marked on the charts.',
    files: ['kpis', 'meta'],
    answer: ([k, m]) => ({
      answer: `${num(k.tx_30d_avg.value)} transactions a day`,
      detail: `C-Chain average over 30 days, ${change(k.tx_30d_avg.change_pct)} on the 30 days before`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'avalanche-l1-dashboard', group: 'network',
    name: 'Avalanche L1s: launched vs used',
    question: 'Of all the L1s launched, how many are used?',
    about: 'Every L1 sorted by validators, transactions and daily senders. Chains with no public data are counted apart, never as zero.',
    files: ['summary'],
    answer: ([s]) => ({
      answer: `At least ${num(s.funnel.with_users)} of ${num(s.funnel.l1s)}`,
      detail: `${s.threshold} or more senders a day. ${num(s.funnel.l1s - s.funnel.with_validators)} have no active validator`,
      through: s.last_complete_day,
    }),
  },
  {
    repo: 'avalanche-helicon-dashboard', group: 'network',
    name: 'Helicon upgrade',
    question: 'What changed after the Helicon upgrade?',
    about: 'Staking terms, auto-renewal, the gas price floor and C-Chain fees before and after 22 September 2026.',
    files: ['data'],
    answer: ([d]) => ({
      answer: `${num(d.windows.fees.latest30.avg)} AVAX in fees a day`,
      detail: `C-Chain, latest 30 days. It was ${num(d.windows.fees.pre30.avg)} in the 30 days before the upgrade`,
      through: d.last_data_day.cchain,
    }),
  },
  {
    repo: 'avalanche-aave-v4-dashboard', group: 'protocols', lead: true,
    name: 'Aave V4 on Avalanche',
    question: 'Is the growth of Aave V4 broad adoption, or a few large wallets?',
    about: 'Every position rebuilt from contract events and compared with the contracts themselves. Growth, concentration, caps, health factors and price stress.',
    files: ['overview', 'meta'],
    answer: ([o, m]) => ({
      answer: text(o.verdict),
      detail: `The largest borrower holds ${pct(o.kpis.largest_debt_share.value)} of all debt`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'benqi-dashboard', group: 'protocols',
    name: 'BENQI',
    question: 'Is BENQI growing once the AVAX price is removed?',
    about: 'Liquid staking and lending since 2022, with every change split into price, net flows and rewards.',
    files: ['overview', 'meta'],
    answer: ([o, m]) => ({
      answer: text(o.verdict),
      detail: `${num(o.kpis.staked.value)} AVAX staked, ${change(o.kpis.staked.d30)} in 30 days`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'avant-protocol-dashboard', group: 'protocols',
    name: 'Avant Protocol',
    question: 'What backs avUSD, and who takes the first loss?',
    about: 'Backing, leverage, yield and a loss stress table, with the figures Avant reports kept apart from what can be read onchain.',
    files: ['overview', 'meta'],
    answer: ([o, m]) => ({
      answer: text(o.families.avUSD.verdict),
      detail: `${num(o.families.avUSD.kpis.supply.value)} avUSD in supply, ${change(o.families.avUSD.kpis.supply.d30)} in 30 days`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'pharaoh-exchange-dashboard', group: 'protocols',
    name: 'Pharaoh Exchange',
    question: 'How much of Avalanche trading runs through Pharaoh?',
    about: 'Volume, liquidity, fees and traders, plus PHAR supply and burns decoded from raw logs.',
    files: ['kpis', 'meta'],
    answer: ([k, m]) => ({
      answer: `${pct(k.share_30d.value)} of Avalanche DEX volume`,
      detail: `$${num(k.volume_30d.value)} traded in 30 days, ${change(k.volume_30d.change_pct)} on the 30 days before`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'ethena-pay-avalanche-dashboard', group: 'protocols',
    name: 'Ethena Pay on Avalanche',
    question: 'Is Ethena Pay used as money, or as a place to park USDe?',
    about: 'Balances, card spending and retention for every account, rebuilt daily from C-Chain transfers.',
    files: ['summary'],
    answer: ([s]) => ({
      answer: text(s.headline),
      detail: `$${num(s.kpis.balance.value)} in balances, ${pct(s.kpis.parked_money.value)} of it in accounts that sit still`,
      through: s.last_complete_day,
    }),
  },
  {
    repo: 'avalanche-rwa-dashboard', group: 'assets',
    name: 'Tokenized assets',
    question: 'Is the market for tokenized funds on Avalanche growing?',
    about: 'Funds, credit and stocks whose contracts were verified with the issuer. Real issuance is separated from price moves.',
    files: ['kpis', 'meta'],
    answer: ([k, m]) => ({
      answer: `$${num(k.value.value)}, ${change(k.value.d30)} in 30 days`,
      detail: `${num(k.assets.value)} verified assets, ${num(k.holders.value)} holding addresses`,
      through: m.last_complete_day,
    }),
  },
  {
    repo: 'crypto-time-machine', group: 'assets',
    name: 'Crypto Time Machine',
    question: 'What did a coin cost on this day, every year?',
    about: 'Turn the wheel to any calendar day and see 228 coins at the UTC close, in every year they traded.',
    files: ['coins/avax', 'health'],
    answer: ([c, h]) => {
      const last = h.last_close, year = Number(last.slice(0, 4));
      const at = y => c.p[Math.round((Date.parse(y + last.slice(4)) - Date.parse(c.start)) / 864e5)];
      const [now, before] = [at(year), at(year - 1)];
      if (!now || !before) throw new Error('missing close');
      return {
        answer: `AVAX closed at ${price(now)} on ${day(last, false)}`,
        detail: `Same day in ${year - 1}: ${price(before)}`,
        through: last,
      };
    },
  },
];

// Result of the last run. Helicon has no health file: it writes data only when its checks pass.
export async function lastRun(p, read) {
  if (p.repo === 'avalanche-helicon-dashboard') {
    const d = await read(p.repo, 'data');
    return { ok: true, at: d.generated_at };
  }
  const h = await read(p.repo, 'health');
  return { ok: h.status === 'ok', at: h.last_success };
}

export function stamp(iso) {
  return `${day(iso)}, ${iso.slice(11, 16)}`;
}

// The panel at the top: Avalanche Monitor, 60 daily bars and four figures.
// It throws when the bars and the published averages disagree, so the two can never tell different stories.
export function monitor([k, m, c]) {
  const end = c.dates.indexOf(m.last_complete_day) + 1;
  const dates = c.dates.slice(end - 60, end), tx = c.tx.slice(end - 60, end);
  if (end < 60 || tx.length !== 60 || tx.some(v => !(v > 0))) throw new Error('missing days');
  if (Date.parse(dates[59]) - Date.parse(dates[0]) !== 59 * 864e5) throw new Error('gap in the days');
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  const before = mean(tx.slice(0, 30)), now = mean(tx.slice(30));
  const t = k.tx_30d_avg;
  if (Math.abs(now / t.value - 1) > .005 || Math.abs(before / t.prev - 1) > .005) throw new Error('bars do not match the average');
  const top = Math.max(...tx);
  const stat = (label, x, unit = '') => ({ label, value: unit + num(x.value), change: change(x.change_pct) });
  return {
    tx: num(t.value), change: change(t.change_pct), before: num(t.prev),
    from: day(dates[0], false), through: day(dates[59]),
    bars: tx.map((v, i) => {
      const h = +(v / top * 120).toFixed(1);
      return `<rect class="${i < 30 ? 'b' : 'n'}" x="${i * 8 + 1}" y="${+(120 - h).toFixed(1)}" width="6" height="${h}"/>`;
    }).join(''),
    stats: [
      stat('AVAX burned, 30 days', k.burn_30d),
      stat('AVAX staked', k.stake),
      stat('DeFi TVL', k.tvl, '$'),
      stat('Stablecoin supply', k.stables, '$'),
    ],
  };
}
