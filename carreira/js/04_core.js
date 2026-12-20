'use strict';
// ───────────────────────── Núcleo: estado, dia-a-dia, corpo e cabeça ─────────────────────────
const VERSION = 1;
const REPL = [[0, 'Desconhecido'], [6, 'Promessa local'], [14, 'Promessa regional'], [24, 'Promessa nacional'], [36, 'Talento muito cotado'], [48, 'Promessa internacional'], [60, 'Profissional consagrado'], [80, 'Jogador de classe mundial'], [95, 'Lenda do futebol']];
function repLevel(r = S.p.rep) { let i = 0; for (let k = 0; k < REPL.length; k++) if (r >= REPL[k][0]) i = k; return i; }
const repName = r => REPL[repLevel(r)][1];

function newGame(o = {}) {
  const seed = (o.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0;
  S = { v: VERSION, seed, rng: seed, day: 0, cfg: { tempo: 1, som: false }, started: 0 };
  const P0 = clamp(gauss(66, 5.4), 54, 85);
  const a = {}, off = {};
  for (const k of AK) { a[k] = clamp(START_A[k] + rr(-1.5, 1.5), 20, 80); off[k] = CAP_OFF[k] + rr(-3, 3); }
  S.p = {
    nome: o.nome || 'Weyne', birth: o.birth || [2009, 12, 27], nat: 'MOZ', alt: o.alt || 170, peso: o.peso || 70, pe: 'Direito', pos: o.pos || 'LW',
    a, a0: { ...a }, P: P0, P0, off, sat: {}, prone: rr(.8, 1.2),
    psy: { confianca: 42, motivacao: 70, disciplina: 62, concentracao: 52, pressao: 38, autocrenca: 56, emocional: 50, adaptacao: 48, resiliencia: 58 },
    c: { F: 16, M: 90, R: 18, ac: 150, cr: 165, sono: 72, h: 8.5, load: 0 }, inj: null, injH: [], pain: 0,
    lr: clamp(gauss(1, .09), .8, 1.2), rep: 2, fol: 214, img: 50, money: 85, forma: [], ident: { aud: 1.2, dis: 1, sim: .8 }, idH: [], numero: null, bota: 70,
  };
  S.plan = { name: 'equilibrado', days: null, wake: 7, bed: 22.5, wakeF: 8.5, bedF: 23, study: 1, free: 'familia', food: 0, att: 1 };
  applyPreset('equilibrado');
  S.esc = { on: true, ano: 11, med: 13.2, faltas: 0, hist: [], neg: 0 };
  S.rel = { pai: 76, familia: 78, rafa: 72, ines: 50, prof: 52 };
  S.club = null; S.ag = null; S.offers = []; S.opps = []; S.scouts = {}; S.inter = {}; S.reports = [];
  S.flags = {}; S.evd = {}; S.q = []; S.diary = []; S.news = []; S.log = []; S.objs = []; S.ach = {};
  S.car = { seasons: [], cur: null, matches: [], trophies: [], awards: [], clubs: [], earn: 0, recs: {}, nt: { c: 0, g: 0, as: 0, u20: 0 }, ovrH: [], best: null, worst: null };
  S.fin = { inc: {}, out: {}, hist: [], inv: { dep: 0, ind: 0, imo: 0 }, perso: 0 };
  S.nt = { lvl: null, called: false };
  S.diff = o.diff || 'real';
  initWorld();
  S.car.cur = newSeasonRec();
  S.car.ovrH.push([0, round1(ovr())]);
  return S;
}

// ── Leituras rápidas ──
function ovr(pos = S.p.pos, a = S.p.a) { const w = POS[pos].w; let t = 0; for (const k in w) t += w[k] * a[k]; return t / POS[pos].sum; }
function bestPos() { return POSK.slice().sort((x, y) => ovr(y) - ovr(x))[0]; }
const age = (n = S.day) => D.ageAt(n, S.p.birth);
const ageF = (n = S.day) => D.ageF(n, S.p.birth);
const adult = () => age() >= 18;
function cond() { return Math.round(clamp(100 - S.p.c.F * .72 - (100 - S.p.c.M) * .28 - (S.p.inj ? 30 : 0))); }
function forma() { const f = S.p.forma; return f.length ? avg(f.slice(-5)) : null; }
function groupAvg(g) { return avg(Object.keys(ATTR[g].k).map(k => S.p.a[k])); }
const psyAvg = () => avg(Object.values(S.p.psy));
const acwr = () => S.p.c.ac / Math.max(90, S.p.c.cr);
const capOf = k => clamp(S.p.P + S.p.off[k], 40, 98);

function note(t, k = '') { S.diary.unshift({ d: S.day, t, k }); if (S.diary.length > 60) S.diary.length = 60; }
function news(t, w = 1, c = 'mundo') { S.news.unshift({ d: S.day, t, w, c }); if (S.news.length > 90) S.news.length = 90; }
// Memória longa: alimenta o documentário final
function mem(t, w = 1, k = 'vida') { S.log.push({ d: S.day, t, w, k }); }

function applyPreset(name) {
  const p = PRESETS[name]; S.plan.name = name;
  S.plan.days = p.p.map(dd => dd.map(e => e ? { e, i: 1, w: defaultWith(e) } : null));
  Object.assign(S.plan, { wake: p.wake, bed: p.bed, wakeF: p.wakeF, bedF: p.bedF });
}
function defaultWith(e) { const x = EX[e]; if (x.need) return 'colegas'; return 'solo'; }
function withAvailable(w, e) {
  const x = EX[e];
  if (x.need && w === 'solo') return false;
  if (WITH[w].only && !WITH[w].only.includes(x.c)) return false;
  if (w === 'clube') return !!S.club && !S.club.out;
  if (w === 'indiv') return !!S.flags.indiv;
  if (w === 'academia') return !!S.flags.academia;
  return true;
}

// ── Escola ──
function schoolDay(n = S.day) {
  if (!S.esc.on) return false;
  const w = D.wd(n); if (w === 0 || w === 6) return false;
  const [, m, d] = D.ymd(n); const x = m * 100 + d;
  if (x >= 1218 || x <= 103) return false;               // Natal
  if (x >= 208 && x <= 210) return false;                // Carnaval
  if (x >= 322 && x <= 404) return false;                // Páscoa
  if (x >= 612 && x <= 913) return false;                // Verão
  return true;
}
const isFree = n => !schoolDay(n);

// ── Treino ──
function ageFactor(k, ag) {
  const g = AGROUP[k];
  if (g === 'fis') { if (ag < 18) return 1.15; if (ag < 20) return 1.05; if (ag < 22) return .85; if (ag < 25) return .6; if (ag < 28) return .35; return .18; }
  if (g === 'tac' || g === 'men') { if (ag < 18) return 1.05; if (ag < 21) return 1.05; if (ag < 24) return .9; if (ag < 28) return .7; if (ag < 32) return .5; return .3; }
  if (ag < 18) return 1.15; if (ag < 20) return 1; if (ag < 22) return .82; if (ag < 25) return .62; if (ag < 28) return .42; if (ag < 31) return .28; return .16;
}
function freshFactor() { const F = S.p.c.F; return F < 45 ? 1.04 : F < 62 ? lerp(1.04, .8, (F - 45) / 17) : F < 80 ? lerp(.8, .3, (F - 62) / 18) : .15; }
function headFactor() { const y = S.p.psy; return clamp(.3 + (y.motivacao + y.disciplina + y.concentracao) / 300 * 1.08, .5, 1.22) * (S.p.lr || 1); }
const GAIN = .285;
function addAttr(k, v) { const c = capOf(k); const b = S.p.a[k]; S.p.a[k] = clamp(b + v, 15, Math.max(b, Math.min(99, c))); return S.p.a[k] - b; }
function trainGain(eff, units, q) {
  const ag = ageF(), fr = freshFactor(), hd = headFactor(); const out = {};
  for (const k in eff) {
    const room = clamp((capOf(k) - S.p.a[k]) / 16, 0, 1.4);
    const sat = S.p.sat[k] || 0;
    const g = GAIN * eff[k] * units * q * ageFactor(k, ag) * room * fr * hd * rr(.8, 1.2) / (1 + sat * 1.15);
    const real = addAttr(k, g); if (real > 0) out[k] = real;
    S.p.sat[k] = sat + eff[k] * units;
  }
  return out;
}
function teamDays() {
  if (!S.club || S.club.out) return null;
  const t = CLUBS[S.club.id].team, lg = clubLg(S.club.id);
  if (t === 'S19') return lg === 'J1S' || lg === 'J1N' ? { d: [1, 2, 3, 4, 5], s: 1 } : lg === 'J2S' || lg === 'J2N' ? { d: [2, 3, 4, 5], s: 1 } : { d: [2, 3, 5], s: 1 };
  if (lg === 'PT5' || lg === 'PT4') return { d: [2, 3, 4, 5], s: 1 };
  return { d: [1, 2, 3, 4, 5, 6], s: 0 };
}
function clubInSeason(n = S.day) { const x = D.m(n) * 100 + D.dd(n); const lg = S.club && clubLg(S.club.id); if (!lg) return false; return !(x >= 606 && x <= 706) && !(x >= 1223 && x <= 1226) && x !== 101; }
function teamTrainingOn(n = S.day) { const t = teamDays(); if (!t || S.nt.called) return null; return clubInSeason(n) && t.d.includes(D.wd(n)) && !matchOn(n) ? t.s : null; }
function slotOpen(slot, n = S.day) { if (slot === 0 && schoolDay(n)) return S.plan.wake <= 6.25; return true; }
function planFor(n = S.day) { return S.plan.days[D.wd(n)]; }

function sessionCost(w, e) { let c = WITH[w].cost; if (EX[e].cost) c += EX[e].cost; return c; }
function clubQ() { const s = strOf(S.club.id); return clamp(.78 + (s - 35) / 95, .8, 1.36) * (S.club.coach.sk || 1); }

function runSessions() {
  const n = S.day, plan = planFor(n), tSlot = teamTrainingOn(n), md = !!S.todayMatch; const c = S.p.c; const lines = [], did = [];
  let load = S.todayLoad || 0, rec = 0, total = {};
  const merge = o => { for (const k in o) total[k] = (total[k] || 0) + o[k]; };
  if (S.p.inj) {
    const r = rehabDay(); lines.push(r); load += S.p.inj && S.p.inj.ph >= 3 ? 150 : 40;
  } else {
    for (let s = 0; s < 3; s++) {
      if (s === tSlot) {
        const att = S.plan.att; const u = [.7, 1, 1.15][att], l = [300, 430, 560][att] * (CLUBS[S.club.id].team === 'A' ? 1.02 : 1);
        merge(trainGain(TEAM_E, 1.2 * u, clubQ())); load += l; teamTrainingEffect(att);
        did.push(`treino de equipa${att === 2 ? ' a dar tudo' : att === 0 ? ' a gerir o corpo' : ''}`);
        continue;
      }
      const x = plan[s]; if (!x) { if (s === 2) freeTime(); continue; }
      if (!slotOpen(s, n)) continue;
      const e = EX[x.e]; if (md && e.l * INTENS[x.i].l > 40) continue;
      if (tSlot != null && e.l > 200 && S.p.c.F > 70) { lines.push(`${e.n}: saltaste, o corpo não deu.`); continue; }
      let w = withAvailable(x.w, x.e) ? x.w : defaultWith(x.e);
      const cost = sessionCost(w, x.e); if (cost > 0 && S.p.money < cost) w = defaultWith(x.e); else if (cost > 0) spend(cost, 'treino');
      const it = INTENS[x.i]; const g = trainGain(e.e, it.u, WITH[w].q); merge(g); load += e.l * it.l; if (e.rec) rec += e.rec;
      if (e.psy) for (const k in e.psy) psy(k, e.psy[k] * .55);
      if (e.prep) S.prep = clamp((S.prep || 0) + e.prep * .34, 0, 1);
      if (e.c === 'tac') ident(0, .02, .07); if (x.e === 'pedaladas' || x.e === 'croqueta' || x.e === 'cones') ident(.05, .01, 0); if (e.c === 'fis') ident(0, .06, 0);
      if (w === 'indiv') rel('tiago', .25);
      S.p.bota -= e.c === 'men' || e.c === 'rec' ? 0 : .13;
      did.push(e.n.toLowerCase() + ({ colegas: ' com colegas', clube: ' com o treinador', indiv: ' com treinador individual', pt: ' com preparador físico', academia: ' na academia' }[w] || ''));
    }
  }
  const top = Object.entries(total).filter(x => x[1] > .02).sort((x, y) => y[1] - x[1]).slice(0, 3);
  c.load = load; c.rec = rec; S.todayGain = total;
  for (const k in total) S.mGain[k] = (S.mGain[k] || 0) + total[k];
  if (did.length) lines.unshift(cap1(listPt(did)) + '.'); if (lines.length) note(lines.join(' ') + (top.length ? ' Subiu: ' + top.map(([k, v]) => `${ANAME[k].toLowerCase()} ${sgn(v, 2)}`).join(', ') + '.' : ''), 'treino');
}
function freeTime() {
  const f = S.plan.free, y = S.p.psy;
  if (f === 'familia') { rel('familia', .25); rel('pai', .15); psy('emocional', .08); }
  else if (f === 'amigos') { rel('rafa', .3); psy('motivacao', .12); psy('adaptacao', .05); }
  else if (f === 'leitura') { psy('concentracao', .12); addAttr('decis', .006); addAttr('concen', .008); }
  else if (f === 'redes') { S.p.fol += Math.round(1 + S.p.fol * .0008); psy('concentracao', -.12); }
  else { S.p.c.F = Math.max(0, S.p.c.F - 1); }
}

// ── Noite: sono, fadiga, risco ──
function night() {
  const c = S.p.c, n = S.day, a = S.p.a; const tomFree = isFree(n + 1);
  let bed = isFree(n + 1) && isFree(n) ? S.plan.bedF : S.plan.bed, wake = tomFree ? S.plan.wakeF : S.plan.wake;
  let h = (24 - bed) + wake; if (S.nightMod) { h += S.nightMod; S.nightMod = 0; }
  h = clamp(h + rr(-.35, .2), 3.5, 11); c.h = h;
  const teen = age() < 19, need = teen ? 8.6 : 8.1;
  const qh = h >= need ? 1 : clamp(1 - (need - h) * .22, .2, 1); const stress = clamp((55 - S.p.psy.emocional) / 160, 0, .22);
  const q = clamp(qh - stress + (S.plan.food ? .05 : 0), .15, 1.08);
  c.sono = lerp(c.sono, q * 100, .22);
  const L = c.load; c.ac = lerp(c.ac, L, .25); c.cr = lerp(c.cr, L, .069); (S.loadH = S.loadH || []).push([Math.round(L), Math.round(c.ac), Math.round(c.cr)]); if (S.loadH.length > 42) S.loadH.shift();
  c.F += L / (17 + .16 * a.resist);
  const rec = (9 + .1 * a.recup + 10 * q) * (.6 + .4 * Math.min(1, c.F / 50)) + (c.rec || 0);
  c.F = clamp(c.F - rec, 0, 100);
  const mT = clamp(101 - c.ac * .042 - Math.max(0, acwr() - 1.2) * 14, 45, 99); c.M = lerp(c.M, mT, .16);
  c.R = clamp(c.R - (c.R > 40 ? .55 : .25), 8, 100);
  // Risco de lesão em treino
  if (!S.p.inj && L > 60) {
    let r = .0005 + .0027 * Math.max(0, acwr() - 1.25) + .00012 * Math.max(0, c.F - 52) + .00005 * Math.max(0, 76 - c.M) + (S.p.pain ? .006 : 0);
    r *= (c.h < 7 ? 1.7 : c.h < 8 ? 1.25 : 1) * S.p.prone * (age() > 31 ? 1.35 : 1) * clamp(L / 380, .3, 2);
    S.riskNow = r;
    if (chance(r)) injure('treino');
  } else S.riskNow = .0005;
  c.load = 0; c.rec = 0; S.todayLoad = 0;
  for (const k in S.p.sat) { S.p.sat[k] *= .86; if (S.p.sat[k] < .01) delete S.p.sat[k]; }
  // Cabeça: regressa devagar ao centro
  const y = S.p.psy; y.motivacao += (60 - y.motivacao) * .006 - (S.club ? 0 : .05); y.confianca += (50 - y.confianca) * .006;
  y.concentracao += (54 - y.concentracao) * .004 - (c.F > 70 ? .15 : 0); y.emocional += (52 - y.emocional) * .004 - (c.sono < 55 ? .12 : 0);
  if (c.F > 78) y.motivacao -= .2;
  for (const k in y) y[k] = clamp(y[k], 3, 99);
  // Estudo e escola
  if (schoolDay(n)) {
    const tgt = 8.2 + S.plan.study * 2.7 + y.disciplina * .03 + y.concentracao * .022 - S.esc.faltas * .22 - (c.F > 62 ? 1.2 : 0) - (c.h < 7 ? .9 : 0);
    S.esc.med = clamp(lerp(S.esc.med, clamp(tgt, 5, 19), .011), 4, 19.6);
  }
  // Atributos mentais acompanham o estado
  a.confi = clamp(lerp(a.confi, y.confianca, .004), 15, 97); a.concen = clamp(a.concen + (y.concentracao - 50) * .0006, 15, Math.max(a.concen, capOf('concen')));
}

// ── Estado mental e identidade ──
function psy(k, v) { S.p.psy[k] = clamp(S.p.psy[k] + (v > 0 ? v * clamp((100 - S.p.psy[k]) / 50, .25, 1.15) : v * clamp(S.p.psy[k] / 45, .3, 1.15)), 3, 99); }
function ident(a, d, s) { const i = S.p.ident; i.aud = Math.max(.05, i.aud * .9992 + a); i.dis = Math.max(.05, i.dis * .9992 + d); i.sim = Math.max(.05, i.sim * .9992 + s); }
function identPct() { const i = S.p.ident, t = i.aud + i.dis + i.sim; return { aud: i.aud / t, dis: i.dis / t, sim: i.sim / t }; }
function rel(k, v) { S.rel[k] = clamp((S.rel[k] ?? 45) + v, 0, 100); }

// ── Dinheiro ──
function earn(v, k = 'outros') { S.p.money += v; S.fin.inc[k] = (S.fin.inc[k] || 0) + v; }
function spend(v, k = 'outros') { S.p.money -= v; S.fin.out[k] = (S.fin.out[k] || 0) + v; }

// ── Lesões ──
const INJ = [
  { n: 'Entorse do tornozelo', z: 'tornozelo', d: [10, 34], w: 10 }, { n: 'Rotura muscular nos posteriores da coxa', z: 'coxa', d: [14, 42], w: 10 },
  { n: 'Contusão na coxa', z: 'coxa', d: [4, 10], w: 9 }, { n: 'Pubalgia', z: 'virilha', d: [18, 55], w: 5 }, { n: 'Estiramento no adutor', z: 'virilha', d: [8, 24], w: 7 },
  { n: 'Contractura no gémeo', z: 'gémeo', d: [5, 14], w: 9 }, { n: 'Tendinopatia rotuliana', z: 'joelho', d: [14, 45], w: 5 }, { n: 'Lesão no ligamento lateral do joelho', z: 'joelho', d: [28, 70], w: 3 },
  { n: 'Rotura do menisco', z: 'joelho', d: [45, 110], w: 1.5 }, { n: 'Rotura do ligamento cruzado anterior', z: 'joelho', d: [210, 300], w: .8 }, { n: 'Fractura do quinto metatarso', z: 'pé', d: [55, 95], w: 1.3 },
  { n: 'Concussão', z: 'cabeça', d: [8, 18], w: 1.4, m: 1 }, { n: 'Síndrome gripal', z: 'doença', d: [4, 8], w: 6, t: 1 },
];
const FASES = ['Avaliação e protecção', 'Mobilidade', 'Força', 'Corrida e campo', 'Treino condicionado'];
function injure(src, forced) {
  const t = forced || wpick(INJ, x => (src === 'jogo' && x.t) || (src !== 'jogo' && x.m) ? 0 : x.w * (S.p.pain === x.z ? 3 : 1));
  const dur = Math.round(rr(t.d[0], t.d[1]) * (S.p.pain === t.z ? 1.25 : 1));
  S.p.inj = { n: t.n, z: t.z, d0: S.day, dur, left: dur, ph: 0, src, care: 1, hid: 0 }; S.p.pain = 0;
  S.p.injH.push({ n: t.n, d: S.day, dur }); S.car.cur.inj += 1;
  psy('confianca', -4 - Math.min(8, dur / 20)); psy('motivacao', -3);
  note(`Lesão: ${t.n.toLowerCase()}. Estimativa do médico: ${durTxt(dur)}.`, 'mau'); mem(`Lesão: ${t.n.toLowerCase()}, ${durTxt(dur)} fora.`, dur > 60 ? 8 : dur > 25 ? 4 : 1, 'lesao');
  S.q.push({ k: 'ev', id: dur <= 8 ? 'lesaoLeve' : 'lesao' });
}
const durTxt = d => d < 14 ? `${d} dias` : d < 60 ? `${Math.round(d / 7)} semanas` : `${dec(d / 30.4, 0)} meses`;
function rehabDay() {
  const j = S.p.inj; const care = j.care * (S.p.c.sono > 70 ? 1.06 : S.p.c.sono < 50 ? .88 : 1) * (S.plan.food ? 1.03 : 1);
  j.left -= care; const pr = 1 - j.left / j.dur; j.ph = Math.min(4, Math.floor(pr * 5));
  for (const k of ['resist', 'veloc', 'acel', 'explos', 'forca']) S.p.a[k] = Math.max(20, S.p.a[k] - .012);
  if (j.left <= 0) {
    S.p.inj = null; S.p.c.R = Math.min(S.p.c.R, 35); S.p.pain = chance(j.rush ? .3 : .06) ? j.z : 0; psy('resiliencia', 2); psy('motivacao', 5);
    note('Alta médica. Voltas ao treino com a equipa, com ritmo por recuperar.', 'bom'); S.q.push({ k: 'ev', id: 'alta' }); return 'Último dia de reabilitação.';
  }
  return `Reabilitação, fase de ${FASES[j.ph].toLowerCase()}.`;
}

// ── Envelhecimento ──
function dailyAge() {
  const ag = ageF(); if (ag < 28.5) return; const a = S.p.a;
  const s = (ag - 28.5) * .00062 + Math.max(0, ag - 33) * .0014; const keep = 1 - clamp((S.p.a.profis - 50) / 160 + (S.p.c.sono - 60) / 300, -.1, .42);
  for (const k of ['acel', 'veloc', 'explos', 'agil', 'resist', 'recup', 'salto']) a[k] = Math.max(25, a[k] - s * 3.4 * keep);
  for (const k of ['equil', 'coord', 'forca', 'drible', 'condCurta']) a[k] = Math.max(25, a[k] - s * 1.4 * keep);
  if (ag > 33) for (const k of ['fintas', 'remate', 'rLonge', 'pressao', 'trans', 'semBola']) a[k] = Math.max(25, a[k] - s * .8 * keep);
}
function monthEnd() {
  const p = S.p, ag = ageF(); const c = S.car.cur; const rt = c.mRat || []; const avgR = rt.length ? avg(rt) : 0;
  if (ag < 22.5) {
    const lvl = S.club ? clamp((strOf(S.club.id) - ovr() + 3) / 9, -.6, 1) : -.7; const min = clamp((c.mMin || 0) / 280, 0, 1);
    let d = -.34 + .13 * min + .1 * lvl * (min > .2 ? 1 : .3) + (avgR ? (avgR - 6.55) * .3 : 0) + (p.a.profis - 66) * .005 + (p.c.sono - 72) * .005 + (p.psy.disciplina - 62) * .0035 - (p.inj ? .12 : 0) - (S.riskNow > .006 ? .1 : 0);
    p.P = clamp(p.P + clamp(d, -.36, .4), 56, 97);
  }
  c.mRat = []; c.mMin = 0;
  p.idH.push([S.day, ...Object.values(identPct()).map(v => Math.round(v * 100))]); if (p.idH.length > 300) p.idH.splice(0, 1);
  S.car.ovrH.push([S.day, round1(ovr())]);
  // Contas do mês
  const inc = sum(Object.values(S.fin.inc)), out = sum(Object.values(S.fin.out)); S.fin.hist.push([S.day, Math.round(inc), Math.round(out), Math.round(p.money)]); if (S.fin.hist.length > 300) S.fin.hist.shift();
  S.fin.last = { inc: S.fin.inc, out: S.fin.out }; S.fin.inc = {}; S.fin.out = {};
  S.lastGain = S.mGain; S.mGain = {};
  invest();
}
function invest() {
  const i = S.fin.inv; if (!i) return; i.dep *= 1.0018; const r = gauss(.0062, .038); i.ind *= 1 + r; i.imo *= 1 + gauss(.0032, .006); if (i.imo > 0) earn(i.imo * .0034, 'rendas');
}
function netWorth() { const i = S.fin.inv; return S.p.money + i.dep + i.ind + i.imo; }

function weekly() {
  const c = S.club && S.club.con; if (c && c.wage > 1200 && S.p.bota < 35 && S.p.money > 400) { spend(110, 'material'); S.p.bota = 100; }
  if (!c || !c.wage) { earn(S.rel.pai > 55 ? 22 : 15, 'família'); }
  if (S.plan.food) spend(S.club && c && c.wage > 3000 ? 60 : 9, 'alimentação');
  if (S.flags.academia) { if (S.p.money > 18) spend(18, 'treino'); else { S.flags.academia = 0; note('Sem dinheiro para a academia. Inscrição suspensa.', 'mau'); } }
  if (S.flags.carro) spend(S.flags.carro === 1 ? 32 : 95, 'transporte');
  if (S.p.money < 0 && !(c && c.wage > 2000)) { const v = -S.p.money; earn(v, 'família'); rel('pai', -3); note('Ficaste sem dinheiro. O teu pai cobriu a diferença e perguntou para onde foi.', 'mau'); }
  if (S.ag && c && c.wage) { /* comissão já descontada na negociação */ }
}
function payMonth() {
  const c = S.club && S.club.con; if (!c || !c.wage) return;
  const gross = c.wage, tax = gross < 1000 ? .11 : gross < 2500 ? .24 : gross < 6000 ? .36 : gross < 20000 ? .44 : .48; const net = gross * (1 - tax);
  earn(Math.round(net), 'salário'); S.car.earn += gross;
  if (S.ag) spend(Math.round(gross * .05), 'agente');
  const life = gross > 60000 ? net * .32 : gross > 8000 ? net * .3 : gross > 1500 ? net * .36 : 60; spend(Math.round(life * (S.fin.style || 1)), 'vida pessoal');
}

// ── Efeitos de uma decisão ──
const FXN = { conf: ['confianca', 'Confiança'], mot: ['motivacao', 'Motivação'], dis: ['disciplina', 'Disciplina'], conc: ['concentracao', 'Concentração'], pres: ['pressao', 'Gestão da pressão'], auto: ['autocrenca', 'Crença em si'], emo: ['emocional', 'Controlo emocional'], adap: ['adaptacao', 'Adaptação'], resi: ['resiliencia', 'Resiliência'] };
function fx(e) {
  const chips = []; const add = (l, v, s = 0) => { if (v && !s) chips.push([l, v]); };
  for (const k in e) {
    const v = e[k];
    if (FXN[k]) { psy(FXN[k][0], v); add(FXN[k][1], v); }
    else if (k === 'F') { S.p.c.F = clamp(S.p.c.F + v); add('Fadiga', v); }
    else if (k === 'load') { S.todayLoad = (S.todayLoad || 0) + v; }
    else if (k === 'R') { S.p.c.R = clamp(S.p.c.R + v); add('Ritmo de jogo', v); }
    else if (k === 'sono') { S.nightMod = (S.nightMod || 0) + v; add('Horas de sono', v); }
    else if (k === 'trust') { if (S.club) { S.club.trust = clamp(S.club.trust + v); add('Confiança do treinador', v); } }
    else if (k === 'team') { if (S.club) { S.club.team = clamp(S.club.team + v); add('Balneário', v); } }
    else if (k === 'rep') { addRep(v); }
    else if (k === 'fol') { S.p.fol = Math.max(0, Math.round(S.p.fol + v)); add('Seguidores', v); }
    else if (k === 'folp') { const d = Math.round(S.p.fol * v); S.p.fol = Math.max(0, S.p.fol + d); add('Seguidores', d); }
    else if (k === 'img') { S.p.img = clamp(S.p.img + v); add('Imagem pública', v); }
    else if (k === 'money') { if (v > 0) earn(v, 'outros'); else spend(-v, 'outros'); chips.push(['Dinheiro', v, 'eur']); }
    else if (k === 'esc') { S.esc.med = clamp(S.esc.med + v, 4, 19.8); add('Média escolar', v); }
    else if (k === 'falta') { S.esc.faltas += v; add('Faltas', v); }
    else if (k === 'rel') { for (const r in v) { rel(r, v[r]); if (CAST[r]) add(CAST[r].s, v[r]); } }
    else if (k === 'id') ident(v[0] * .35, v[1] * .35, v[2] * .35);
    else if (k === 'a') { for (const t in v) { addAttr(t, v[t]); add(ANAME[t], v[t]); } }
    else if (k === 'flag') { if (typeof v === 'string') S.flags[v] = S.day || 1; else Object.assign(S.flags, v); }
    else if (k === 'P') S.p.P = clamp(S.p.P + v, 60, 97);
    else if (k === 'pain') S.p.pain = v;
    else if (k === 'mem') mem(v[0], v[1] || 2, v[2] || 'vida');
  }
  return chips;
}
function addRep(v) { S.p.rep = clamp(S.p.rep + v, 0, 100); const l = repLevel(); if (l > (S.repMax ?? 0)) { S.repMax = l; if (l > 0) { note(`Reputação: ${REPL[l][1].toLowerCase()}.`, 'bom'); mem(`Passou a ser visto como ${REPL[l][1].toLowerCase()}.`, 2 + l, 'rep'); } } }
