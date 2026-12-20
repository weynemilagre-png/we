'use strict';
// ───────────────────────── Clube, selecção para jogo, contratos, observadores, agentes ─────────────────────────
const ROLE = { promessa: 'Promessa a desenvolver', rotacao: 'Jogador de rotação', titular: 'Titular', figura: 'Figura da equipa' };
const ROLEK = ['promessa', 'rotacao', 'titular', 'figura'];
const CONT = { amador: 'Inscrição amadora', formacao: 'Contrato de formação desportiva', pro: 'Contrato profissional' };

function mkRivals(club) {
  const T = strOf(club), c = CLUBS[club], y = c.team === 'S19'; const ps = PCODE[S.p.pos];
  const real = S.w.stars.filter(s => s.k === club && (s.p === ps || (ps === 'EE' && s.p === 'ED'))).slice(0, 2);
  const mk = (d, i) => ({ n: mkName(pick(NATPOOL[c.c] || ['AF'])), o: round1(T + d), a: y ? ri(16, 18) : c.team === 'S23' ? ri(18, 22) : ri(20, 33), f: 6.5 });
  const out = real.map(s => ({ n: s.n, o: s.o, a: starAge(s), f: 6.8, star: 1 })); const ds = [rr(-.5, 2.8), rr(-3, .6), rr(-6.5, -2)];
  while (out.length < 3) out.push(mk(ds[out.length], out.length)); return out;
}
const MPOS = ['GR', 'LD', 'DC', 'DC', 'LE', 'MD', 'MC', 'MO', 'ED', 'EE', 'PL'];
function mkMates(club) {
  const c = CLUBS[club]; const st = S.w.stars.filter(s => s.k === club); const used = new Set();
  return MPOS.map(p => { const s = st.find(x => x.p === p && !used.has(x.n)); if (s) { used.add(s.n); return { n: s.n, p, o: s.o }; } return { n: mkName(pick(NATPOOL[c.c] || ['AF'])), p, o: round1(strOf(club) + rr(-2.5, 2.5)) }; });
}
function roleFor(d) { return d > 3 ? 'figura' : d > -.8 ? 'titular' : d > -4 ? 'rotacao' : 'promessa'; }

function joinClub(id, con, role, o = {}) {
  const prev = S.club; const coach = coachOf(id); const fit = philFit(coach.ph);
  S.club = { id, since: S.day, coach, trust: clamp(46 + fit * 2 + (coach.yo - .5) * 8 + (o.trust || 0)), team: o.team ?? 42, role, con, reg: o.reg || { s: 'ok' }, riv: null, mates: null, num: o.num || null, cap: 0, sus: 0, yel: 0, gp: 0 };
  S.club.riv = mkRivals(id); S.club.mates = mkMates(id); S.club.num = S.club.num || pick(S.p.pos === 'CM' ? [8, 18, 28, 6, 23] : S.p.pos === 'CAM' ? [10, 20, 30, 19] : S.p.pos === 'ST' ? [9, 19, 29] : [11, 17, 7, 21, 27]);
  const last = S.car.clubs[S.car.clubs.length - 1]; if (last && last.b == null) last.b = S.day;
  S.car.clubs.push({ k: id, a: S.day, b: null, m: 0, g: 0, as: 0, loan: !!con.loan }); S.flags.everClub = S.flags.everClub || S.day || 1;
  initCup(); if (!con.loan && !o.quiet) { S.inter = {}; S.offers = []; }
  if (!o.quiet) { note(`Novo clube: ${cName(id)}.`, 'bom'); mem(`${con.loan ? 'Emprestado a' : 'Assinou por'} ${cName(id)} (${CONT[con.type].toLowerCase()}).`, 5, 'clube'); }
  S.opps = S.opps.filter(x => x.st === 'acc' && x.kind === 'nt');
  return prev;
}
function leaveClub(txt) { if (!S.club) return; const last = S.car.clubs[S.car.clubs.length - 1]; if (last && last.b == null) last.b = S.day; note(txt || `Deixas ${cName(S.club.id)}.`, 'mau'); mem(txt || `Saiu de ${cName(S.club.id)}.`, 4, 'clube'); S.club = null; S.w.cup = null; psy('motivacao', -6); psy('autocrenca', -3); }

// ── Inscrição federativa: documentos, FIFA, certificado internacional ──
const WIN_INT = () => { const y = S.w.sy; return { a1: D.of(y, 7, 1), b1: D.of(y, 9, 10), a2: D.of(y + 1, 1, 4), b2: D.of(y + 1, 2, 1) }; };
const WIN_AM = () => ({ a: D.of(S.w.sy, 7, 1), b: D.of(S.w.sy + 1, 3, 1) });
function inWindow(n = S.day) { const w = WIN_INT(); return (n >= w.a1 && n <= w.b1) || (n >= w.a2 && n <= w.b2); }
const inAmateur = (n = S.day) => n >= WIN_AM().a && n <= WIN_AM().b;
function startRegistration() {
  if (S.flags.fpf) return { s: 'ok' }; const fast = S.flags.docsProntos ? 2 : 0; const d1 = S.day + ri(2, 4) - fast, d2 = d1 + ri(2, 4) - (fast ? 1 : 0); const w = WIN_INT(); let ent = Math.max(d2 + 1, S.day + 1); if (ent < w.a2 && ent > w.b1) ent = w.a2; if (ent < w.a1) ent = w.a1;
  const ok = (ent >= w.a2 && ent <= w.b2) || (ent >= w.a1 && ent <= w.b1); const fifa = ent + ri(9, 20), cit = fifa + ri(3, 9);
  return { s: ok ? 'proc' : 'fora', st: [['Exame médico-desportivo', d1], ['Documentos e assinatura do encarregado de educação', d2], ['Pedido entra na FPF', ent], ['Pré-aprovação da FIFA para menor', fifa], ['Certificado internacional da FMF', cit], ['Cartão de jogador emitido', cit + 1]] };
}
function regDay() {
  const r = S.club && S.club.reg; if (!r || r.s === 'ok') return;
  if (r.s === 'proc') { const last = r.st[r.st.length - 1][1]; for (const [t, d] of r.st) if (d === S.day && d !== last) note(`Inscrição: ${t.toLowerCase()}, concluído.`, 'bom'); if (S.day >= last) { r.s = 'ok'; S.flags.fpf = S.day; S.car.regD = S.car.regD || S.day; S.q.push({ k: 'ev', id: 'cartao' }); } }
  else if (r.s === 'fora' && S.day === WIN_INT().a1) { S.club.reg = startRegistration(); }
}
const canPlay = () => S.club && S.club.reg.s === 'ok' && !S.p.inj && !(S.club.sus > 0);

// ── Escolha do onze ──
function coachScore() {
  const c = S.club, p = S.p; const f = forma(); let s = ovr(); s += philFit(c.coach.ph) * .6; if (f != null) s += (f - 6.5) * 1.5; s += (c.trust - 50) * .075; s += (p.c.R - 50) * .03; s += Math.min(0, cond() - 74) * .07;
  if (age() < 19 && CLUBS[c.id].team === 'A') s -= 1.6 * (1 - c.coach.yo); s += { promessa: -1, rotacao: 0, titular: 1, figura: 2.4 }[c.role]; return s;
}
function selection() { // 'tit', 'sup', 'fora'
  const me = coachScore() + gauss(0, .9); const r = S.club.riv.map(x => x.o + (x.f - 6.5) * 1.2 + gauss(0, 1.3)).sort((a, b) => b - a); const need = S.p.pos === 'CM' ? r[1] : r[0];
  if (me >= need) return 'tit'; if (me >= r[2] - 1.2 || (me >= need - 4.5 && chance(.75))) return 'sup'; return chance(.35) ? 'sup' : 'fora';
}
function teamTrainingEffect(att) {
  const c = S.club, pe = c.coach.pe; const b = att === 2 ? .2 : att === 0 ? -.3 : .03; c.trust = clamp(c.trust + b * (pe === 'exigente' ? 1.35 : 1) + (S.p.c.F > 74 ? -.12 : 0) + (50 - c.trust) * .002); if (att === 2) { ident(0, .05, 0); psy('disciplina', .05); } c.team = clamp(c.team + .06 + (att === 2 ? .02 : 0));
}

// ── Salários e propostas ──
const WF = { PT: .8, GB: 1.8, ES: 1.1, DE: 1.2, IT: 1.05, FR: 1, NL: .75, BE: .8, TR: 1.3, GR: .9, CH: 1, AT: .9, DK: .9, CY: .9, MZ: .5, ZA: .6, EG: .8, MA: .6, SA: 3.2, JP: .9, QA: 2.2, BR: .9, AR: .5, US: 1.4, MX: 1.3 };
function wageFor(club, role, o = ovr()) { const s = strOf(club), c = CLUBS[club].c; let w = 900 * Math.exp((s - 60) / 5) * (WF[c] || 1) * { promessa: .4, rotacao: .75, titular: 1.15, figura: 2 }[role] * Math.exp(clamp(o - s, -8, 8) / 11); if (age() < 20) w *= .6; return Math.max(c === 'MZ' ? 260 : 950, Math.round(w / (w > 20000 ? 1000 : w > 3000 ? 100 : 10)) * (w > 20000 ? 1000 : w > 3000 ? 100 : 10)); }
function marketValue() { const o = ovr(), a = age(); let v = 12000 * Math.exp((o - 50) / 5.1); v *= a < 20 ? 1.9 : a < 23 ? 1.6 : a < 26 ? 1.25 : a < 29 ? 1 : a < 32 ? .55 : .2; v *= .6 + S.p.rep / 70; return Math.round(v / (v > 1e6 ? 1e5 : 1000)) * (v > 1e6 ? 1e5 : 1000); }
function mkOffer(club, o = {}) {
  const t = CLUBS[club].team, s = strOf(club), d = ovr() - s; const role = o.role || roleFor(d + (o.loan ? 1.5 : 0)); const lg = clubLg(club); const pro = o.type || (t === 'S19' ? (s >= 55 ? 'formacao' : 'amador') : lg === 'PT5' || (lg === 'PT4' && s < 57.5) ? 'amador' : 'pro');
  const wage = pro === 'amador' ? 0 : pro === 'formacao' ? Math.round((90 + Math.max(0, s - 54) * 32) / 10) * 10 : wageFor(club, role); const yrs = pro === 'amador' ? 1 : age() < 18 ? ri(2, 3) : ri(2, 5);
  const spring = D.m(S.day) >= 3 && D.m(S.day) < 7; const until = o.until || S.w.sy + (spring ? 1 : 0) + yrs; S.offN = (S.offN || 0) + 1;
  return { id: S.offN, k: club, type: pro, wage, yrs, until, role, clause: pro === 'pro' ? Math.max(5e5, Math.round(marketValue() * rr(4, 12) / 1e5) * 1e5) : 0, bonus: pro === 'pro' ? Math.round(wage * rr(.5, 2)) : 0, gb: pro === 'pro' ? Math.round(wage * .06) : 0, d: S.day, exp: S.day + ri(5, 10), pat: rr(.35, .95), rnd: 0, loan: !!o.loan, renew: !!o.renew, fee: o.fee || 0, via: o.via || '', st: 'open' };
}
function pushOffer(o) { if (S.offers.some(x => x.k === o.k && x.st === 'open')) return; S.offers.push(o); S.q.push({ k: 'ev', id: 'proposta', a: { oid: o.id } }); }
const offer = id => S.offers.find(o => o.id === id);
function negotiate(o, what) { // devolve {ok, txt}
  const skill = (S.ag ? S.ag.neg : 28 + S.p.a.compost * .2) / 100; const lev = clamp((S.inter[o.k] || 45) / 100 + (S.offers.filter(x => x.st === 'open').length - 1) * .12 + (ovr() - strOf(o.k)) * .03, 0, 1);
  o.rnd++; const p = clamp(.22 + skill * .42 + lev * .34 - o.rnd * .13, .05, .92);
  if (chance(p)) {
    if (what === 'wage') o.wage = Math.round(o.wage * (1 + rr(.08, .2) + skill * .08) / 10) * 10; if (what === 'role') o.role = ROLEK[Math.min(3, ROLEK.indexOf(o.role) + 1)];
    if (what === 'clause') o.clause = Math.round(o.clause * rr(.5, .75) / 1e5) * 1e5; if (what === 'yrs') { o.yrs = Math.max(1, o.yrs - 1); o.until--; }
    return { ok: 1, txt: 'Aceitam. A proposta foi actualizada.' };
  }
  if (chance((1 - o.pat) * .55 * o.rnd)) { o.st = 'morta'; return { ok: 0, dead: 1, txt: 'O director desportivo fecha a pasta. "Temos outro jogador à espera." A proposta caiu.' }; }
  return { ok: 0, txt: 'Não mexem. A proposta mantém-se como estava.' };
}
function acceptOffer(o) {
  if (S.club && S.club.con.type === 'pro' && !o.loan && !S.club.con.loan && !o.renew) { S.car.fee = Math.max(S.car.fee || 0, o.fee || 0); }
  const con = { type: o.type, wage: o.wage, until: o.until, clause: o.clause, gb: o.gb, loan: o.loan ? 1 : 0 };
  if (o.renew) { S.club.con = con; S.club.role = o.role; if (o.bonus) earn(o.bonus, 'prémios'); note(`Renovaste com ${cName(o.k)} até ${con.until}.`, 'bom'); mem(`Renovou com ${cName(o.k)} até ${con.until}.`, 3, 'clube'); o.st = 'aceite'; S.offers = S.offers.filter(x => x !== o); if (con.type === 'pro') firstPro(); return; }
  const back = o.loan ? { ...S.club } : null; const reg = CLUBS[o.k].c !== 'PT' ? { s: 'ok' } : S.flags.fpf ? { s: inWindow() || inAmateur() ? 'ok' : 'fora', st: [] } : startRegistration();
  joinClub(o.k, con, o.role, { reg });
  if (back) S.club.back = { id: back.id, con: back.con, role: back.role };
  if (o.bonus && !o.loan) earn(Math.round(o.bonus * .7), 'prémios'); if (o.fee > 5e5) news(`${S.p.nome} troca de clube: ${cName(o.k)} paga ${eur(o.fee)}.`, 3, 'mercado'); else if (S.p.rep > 25) news(`${S.p.nome} é reforço do ${cName(o.k)}.`, 2, 'mercado');
  o.st = 'aceite'; S.offers = []; if (con.type === 'pro') firstPro(); ident(0, .2, .05);
}
function firstPro() { if (S.flags.pro) return; S.flags.pro = S.day || 1; addRep(2); psy('autocrenca', 8); mem('Assinou o primeiro contrato profissional.', 9, 'marco'); S.q.push({ k: 'ev', id: 'primeiroPro' }); }

// ── Observadores: cada um vê uma coisa diferente ──
const SCOUTS = {
  frade: { n: 'Olegário Frade', f: 'qualidade técnica', w: { ctrl: 1, toque: 1, drible: 1, condCurta: 1, pCurto: .6 }, reg: ['PT'], h: 1, q: ['Primeiro vejo a bola. O resto ensina-se.', 'Toque limpo vale mais do que pressa.'] },
  quintas: { n: 'Marta Quintas', f: 'inteligência de jogo', w: { scan: 1, decis: 1, consc: 1, espaco: 1, entreL: .7 }, reg: ['PT', 'ES'], h: .5, q: ['Conto quantas vezes olha antes de receber.', 'Interessa-me o que faz quando a bola está longe.'] },
  kessler: { n: 'Benno Kessler', f: 'potencial físico', w: { acel: 1, veloc: 1, explos: 1, forca: .8, resist: .8 }, reg: ['DE', 'AT', 'CH', 'BE', 'NL', 'DK'], h: .2, q: ['O corpo diz-me até onde pode ir.', 'Aos dezassete já se vê o motor.'] },
  mokoena: { n: 'Thabo Mokoena', f: 'mentalidade', w: { determ: 1, resil: 1, profis: 1, compost: .8, consist: .7 }, reg: ['ZA', 'MZ', 'FR', 'BE', 'GB'], h: .3, q: ['Vejo o que faz a seguir a um erro.', 'Talento sem cabeça enche as bancadas dos distritais.'] },
  echeverri: { n: 'Pilar Echeverri', f: 'criatividade', w: { criat: 1, visao: 1, fintas: .8, ruptura: 1, drible: .6 }, reg: ['ES', 'IT', 'FR', 'AR', 'PT'], h: .25, q: ['Procuro quem inventa a jogada, não quem a repete.', 'Um passe que ninguém viu paga a viagem.'] },
  hallworth: { n: 'Dennis Hallworth', f: 'compreensão táctica', w: { posDef: .7, pressao: 1, trans: 1, semBola: 1, gestao: .7, posic: .8 }, reg: ['GB', 'NL', 'DK'], h: .2, q: ['Sem bola é que se vê quem percebe o jogo.', 'Dá-me dez minutos de transições e digo-te o nível.'] },
};
function scoutView(id) { const w = SCOUTS[id].w; let t = 0, s = 0; for (const k in w) { t += w[k] * S.p.a[k]; s += w[k]; } return t / s; }
function scoutMatch(M, lvl) { // depois de um jogo
  const vis = clamp(.1 + (lvl - 44) * .018 + S.p.rep * .006 + (M.rat > 7.4 ? .16 : 0), .05, .75); if (!chance(vis)) return;
  const id = wpick(Object.keys(SCOUTS), k => SCOUTS[k].h * (S.p.rep > 25 ? 1.2 : 1) + (S.scouts[k] ? .35 : 0)); makeReport(id, lvl, M.rat);
}
function makeReport(id, lvl, rat) {
  const sc = SCOUTS[id]; const v = scoutView(id), o = ovr(); const note1 = clamp(5 + (v - lvl) * .16 + (rat - 6.5) * .95 + gauss(0, .55), 1, 10); const pot = clamp(S.p.P + gauss(0, 6), 60, 99);
  const best = Object.keys(sc.w).sort((a, b) => S.p.a[b] - S.p.a[a])[0], worst = Object.keys(sc.w).sort((a, b) => S.p.a[a] - S.p.a[b])[0];
  const st = S.scouts[id] = S.scouts[id] || { op: 50, n: 0 }; st.n++; st.op = clamp(st.op + (note1 - 6) * 5); st.d = S.day; st.note = round1(note1);
  const txt = note1 >= 7.6 ? `Gostei muito. ${ANAME[best]} acima do nível em que joga. Volto a vê-lo.` : note1 >= 6.2 ? `Interessante em ${ANAME[best].toLowerCase()}. Falta-lhe ${ANAME[worst].toLowerCase()} para o patamar seguinte.` : `Ainda não. Falta-lhe ${ANAME[worst].toLowerCase()} e o jogo passou-lhe ao lado em fases longas.`;
  S.reports.unshift({ d: S.day, s: id, g: round1(note1), pot: Math.min(95, Math.round(pot / 5) * 5), t: txt, q: pick(sc.q), lvl: Math.round(lvl) }); if (S.reports.length > 40) S.reports.pop();
  if (note1 >= 6.4) { // interesse de clubes da rede do observador
    const y19 = S.w.sy - 2009 <= 18, y23 = S.w.sy - 2009 <= 22; const el = CLUBS.filter(c => sc.reg.includes(c.c) && (!S.club || !family(S.club.id).includes(c.i)) && (c.team === 'A' || (c.team === 'S19' && y19 && (!S.flags.pro || strOf(c.i) > 58)) || (c.team === 'S23' && y23)) && strOf(c.i) > o - 3 && strOf(c.i) < o + (c.team === 'A' ? 6 : 11) && (c.c === 'PT' || o > 60));
    const n = note1 > 7.8 ? 3 : 2; for (let i = 0; i < n; i++) { const c = el.length && pick(el); if (c) S.inter[c.i] = clamp((S.inter[c.i] || 0) + (note1 - 5.4) * 13); }
  }
  addRep(clamp((note1 - 6.2) * .18, 0, .6)); note(`${sc.n} esteve a ver-te. Nota ${dec(note1)}.`, note1 > 6.8 ? 'bom' : ''); return st;
}
function interestTick() { for (const k in S.inter) { S.inter[k] -= .35; if (S.inter[k] <= 4) delete S.inter[k]; } }

// Mercado: propostas reais saem do interesse acumulado e do nível
function marketTick() {
  if (S.p.inj && S.p.inj.left > 40) return; const y = S.w.sy, pro = S.club && S.club.con.type === 'pro'; const win = inWindow(), am = inAmateur() || (D.m(S.day) >= 5 && D.m(S.day) < 7);
  if (S.club && S.day - S.club.since < 100) return; if (S.offers.filter(o => o.st === 'open').length >= 3) return;
  for (const k in S.inter) {
    const c = CLUBS[k]; if (S.club && S.club.id === +k) continue; const proTarget = c.team === 'A' || c.team === 'S23'; if (proTarget ? !win : !(win || am)) continue; if (c.c !== 'PT' && age() < 18) continue;
    if (c.team === 'S19' && y - 2009 + (D.m(S.day) >= 5 && D.m(S.day) < 7 ? 1 : 0) > 18) continue;
    if (S.inter[k] > 46 && chance((S.inter[k] - 38) / 260 * (S.ag ? 1 + S.ag.net / 160 : 1))) { pushOffer(mkOffer(+k, { fee: pro && !S.club.con.loan ? Math.round(marketValue() * rr(.75, 1.3) / 1e5) * 1e5 : 0 })); S.inter[k] = 30; return; }
  }
  // Mercado geral para profissionais
  if (win && pro && !S.club.con.loan && chance(.035 + S.p.rep * .0009 + (S.ag ? S.ag.net / 2600 : 0))) {
    const o = ovr(), f = forma() ?? 6.5; const el = CLUBS.filter(c => c.team === 'A' && !family(S.club.id).includes(c.i) && strOf(c.i) > o - 5 && strOf(c.i) < o + 4 + (f - 6.5) * 2 && (strOf(c.i) > strOf(S.club.id) - 2 || S.club.trust < 35 || age() > 31) && (c.c !== 'MZ')); const c = wpick(el, x => Math.exp((strOf(x.i) - o) / 4) * (x.c === 'PT' ? 1.6 : 1) * (x.c === 'SA' || x.c === 'QA' ? (age() > 29 ? 1.6 : .35) : 1) * (S.ag && S.ag.reg.includes(x.c) ? 2.2 : 1)); if (c) pushOffer(mkOffer(c.i, { fee: Math.round(marketValue() * rr(.8, 1.4) / 1e5) * 1e5 }));
  }
  // Empréstimo para quem não joga
  if (win && pro && !S.club.con.loan && S.club.role !== 'titular' && S.club.role !== 'figura' && age() < 24 && (S.car.cur.min < 400 || ovr() < strOf(S.club.id) - 4) && chance(.09)) { const o = ovr(); const el = CLUBS.filter(c => c.team === 'A' && !family(S.club.id).includes(c.i) && strOf(c.i) > o - 4.5 && strOf(c.i) < o + 1.2 && ['PT', 'ES', 'BE', 'NL', 'CY', 'FR', 'CH'].includes(c.c) && clubLg(c.i) !== 'PT5'); const c = wpick(el, x => x.c === CLUBS[S.club.id].c ? 3 : 1); if (c) { const of = mkOffer(c.i, { loan: 1 }); of.wage = S.club.con.wage; of.until = y + 1; of.yrs = 1; pushOffer(of); } }
  // Sem contrato: alguém oferece sempre alguma coisa, ao nível que o jogador mostrou
  if (!S.club && S.flags.fpf && (win || am) && chance(.07 + S.p.rep * .004)) { const o = ovr(); const el = CLUBS.filter(c => (c.team === 'A' || (c.team === 'S19' && y - 2009 <= 18) || (c.team === 'S23' && y - 2009 <= 22)) && (c.c === 'PT' || (S.flags.pro && c.c !== 'SA')) && strOf(c.i) > o - 7 && strOf(c.i) < o + 1); const c = wpick(el, x => (x.c === 'PT' ? 4 : .6)); if (c) pushOffer(mkOffer(c.i)); }
}

// ── Agentes ──
const AGENTS = {
  falcato: { n: 'Nuno Falcato', rep: 38, net: 42, neg: 52, com: 5, reg: ['PT', 'CY'], d: 'Três jogadores na II Liga e tempo para atender o telefone. Conhece todos os directores desportivos do país.', st: 'honesto' },
  brandt: { n: 'Sofia Brandt', rep: 66, net: 64, neg: 74, com: 8, reg: ['DE', 'NL', 'BE', 'DK', 'AT', 'CH'], d: 'Trabalha com dados e com clubes do norte da Europa. Diz-te o que não queres ouvir.', st: 'analitica', min: 14 },
  valadares: { n: 'Kiko Valadares', rep: 82, net: 88, neg: 80, com: 10, reg: ['GB', 'ES', 'IT', 'SA', 'FR', 'TR'], d: 'Carteira cheia, telefone sempre ocupado. Move jogadores depressa, às vezes depressa demais.', st: 'agressivo', min: 30 },
  sitoe: { n: 'Amade Sitoe', rep: 44, net: 50, neg: 56, com: 6, reg: ['MZ', 'ZA', 'PT', 'FR', 'BE'], d: 'Antigo internacional moçambicano. Cuida de jogadores africanos na Europa e das suas famílias.', st: 'proximo', min: 4 },
};
function hireAgent(id) { const a = AGENTS[id]; S.ag = { id, ...a, d: S.day, tr: 60 }; note(`${a.n} passa a representar-te. Comissão de ${a.com}%.`, 'bom'); mem(`Passou a ser representado por ${a.n}.`, 3, 'agente'); }

// ── Oportunidades para quem procura clube ──
function mkOpp(kind, club, d, o = {}) { const x = { id: (S.oppN = (S.oppN || 0) + 1), kind, k: club, d, st: 'open', lvl: club != null ? strOf(club) : o.lvl, via: o.via || '', cost: o.cost || 0, t: o.t || '' }; S.opps.push(x); return x; }
const FERIAS = [1224, 1225, 1226, 1231, 101], LONGE = /Santa Clara|Farense|Portimonense|Louletano|Évora/; // longe de casa para um Sub-19
function freeDay(a, b) { for (let i = 0; i < 40; i++) { const d = ri(a, b); if (!S.opps.some(o => o.st === 'acc' && Math.abs(o.d - d) < 1) && D.wd(d) !== 0 && !FERIAS.includes(D.m(d) * 100 + D.dd(d))) return d; } return b + 1; }
function oppTick() {
  if (S.club) return; const n = S.day, m = D.m(n); if (S.opps.filter(o => o.st === 'open' && o.d > n).length >= 3) return; const y19 = S.w.sy - 2009 + (m >= 4 && m < 7 ? 1 : 0) <= 18; const season = m >= 4 && m <= 8 ? .16 : m === 1 ? .15 : .065;
  if (!chance(season + S.p.rep * .003)) return; const o = ovr(); const T = y19 ? ['S19'] : ['A', 'S23']; const lv = pick([-6, -3, -1, 1, 3, 5]); const el = CLUBS.filter(c => c.c === 'PT' && T.includes(c.team) && (y19 || clubLg(c.i) !== 'PT1') && Math.abs(strOf(c.i) - (o + lv)) < 3 && !(S.flags['rej' + c.i] > n - 120)); if (!el.length) return; const c = wpick(el, x => ['J2N', 'J1N'].includes(clubLg(x.i)) ? .25 : 1);
  const d = freeDay(n + 4, n + 16); const x = mkOpp('trial', c.i, d, { via: pick(['captação aberta', 'recomendação', 'anúncio do clube']) }); note(`Nova oportunidade: ${cName(c.i)}, ${D.mid(d)}.`, 'bom'); return x;
}
function requestChance(k) { return sig((ovr() - strOf(k) + S.p.rep * .22 + (S.rel.anselmo > 60 ? 1.8 : 0) + (S.ag ? S.ag.net / 22 : 0) - 1.1) / 2.6); }
function requestTrial(k) { S.flags.pedido = S.day; const p = requestChance(k); if (chance(p)) { const d = freeDay(S.day + 4, S.day + 13); const x = mkOpp('trial', k, d, { via: 'pedido teu' }); x.st = 'acc'; note(`${cName(k)} aceitou ver-te: ${D.mid(d)}.`, 'bom'); return { ok: 1, d }; } S.flags['rej' + k] = S.day; psy('resiliencia', .5); return { ok: 0 }; }
function trialScore(op, M) { const T = strOf(op.k); return (ovr() - T) * .26 + (M.rat - 6.5) * 1.7 - 1.65 + (op.via === 'recomendação' || op.bonus ? .45 : 0) + gauss(0, .6); }
