'use strict';
// ───────────────────────── Mundo: campeonatos, calendário, Europa, selecções, estrelas ─────────────────────────
const strOf = i => S.w.st[i];
const clubLg = i => S.w.lg[i];
const lgTeams = id => S.w.teams[id];
const lgAvg = id => avg(lgTeams(id).map(strOf));

const SPLIT = { PT3: { half: 10 }, J1S: { mate: 'J1N' }, J1N: { mate: 'J1S' } };
const YOUTH = new Set(['J1S', 'J1N', 'J2S', 'J2N', 'J3', 'J4', 'J5']);

function initWorld() {
  const w = S.w = { sy: 2026, st: CLUBS.map(c => c.s0 + rr(-.6, .6)), lg: CLUBS.map(c => c.lg0), teams: {}, c: {}, cn: {}, champs: {}, stars: [], eu: {}, nt: {}, ntl: null, cups: {}, tr: [] };
  for (const id in LG) w.teams[id] = LG[id].base.slice();
  startComps(true); initStars(); initEurope(true); initNT();
  // Tabelas de partida nas provas já em curso
  for (const cid in w.c) seedTable(cid);
  for (const s of w.stars) seedStar(s);
  const O1 = tableOrder(w.c.PT1).map(cBase); news(`${O1[0]} vira o ano na frente do campeonato português, com ${O1[1]} e ${O1[2]} atrás.`, 2);
  news('Moçambique decide em Março o apuramento para o CAN 2027: sete pontos e dois jogos por disputar.', 2, 'selecção');
  news('Harry Kane ganhou a Bola de Ouro de 2026, à frente de Mbappé e Lamine Yamal.', 1, 'prémios');
}

// ── Calendário das provas ──
function sat(y, m, d) { let n = D.of(y, m, d); while (D.wd(n) !== 6) n++; return n; }
const FIFAB = y => [sat(y, 9, 25), sat(y, 9, 25) + 7, sat(y, 11, 12), sat(y + 1, 3, 25)];
const euDates = y => ({ lp: [D.of(y, 9, 16), D.of(y, 10, 14), D.of(y, 10, 21), D.of(y, 11, 4), D.of(y, 11, 25), D.of(y, 12, 9), D.of(y + 1, 1, 20), D.of(y + 1, 1, 27)].map(toWed), po: [D.of(y + 1, 2, 17), D.of(y + 1, 2, 24)].map(toWed), r16: [D.of(y + 1, 3, 10), D.of(y + 1, 3, 17)].map(toWed), qf: [D.of(y + 1, 4, 7), D.of(y + 1, 4, 14)].map(toWed), sf: [D.of(y + 1, 4, 28), D.of(y + 1, 5, 5)].map(toWed), f: [sat(y + 1, 5, 28)] });
function toWed(n) { while (D.wd(n) !== 3) n++; return n; }
const _cup = {}; function cupDates(y) { return _cup[y] || (_cup[y] = [D.of(y, 10, 29), D.of(y, 12, 17), D.of(y + 1, 1, 14), D.of(y + 1, 2, 11), D.of(y + 1, 3, 4), D.of(y + 1, 4, 22)].map(n => { while (D.wd(n) !== 4) n++; return n; }).concat([sat(y + 1, 5, 21) + 1])); }

const _dt = {};
function compDates(c) {
  const n = c.n, key = c.y + ':' + c.s + ':' + n + ':' + (YOUTH.has(c.l) ? 1 : 0) + ':' + c.l.slice(0, 2);
  if (_dt[key]) return _dt[key];
  const y = c.y, youth = YOUTH.has(c.l), low = youth || c.l === 'PT5' || c.l === 'PT4'; let a, b;
  if (c.s === 2) { a = sat(y + 1, 2, 4); b = sat(y + 1, 5, 22); }
  else if (c.two) { a = sat(y, 8, 8); b = sat(y + 1, 1, 23); }
  else if (low) { a = sat(y, 9, 12); b = sat(y + 1, 5, 28); }
  else { a = sat(y, 8, 8); b = sat(y + 1, 5, 15); }
  const bl = new Set(low ? [] : FIFAB(y)); const xm = [sat(y, 12, 24)]; if (youth) xm.push(sat(y, 12, 24) + 7); xm.forEach(v => bl.add(v));
  let out = []; for (let d = a; d <= b; d += 7) if (!bl.has(d)) out.push(d);
  if (out.length > n) { // folgas espalhadas
    const ex = out.length - n; const drop = new Set(); for (let i = 0; i < ex; i++) drop.add(Math.floor((i + .5) * out.length / ex)); out = out.filter((_, i) => !drop.has(i)).slice(0, n);
  } else if (out.length < n) {
    const eu = euDates(y); const used = new Set([...eu.lp, ...eu.po, ...eu.r16, ...eu.qf, ...eu.sf]); const mid = [];
    for (let d = a + 11; d < b - 5; d += 7) if (!used.has(d) && !bl.has(d + 3) && !bl.has(d - 4)) mid.push(d);
    const need = n - out.length; for (let i = 0; i < need; i++) out.push(mid[Math.floor((i + .5) * mid.length / need)] ?? (b - 3 - i * 7)); out = [...new Set(out)].sort((p, q) => p - q);
  }
  return (_dt[key] = out);
}
function compPlayDate(c, r) { const d = compDates(c)[r]; if (d == null) return null; if (D.wd(d) !== 6 || YOUTH.has(c.l)) return d; return d + (hrnd(c.id + c.y + r) < .5 ? 1 : 0); }

// ── Jornadas: método do círculo, determinístico ──
const _fx = {};
function fixtures(c) {
  const key = c.id + c.y; if (_fx[key] && _fx[key].t === c.t.join()) return _fx[key].f;
  const ids = c.t.slice().sort((a, b) => hrnd(key + a) - hrnd(key + b)); const n = ids.length; const R = []; const arr = ids.slice();
  for (let r = 0; r < n - 1; r++) { const ms = []; for (let i = 0; i < n / 2; i++) { const h = arr[i], a = arr[n - 1 - i]; ms.push((r + i) % 2 ? [a, h] : [h, a]); } R.push(ms); arr.splice(1, 0, arr.pop()); }
  let all = []; for (let l = 0; l < c.legs; l++) all = all.concat(l % 2 ? R.map(ms => ms.map(([h, a]) => [a, h])) : R);
  _fx[key] = { t: c.t.join(), f: all }; return all;
}
function mkComp(id, l, teams, legs, s, two) { const tab = {}; for (const t of teams) tab[t] = [0, 0, 0, 0, 0, 0]; return { id, l, t: teams, tab, r: 0, legs, s, two: two ? 1 : 0, y: S.w.sy, n: (teams.length - 1) * legs }; }
function startComps() {
  const w = S.w; w.c = {};
  for (const id in LG) {
    const t = w.teams[id];
    if (id === 'PT3') { w.c['PT3.A'] = mkComp('PT3.A', id, t.slice(0, 10), 2, 1, 1); w.c['PT3.B'] = mkComp('PT3.B', id, t.slice(10), 2, 1, 1); }
    else if (SPLIT[id]) w.c[id] = mkComp(id, id, t, 2, 1, 1);
    else w.c[id] = mkComp(id, id, t, t.length <= 12 && !YOUTH.has(id) ? 3 : 2, 1, 0);
  }
}
function tableOrder(c) { return c.t.slice().sort((a, b) => { const x = c.tab[a], y = c.tab[b]; return (y[1] * 3 + y[2]) - (x[1] * 3 + x[2]) || (y[4] - y[5]) - (x[4] - x[5]) || y[4] - x[4] || strOf(b) - strOf(a); }); }
const pts = t => t[1] * 3 + t[2];
const compName = cid => { const c = S.w.c[cid]; if (!c) return cid; const n = LG[c.l].n; const q = cid.split('.')[1]; return q === 'S' ? n + ', fase de subida' : q === 'C' ? 'Nacional Sub-19, apuramento de campeão' : q === 'M' ? n + ', manutenção' : q === 'MA' || q === 'MB' ? n + ', permanência' : q ? `${n}, série ${q}` : n; };
function compOfClub(i) { for (const id in S.w.c) { const c = S.w.c[id]; if (c.t.includes(i) && !c.done) return c; } for (const id in S.w.c) if (S.w.c[id].t.includes(i)) return S.w.c[id]; return null; }

const REAL15 = { // Sub-19 Sul após 15 jornadas
  'Sporting': [15, 9, 5, 1, 27, 12], 'Benfica': [15, 7, 4, 4, 29, 16], 'Santa Clara': [14, 7, 3, 4, 27, 18], 'Torreense': [15, 7, 3, 5, 25, 26], 'Oriental': [15, 5, 4, 6, 14, 17], 'Casa Pia': [15, 5, 4, 6, 17, 15], 'Mafra': [15, 5, 3, 7, 15, 28], 'União de Leiria': [14, 4, 4, 6, 16, 23], 'Alverca': [15, 4, 3, 8, 21, 24], 'Farense': [15, 3, 3, 9, 18, 30] };
function seedTable(cid) {
  const c = S.w.c[cid]; const ds = compDates(c); let r = 0; while (r < ds.length && ds[r] < 0) r++; c.r = r; if (!r) return;
  if (cid === 'J1S') { for (const t of c.t) c.tab[t] = REAL15[CLUBS[t].b].slice(); return; }
  const n = c.t.length, top = c.l === 'PT1' ? 2.78 : 2.4;
  c.t.forEach((t, i) => {
    const q = i / (n - 1); let p = Math.round(r * (top - (top - .62) * Math.pow(q, .82)) + rr(-1.4, 1.4)); p = clamp(p, 1, r * 3);
    let d = Math.round(r * rr(.16, .28)); while ((p - d) % 3) d++; let wv = (p - d) / 3; while (wv + d > r) { if (d >= 3) { d -= 3; wv++; } else { wv = Math.max(0, wv - 1); } } if (wv < 0) { wv = 0; d = p; }
    const l = r - wv - d; const gf = Math.max(wv, Math.round(r * lerp(2.1, .85, q) + rr(-2, 2))), ga = Math.max(l, Math.round(r * lerp(.75, 1.9, q) + rr(-2, 2))); c.tab[t] = [r, wv, d, l, gf, ga];
  });
}

// ── Simulação de jogos do mundo ──
function simScore(a, b, neutral, youth) {
  const x = (strOf(a) - strOf(b)) / 22, base = youth ? 1.5 : 1.3;
  return [poisson(base * Math.exp(x) * (neutral ? 1 : 1.13)), poisson(base * Math.exp(-x) * (neutral ? 1 : .88))];
}
function applyRes(tab, h, a, gh, ga) { const x = tab[h], y = tab[a]; if (!x || !y) return; x[0]++; y[0]++; x[4] += gh; x[5] += ga; y[4] += ga; y[5] += gh; if (gh > ga) { x[1]++; y[3]++; } else if (gh < ga) { y[1]++; x[3]++; } else { x[2]++; y[2]++; } }
function playRound(c, skipClub, res) {
  const ms = fixtures(c)[c.r]; if (!ms) return; const youth = YOUTH.has(c.l);
  for (const [h, a] of ms) { let sc; if (skipClub != null && (h === skipClub || a === skipClub) && res) sc = res; else sc = simScore(h, a, false, youth); applyRes(c.tab, h, a, sc[0], sc[1]); starMatch(h, sc[0], sc[1], 'L'); starMatch(a, sc[1], sc[0], 'L'); }
  c.r++; if (c.r >= c.n) stageEnd(c);
}
function stageEnd(c) {
  c.done = 1; const w = S.w;
  if (c.s === 1 && c.l === 'PT3') { const A = w.c['PT3.A'], B = w.c['PT3.B']; if (A.done && B.done && !w.c['PT3.S']) { const a = tableOrder(A), b = tableOrder(B); w.c['PT3.S'] = mkComp('PT3.S', 'PT3', [...a.slice(0, 4), ...b.slice(0, 4)], 2, 2); w.c['PT3.MA'] = mkComp('PT3.MA', 'PT3', a.slice(4), 2, 2); w.c['PT3.MB'] = mkComp('PT3.MB', 'PT3', b.slice(4), 2, 2); } }
  if (c.s === 1 && SPLIT[c.l]?.mate) { const A = w.c.J1S, B = w.c.J1N; if (A.done && B.done && !w.c['J1.C']) { const a = tableOrder(A), b = tableOrder(B); w.c['J1.C'] = mkComp('J1.C', 'J1S', [...a.slice(0, 4), ...b.slice(0, 4)], 2, 2); w.c['J1S.M'] = mkComp('J1S.M', 'J1S', a.slice(4), 2, 2); w.c['J1N.M'] = mkComp('J1N.M', 'J1N', b.slice(4), 2, 2); } }
}
// Próximo jogo do clube do jogador
function leagueMatchOn(n, club) {
  for (const id in S.w.c) { const c = S.w.c[id]; if (c.done || !c.t.includes(club)) continue; if (compPlayDate(c, c.r) !== n) continue; const m = fixtures(c)[c.r].find(x => x.includes(club)); return { t: 'L', cid: id, h: m[0], a: m[1], rd: c.r + 1 }; }
  return null;
}
function nextLeagueMatch(club, from = S.day) {
  for (const id in S.w.c) { const c = S.w.c[id]; if (c.done || !c.t.includes(club)) continue; for (let r = c.r; r < c.n; r++) { const d = compPlayDate(c, r); if (d >= from) { const m = fixtures(c)[r].find(x => x.includes(club)); return { t: 'L', cid: id, h: m[0], a: m[1], rd: r + 1, d }; } } }
  return null;
}
function worldDay(skipClub, skipRes) {
  const n = S.day;
  for (const id of Object.keys(S.w.c)) { const c = S.w.c[id]; if (!c.done && compPlayDate(c, c.r) === n) playRound(c, skipClub, skipClub != null && c.t.includes(skipClub) ? skipRes : null); }
  euroDay(n, skipClub, skipRes);
}

// ── Estrelas ──
const GRATE = { PL: .5, ED: .33, EE: .33, MO: .25, MC: .11, MD: .05, DC: .05, LD: .04, LE: .04, GR: 0 }, ARATE = { PL: .17, ED: .28, EE: .27, MO: .3, MC: .2, MD: .09, DC: .03, LD: .15, LE: .15, GR: 0 };
function initStars() {
  S.w.stars = STARS0.split('|').map(s => { const [n, y, c, p, k, o, t] = s.split(','); return { n: n.replace(' (Sporting)', ''), y: +y, c, p, k: CBY[k], o: +o, t: +t, r: 1, s: [0, 0, 0, 0], e: [0, 0, 0] }; });
  for (const k of ['EN1', 'ES1', 'DE1', 'IT1', 'FR1', 'PT1', 'PT1', 'PT1', 'PT2', 'PT2', 'NL1', 'BE1', 'TR1', 'BR1', 'SA1', 'AR1', 'US1', 'MZ1', 'MZ1', 'PT3', 'PT3', 'EN2', 'ES2', 'DE2', 'IT2', 'FR2']) for (let i = 0; i < 4; i++) addStar(k);
  // A geração de 2009: rivais inventados que crescem ao mesmo tempo
  const g = [['Duarte Vilaça', 'POR', 'EE', 'J1S:Sporting', 58, 91], ['Mathis Delcourt', 'FRA', 'MO', 'FR1:Lille', 64, 90], ['Kauan Bittencourt', 'BRA', 'ED', 'BR1:Santos', 66, 92], ['Izan Cortázar', 'ESP', 'MC', 'ES2:Real Sociedad B', 62, 88]];
  for (const [n, c, p, k, o, t] of g) S.w.stars.push({ n, y: 2009, c, p, k: CBY[k], o, t: t + rr(-4, 3), r: 0, g9: 1, s: [0, 0, 0, 0], e: [0, 0, 0] });
}
function addStar(lg, young) {
  const t = lgTeams(lg); const k = pick(t), np = pick(NATPOOL[LG[lg].c] || ['AF']); const y = S.w.sy - (young ? ri(17, 19) : ri(19, 31)); const a = S.w.sy - y; const base = strOf(k);
  const o = young ? base - rr(2, 9) : base + rr(-1, 4); const p = pick(['PL', 'PL', 'EE', 'ED', 'MO', 'MC', 'DC', 'LE', 'LD']);
  S.w.stars.push({ n: mkName(np), y, c: nat3(np), p, k, o: round1(o), t: round1(Math.max(o, o + (a < 24 ? rr(2, young ? 22 : 10) : rr(0, 2)))), r: 0, s: [0, 0, 0, 0], e: [0, 0, 0] });
}
function starRate(s, lvl) { return Math.exp((s.o - lvl) / 16); }
function starMatch(club, gf, ga, kind) {
  for (const s of S.w.stars) {
    if (s.k !== club) continue; if (!chance(.87)) continue; const lvl = lgAvgC(clubLg(club)); const q = starRate(s, lvl); const tf = clamp(.35 + gf * .4, .2, 2.4);
    const g = Math.min(gf, poisson(GRATE[s.p] * q * tf)), a = Math.min(Math.max(0, gf - g), poisson(ARATE[s.p] * q * tf));
    const t = kind === 'L' ? s.s : s.e; t[0]++; t[1] += g; t[2] += a; s.s[3] += clamp(6.45 + (s.o - lvl) * .03 + g * .8 + a * .45 + (gf > ga ? .2 : gf < ga ? -.25 : 0) + gauss(0, .35), 4, 10);
  }
}
const _la = {}; function lgAvgC(id) { const k = id + S.w.sy; return _la[k] ?? (_la[k] = lgAvg(id)); }
function seedStar(s) {
  const lg = clubLg(s.k); let c = compOfClub(s.k); if (!c) return; const r = c.tab[s.k] ? c.tab[s.k][0] : 0; if (!r) return; const lvl = lgAvgC(lg), q = starRate(s, lvl); const m = Math.round(r * .87); let g = 0, a = 0;
  for (let i = 0; i < m; i++) { g += poisson(GRATE[s.p] * q * 1.05); a += poisson(ARATE[s.p] * q * 1.05); } if (s.n === 'Vangelis Pavlidis') g = 16; s.s = [m, g, a, m * (6.6 + (s.o - lvl) * .035)];
}
const starAvg = s => { const m = s.s[0] + s.e[0]; return m ? clamp(s.s[3] / m, 5.5, 8.6) : 0; };
const starAge = s => S.w.sy + 1 - s.y;
const PCODE = { LW: 'EE', CAM: 'MO', CM: 'MC', ST: 'PL' };
function scorers(lg, n = 10) {
  const L = S.w.stars.filter(s => clubLg(s.k) === lg).map(s => ({ n: s.n, k: s.k, g: s.s[1], a: s.s[2], m: s.s[0] }));
  const me = S.car && S.car.cur; if (me && S.club && clubLg(S.club.id) === lg && me.L[0]) L.push({ n: S.p.nome, k: S.club.id, g: me.L[1], a: me.L[2], m: me.L[0], me: 1 });
  return L.sort((a, b) => b.g - a.g || b.a - a.a).slice(0, n);
}

// ── Competições europeias ──
const EUN = { UCL: 'Liga dos Campeões', UEL: 'Liga Europa', UECL: 'Liga Conferência' };
function initEurope(first) {
  const w = S.w; const used = new Set(); const sets = { UCL: [], UEL: [], UECL: [] }; const order = {};
  for (const lg in EUSLOTS) order[lg] = first ? lgTeams(lg).slice() : (w.last?.[lg] || lgTeams(lg).slice());
  if (first) { // lugares portugueses reais em 2026/27
    const f = (n) => CBY['PT1:' + n]; order.PT1 = [f('Porto'), f('Sporting'), f('Benfica'), f('Braga'), ...lgTeams('PT1').filter(x => ![f('Porto'), f('Sporting'), f('Benfica'), f('Braga')].includes(x))];
  }
  const ks = Object.keys(EUSLOTS); const lgs = ks.slice().sort((a, b) => lgAvg(b) - lgAvg(a));
  ['UCL', 'UEL', 'UECL'].forEach((e, i) => {
    for (const lg of ks) { let need = EUSLOTS[lg][i]; for (const t of order[lg]) { if (!need) break; if (used.has(t)) continue; sets[e].push(t); used.add(t); need--; } }
    const cupW = !first && e === 'UEL' ? Object.values(w.cupW || {}) : []; for (const t of cupW) if (sets[e].length < 36 && !used.has(t) && EUSLOTS[clubLg(t)]) { sets[e].push(t); used.add(t); }
    let g = 0; while (sets[e].length < 36 && g++ < 200) { const lg = lgs[(g * (e === 'UCL' ? 1 : 2) + i) % lgs.length]; const t = order[lg].find(x => !used.has(x)); if (t != null) { sets[e].push(t); used.add(t); } }
    sets[e] = sets[e].slice(0, 36);
  });
  w.eu = {}; for (const e in sets) { const tab = {}; sets[e].forEach(t => tab[t] = [0, 0, 0, 0, 0, 0]); w.eu[e] = { id: e, t: sets[e], tab, r: 0, st: 'lp', y: w.sy, ties: null }; }
  if (first) for (const e in w.eu) { const c = w.eu[e]; for (let r = 0; r < 6; r++) euRound(c); }
}
function euFix(c, r) { const k = 'eu' + c.id + c.y; const ids = c.t.slice().sort((a, b) => hrnd(k + a) - hrnd(k + b)); const n = ids.length; const arr = ids.slice(); for (let i = 0; i < r; i++) arr.splice(1, 0, arr.pop()); const ms = []; for (let i = 0; i < n / 2; i++) ms.push((r + i) % 2 ? [arr[n - 1 - i], arr[i]] : [arr[i], arr[n - 1 - i]]); return ms; }
function euRound(c, skip, res) { for (const [h, a] of euFix(c, c.r)) { const sc = skip != null && (h === skip || a === skip) && res ? res : simScore(h, a); applyRes(c.tab, h, a, sc[0], sc[1]); starMatch(h, sc[0], sc[1], 'E'); starMatch(a, sc[1], sc[0], 'E'); } c.r++; }
const KOSEQ = ['po', 'r16', 'qf', 'sf', 'f'], KON = { lp: 'fase de liga', po: 'play-off', r16: 'oitavos-de-final', qf: 'quartos-de-final', sf: 'meia-final', f: 'final' };
function euroDay(n, skip, res) {
  const E = euDates(S.w.sy);
  for (const e in S.w.eu) {
    const c = S.w.eu[e]; const off = e === 'UCL' ? 0 : 1; // Liga Europa e Conferência jogam à quinta
    if (c.st === 'lp') { if (c.r < 8 && E.lp[c.r] + off === n) { euRound(c, skip, res); if (c.r === 8) { const o = euOrder(c); c.dir = o.slice(0, 8); c.st = 'po'; const p = o.slice(8, 24); c.ties = []; for (let i = 0; i < 8; i++) c.ties.push([p[15 - i], p[i], null, null]); } } }
    else if (c.st !== 'fim') {
      const ds = E[c.st]; const leg = ds.findIndex(d => (c.st === 'f' ? d - (e === 'UCL' ? 0 : e === 'UEL' ? 10 : 3) : d + off) === n); if (leg < 0) continue;
      for (const t of c.ties) { const inv = leg === 1; const h = inv ? t[1] : t[0], a = inv ? t[0] : t[1]; const mine = skip != null && (h === skip || a === skip) && res; const sc = mine ? res : simScore(h, a, c.st === 'f'); t[2 + leg] = inv ? [sc[1], sc[0]] : sc; starMatch(h, sc[0], sc[1], 'E'); starMatch(a, sc[1], sc[0], 'E'); }
      if (leg === ds.length - 1) {
        const win = c.ties.map(t => { const x = t[2][0] + (t[3] ? t[3][0] : 0), y = t[2][1] + (t[3] ? t[3][1] : 0); t[4] = x > y ? t[0] : y > x ? t[1] : (t[5] = 1, chance(.5 + (strOf(t[0]) - strOf(t[1])) / 80) ? t[0] : t[1]); return t[4]; });
        if (S.club && c.ties.some(t => t.includes(S.club.id)) ) { const t = c.ties.find(t => t.includes(S.club.id)); if (t[4] !== S.club.id) { note(`${cBase(S.club.id)} eliminado da ${EUN[e]} (${KON[c.st]}).`, 'mau'); } else if (c.st !== 'f') note(`${cBase(S.club.id)} passa à fase seguinte da ${EUN[e]}.`, 'bom'); }
        const i = KOSEQ.indexOf(c.st);
        if (c.st === 'f') { c.st = 'fim'; c.win = win[0]; c.fin = c.ties[0]; champion(e, win[0]); }
        else { c.hist = c.hist || {}; c.hist[c.st] = c.ties; c.st = KOSEQ[i + 1]; let pool = c.st === 'r16' ? [...c.dir.map((d, j) => [win[j], d])] : null; if (!pool) { const s = win; pool = []; for (let j = 0; j < s.length; j += 2) pool.push([s[j], s[j + 1]]); } c.ties = pool.map(p => [p[0], p[1], null, null]); }
      }
    }
  }
}
function euOrder(c) { return c.t.slice().sort((a, b) => pts(c.tab[b]) - pts(c.tab[a]) || (c.tab[b][4] - c.tab[b][5]) - (c.tab[a][4] - c.tab[a][5])); }
function euMatchOn(n, club) {
  const E = euDates(S.w.sy);
  for (const e in S.w.eu) {
    const c = S.w.eu[e]; const off = e === 'UCL' ? 0 : 1; if (!c.t.includes(club)) continue;
    if (c.st === 'lp' && c.r < 8 && E.lp[c.r] + off === n) { const m = euFix(c, c.r).find(x => x.includes(club)); return { t: 'E', e, h: m[0], a: m[1], st: 'lp', rd: c.r + 1 }; }
    if (c.ties && c.st !== 'lp' && c.st !== 'fim') { const t = c.ties.find(t => t.includes(club)); if (!t) continue; const leg = E[c.st].findIndex(d => (c.st === 'f' ? d - (e === 'UCL' ? 0 : e === 'UEL' ? 10 : 3) : d + off) === n); if (leg < 0) continue; const h = leg ? t[1] : t[0], a = leg ? t[0] : t[1]; return { t: 'E', e, h, a, st: c.st, leg, agg: leg ? (t[0] === club ? t[2] : [t[2][1], t[2][0]]) : null, neu: c.st === 'f' }; }
  }
  return null;
}

// ── Taça nacional do clube do jogador (só seniores) ──
function initCup() {
  const w = S.w; w.cup = null; if (!S.club || CLUBS[S.club.id].team !== 'A') return; const lg = clubLg(S.club.id); if (lg === 'PT5' || /\bB$/.test(CLUBS[S.club.id].b)) return;
  const big = LG[lg].up == null; w.cup = { r: big ? 1 : 0, alive: 1, y: w.sy, c: LG[lg].c };
}
const CUPR = ['3.ª eliminatória', '4.ª eliminatória', 'oitavos-de-final', 'quartos-de-final', 'meia-final', 'meia-final', 'final'];
function cupMatchOn(n) {
  const c = S.w.cup; if (!c || !c.alive || c.y !== S.w.sy || !S.club) return null; const ds = cupDates(c.y); const i = ds.indexOf(n); if (i < 0 || i !== c.r) return null;
  if (c.opp == null || c.oppR !== (i === 5 ? 4 : i)) { const pool = CLUBS.filter(k => k.c === c.c && k.team === 'A' && k.i !== S.club.id && !/ B$/.test(k.b) && (i < 2 || LG[clubLg(k.i)].up == null || chance(.25))); c.opp = wpick(pool, k => Math.exp((strOf(k.i) - 70) / (i > 3 ? 5 : 14))).i; c.oppR = i === 5 ? 4 : i; c.home = chance(.5); }
  const home = i === 5 ? !c.home : c.home; return { t: 'C', h: home ? S.club.id : c.opp, a: home ? c.opp : S.club.id, st: i, neu: i === 6, leg: i === 4 ? 0 : i === 5 ? 1 : null, agg: i === 5 ? c.l1 : null };
}
function cupResult(m, my, op, pens) {
  const c = S.w.cup; if (m.st === 4) { c.l1 = [my, op]; c.r = 5; return; }
  let a = my, b = op; if (m.st === 5) { a += c.l1[0]; b += c.l1[1]; } const win = a > b || (a === b && pens);
  if (!win) { c.alive = 0; note(`${cBase(S.club.id)} eliminado da ${TACA[c.c]}.`, 'mau'); return; }
  if (m.st === 6) { c.alive = 0; c.won = 1; champion('cup' + c.c, S.club.id); return; } c.r = m.st + 1; note(`${cBase(S.club.id)} segue em frente na ${TACA[c.c]}.`, 'bom');
}

// ── Títulos ──
function champion(comp, club) {
  const y = S.w.sy; (S.w.champs[y] = S.w.champs[y] || {})[comp] = club; const n = EUN[comp] || (comp.startsWith('cup') ? TACA[comp.slice(3)] : LG[comp]?.n || compName(comp));
  if (S.club && S.club.id === club && !S.club.out) { const t = { y, n, k: club, d: S.day, e: !!EUN[comp] }; S.car.trophies.push(t); S.car.cur.tro.push(n); addRep(comp === 'UCL' ? 6 : EUN[comp] ? 3 : comp.startsWith('cup') ? 1.5 : 2); psy('confianca', 6); mem(`Campeão: ${n}, pelo ${cBase(club)}.`, comp === 'UCL' ? 10 : 6, 'titulo'); S.q.push({ k: 'ev', id: 'campeao', a: { n } }); }
  if (comp.length < 4 || EUN[comp]) news(`${cBase(club)} ganha ${EUN[comp] ? 'a ' : ''}${n}.`, EUN[comp] ? 3 : 1);
}

// ── Treinadores (todos inventados) ──
const PHIL = {
  posse: { n: 'Jogo de posição', f: '4-3-3', d: 'Quer bola, apoios próximos e paciência.', w: { pCurto: 1, rPressao: 1, scan: 1, decis: 1, toque: .6 }, st: { seguro: .05, risco: -.04 } },
  trans: { n: 'Transição rápida', f: '4-2-3-1', d: 'Recuperar e sair em cinco segundos.', w: { acel: 1, veloc: .8, trans: 1, decis: .6, ruptura: .6 }, st: { seguro: -.02, risco: .02 } },
  pressing: { n: 'Pressão alta', f: '4-3-3', d: 'Primeiro corres, depois jogas.', w: { pressao: 1, resist: 1, agress: .8, trans: .7, determ: .5 }, st: { seguro: 0, risco: 0 } },
  bloco: { n: 'Bloco organizado', f: '4-4-2', d: 'Ninguém joga se não fechar por dentro.', w: { posDef: 1, concen: .8, forca: .6, resist: .6, posic: .8 }, st: { seguro: .04, risco: -.05 } },
  ataque: { n: 'Futebol ofensivo', f: '3-4-3', d: 'Dá liberdade a quem a merece.', w: { criat: 1, drible: 1, final: .8, visao: .7, entreL: .7 }, st: { seguro: -.03, risco: .04 } },
};
const PERS = {
  exigente: { n: 'Exigente', d: 'Repete o exercício até sair. Elogia pouco.' }, paternal: { n: 'Paternal', d: 'Pergunta pela escola antes de perguntar pelo treino.' },
  distante: { n: 'Distante', d: 'Fala pelos adjuntos. A convocatória é a conversa.' }, motivador: { n: 'Motivador', d: 'Acredita em frases curtas antes do jogo.' }, teimoso: { n: 'Teimoso', d: 'Quando arruma uma ideia, custa a mudá-la.' },
};
function coachOf(i) {
  const k = `c${i}:${S.w.cn[i] || 0}:${S.seed}`; const c = LG[clubLg(i)].c; const np = hrnd(k + 'n') < .72 ? ({ PT: 'PT', GB: 'GB', ES: 'ES', DE: 'DE', IT: 'IT', FR: 'FR', NL: 'NL', BR: 'BR', AR: 'SA', MX: 'SA', MZ: 'MZ', JP: 'AS' }[c] || 'AF') : hpick(k + 'p', ['PT', 'ES', 'DE', 'IT', 'FR', 'NL']);
  return { n: mkName(np, k), ph: hpick(k + 'f', Object.keys(PHIL)), pe: hpick(k + 'g', Object.keys(PERS)), sk: .88 + hrnd(k + 's') * .26, yo: .25 + hrnd(k + 'y') * .7, id: k };
}
function philFit(ph, a = S.p.a) { const w = PHIL[ph].w; let t = 0, s = 0; for (const k in w) { t += w[k] * a[k]; s += w[k]; } return clamp((t / s - ovr()) / 4, -3, 3); }

// ── Selecções ──
function initNT() { S.w.nt = { ...NT }; S.w.ntq = { k: 'can', y: 2027, n: 'CAN 2027', p: 7, r: 4, tot: 6, need: 9, opp: ['Senegal', 'Sudão'] }; }
// Provas por ano de fase final
const CANY = [2027, 2028, 2032, 2036, 2040, 2044, 2048, 2052], WCY = [2030, 2034, 2038, 2042, 2046, 2050];
function nextCycle(y) { const c = CANY.find(v => v > y), w = WCY.find(v => v > y); return w && w <= c ? { k: 'wc', y: w } : { k: 'can', y: c }; }
function ntWindow(n) { // janela internacional que contém o dia
  const y = D.season(n); const W = [[sat(y, 9, 25) - 4, [sat(y, 9, 25) - 1, sat(y, 9, 25) + 3, sat(y, 9, 25) + 6, sat(y, 9, 25) + 10]], [sat(y, 11, 12) - 4, [sat(y, 11, 12) - 1, sat(y, 11, 12) + 3]], [sat(y + 1, 3, 25) - 5, [sat(y + 1, 3, 25) - 1, sat(y + 1, 3, 25) + 3]]];
  for (const [a, ds] of W) if (n >= a && n <= ds[ds.length - 1]) return { a, ds, k: a }; return null;
}
function simNT(sa, sb, neu) { const x = (sa - sb) / 20; return [poisson(1.25 * Math.exp(x) * (neu ? 1 : 1.15)), poisson(1.25 * Math.exp(-x) * (neu ? 1 : .87))]; }
