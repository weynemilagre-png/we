'use strict';
// ───────────────────────── Utilitários ─────────────────────────
const DAY0 = Date.UTC(2026, 11, 20); // dia 0 = domingo, 20 de Dezembro de 2026
const MES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MES3 = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const DSEM = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const DSEM3 = ['dom','seg','ter','qua','qui','sex','sáb'];

const D = {
  d(n) { return new Date(DAY0 + n * 864e5); },
  ymd(n) { const d = D.d(n); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; },
  of(y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - DAY0) / 864e5); },
  wd(n) { return D.d(n).getUTCDay(); },
  y(n) { return D.d(n).getUTCFullYear(); },
  m(n) { return D.d(n).getUTCMonth() + 1; },
  dd(n) { return D.d(n).getUTCDate(); },
  long(n) { const [y, m, d] = D.ymd(n); return `${DSEM[D.wd(n)]}, ${d} de ${MES[m - 1]} de ${y}`; },
  mid(n) { const [, m, d] = D.ymd(n); return `${DSEM[D.wd(n)].replace('-feira', '')}, ${d} de ${MES[m - 1]}`; },
  short(n) { const [, m, d] = D.ymd(n); return `${d} ${MES3[m - 1]}`; },
  shortY(n) { const [y, m, d] = D.ymd(n); return `${d} ${MES3[m - 1]} ${y}`; },
  season(n) { const [y, m] = D.ymd(n); return m >= 7 ? y : y - 1; },      // época Jul–Jun
  seasonLabel(y) { return `${y}/${String((y + 1) % 100).padStart(2, '0')}`; },
  ageAt(n, birth) { const [y, m, d] = D.ymd(n); const [by, bm, bd] = birth; let a = y - by; if (m < bm || (m === bm && d < bd)) a--; return a; },
  ageF(n, birth) { return (DAY0 + n * 864e5 - Date.UTC(birth[0], birth[1] - 1, birth[2])) / (365.25 * 864e5); },
};

// Gerador aleatório com semente, guardado no estado: a mesma carreira repete-se sempre igual.
let S = null;
function rnd() {
  let t = (S.rng = (S.rng + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + rnd() * (b - a);
const ri = (a, b) => Math.floor(rr(a, b + 1));
const chance = p => rnd() < p;
const pick = a => a[Math.floor(rnd() * a.length)];
function gauss(m = 0, s = 1) { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return m + s * (u - 3) * 1.414; }
function wpick(items, wf) { let t = 0; const w = items.map(x => { const v = Math.max(0, wf(x)); t += v; return v; }); if (t <= 0) return null; let r = rnd() * t; for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function poisson(l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
// Aleatório determinístico por chave (não gasta a semente da carreira)
function hrnd(key) { let h = 2166136261; const s = String(key); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
const hpick = (key, a) => a[Math.floor(hrnd(key) * a.length)];

const clamp = (v, a = 0, b = 100) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sig = x => 1 / (1 + Math.exp(-x));
const sum = a => a.reduce((x, y) => x + y, 0);
const avg = a => a.length ? sum(a) / a.length : 0;
const round1 = v => Math.round(v * 10) / 10;

function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
function dec(n, c = 1) { return n.toFixed(c).replace('.', ','); }
function eur(n) { const a = Math.abs(n), s = n < 0 ? '−' : ''; if (a >= 1e6) return `${s}${dec(a / 1e6, a >= 1e7 ? 0 : 1)}\u00a0M€`; return `${s}${fmt(a)}\u00a0€`; }
function sgn(n, c = 0) { const v = c ? dec(Math.abs(n), c) : Math.round(Math.abs(n)); return (n < 0 ? '−' : '+') + v; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const listPt = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
