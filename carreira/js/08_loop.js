'use strict';
// ───────────────────────── Fim do jogo, relatório, calendário, época, prémios ─────────────────────────
function newSeasonRec() { return { y: S.w.sy, k: S.club ? S.club.id : null, L: [0, 0, 0, 0, 0], E: [0, 0, 0, 0, 0], C: [0, 0, 0, 0, 0], N: [0, 0, 0, 0, 0], F: [0, 0, 0, 0, 0], tro: [], aw: [], inj: 0, min: 0, mRat: [], mMin: 0, o0: round1(ovr()), o1: 0, dq: [0, 0], best: 0, trials: 0, ks: [] }; }
const COMPK = { L: 'Campeonato', E: 'Europa', C: 'Taça', N: 'Selecção', F: 'Particulares' };
const sTot = (c, keys = ['L', 'E', 'C']) => keys.reduce((t, k) => t.map((v, i) => v + c[k][i]), [0, 0, 0, 0, 0]);

const RECO = { scan: 'scanning', decis: 'decisao', press: 'pressaoRec', drible: 'cones', final: 'finaliza', def: 'posicEx', passe: 'passe', res: 'resistEx', pr: 'pressaoEx', run: 'semBolaEx', comp: 'pressSim', cruz: 'cruza' };
function report(M) {
  const s = M.st, dq = M.dec; const good = dq.filter(d => d.dq >= .7).length, tot = dq.length || 1; const gr = good / tot; const P = [], N = [], R = [];
  const add = (a, v, t, r) => a.push([v, t, r]);
  if (s.scanM >= 2) { const q = s.scanN / s.scanM; if (q >= .7) add(P, q * 1.1, `Olhaste à volta antes de receber: ${s.scanN} de ${s.scanM} olhares possíveis.`); else if (q < .45) add(N, 1.3 - q, `Recebeste às cegas. Usaste ${s.scanN} de ${s.scanM} olhares possíveis.`, 'scan'); }
  if (tot >= 4) { if (gr >= .65) add(P, gr, `Boas escolhas em ${good} de ${tot} situações.`); else if (gr < .45) add(N, 1 - gr, `Escolheste a melhor solução só em ${good} de ${tot} situações.`, 'decis'); }
  if (s.uP >= 2) { const q = s.uPok / s.uP; if (q >= .65) add(P, q, `Saíste da pressão ${s.uPok} vezes em ${s.uP}.`); else if (q < .4) add(N, 1.05 - q, `Sob pressão perdeste o fio: ${s.uP - s.uPok} bolas em ${s.uP}.`, 'press'); }
  if (s.g) add(P, 1.6 + s.g * .3, s.g > 1 ? `${s.g} golos.` : 'Marcaste.'); if (s.as) add(P, 1.4, plural(s.as, 'assistência', 'assistências') + '.'); if (s.ch >= 2) add(P, .9, `${s.ch} ocasiões criadas.`); if (s.prog >= 3) add(P, .8, `${s.prog} acções que fizeram a equipa avançar.`);
  if (s.drA >= 2) { if (s.drC / s.drA >= .6) add(P, .85, `${s.drC} dribles ganhos em ${s.drA}.`); else if (s.drC / s.drA < .35) add(N, .75, `${s.drA - s.drC} dribles perdidos em ${s.drA}.`, 'drible'); }
  if (s.defOk >= 2) add(P, .8, `${s.defOk} acções defensivas úteis.`); if (s.defA >= 2 && s.defOk / s.defA < .4) add(N, .8, 'Chegaste tarde aos duelos defensivos.', 'def'); if (s.prA >= 2 && s.prOk === 0) add(N, .6, 'A pressão saiu fora de tempo.', 'pr');
  if (s.loss >= 3) add(N, .7 + s.loss * .08, `${s.loss} perdas de bola.`, 'press'); if (s.lossOwn) add(N, 1.1, `${plural(s.lossOwn, 'perda', 'perdas')} no nosso meio-campo.`, 'passe'); if (M.en < 34 && M.mt > 55) add(N, .85, 'Acabaste sem pernas.', 'res'); if (s.sh >= 3 && !s.g) add(N, .6, `${s.sh} remates, nenhum golo.`, 'final'); if (s.runs === 0 && M.mt > 60 && M.pos !== 'CM') add(N, .55, 'Pediste tudo no pé. Faltou atacar o espaço.', 'run'); if (M.red) add(N, 3, 'Expulsão.', 'comp');
  if (!P.length) add(P, .2, 'Trabalhaste sem te esconderes.'); if (!N.length) add(N, .2, 'Pouco a apontar. Repete.', null);
  const err = dq.filter(d => d.b && d.dq < .5).sort((a, b) => a.dq - b.dq || a.rp - b.rp).slice(0, 3).sort((a, b) => a.m - b.m).map(d => ({ m: d.m, t: `${GN[d.k]}. Escolheste «${d.o}»${d.bl ? ', sem teres olhado' : ''}. Havia melhor: «${d.b}».` }));
  P.sort((a, b) => b[0] - a[0]); N.sort((a, b) => b[0] - a[0]); for (const x of N) if (x[2] && RECO[x[2]] && !R.includes(RECO[x[2]])) R.push(RECO[x[2]]); if (!R.length) R.push(RECO[{ CM: 'scan', CAM: 'passe', LW: 'drible', ST: 'final' }[M.pos]]);
  return { P: P.slice(0, 3).map(x => x[1]), N: N.slice(0, 3).map(x => x[1]), E: err, R: R.slice(0, 3), gr };
}
const COACHQ = {
  hi: { exigente: ['Hoje, sim. Amanhã quero igual no treino.', 'Foi bom. Não te habitues a ouvi-lo.'], paternal: ['Orgulhoso de ti, rapaz. Vai para casa e conta à família.', 'Viste o que acontece quando jogas solto?'], distante: ['O adjunto diz-te: "O mister gostou."', 'Um aceno de cabeça no corredor. Vindo dele, é muito.'], motivador: ['É este jogador que eu quero todas as semanas!', 'Quando jogas assim, os outros correm mais.'], teimoso: ['Cumpriste o que pedi. Era isso.', 'Afinal tinhas isso aí dentro.'] },
  mid: { exigente: ['Cumpriste. Cumprir não chega.', 'Houve meia dúzia de lances bons. Quero vinte.'], paternal: ['Certinho. Tens mais para dar, com calma.', 'Não foi brilhante e não faz mal.'], distante: ['Nenhum comentário.', 'O adjunto entrega-te uma folha com três linhas.'], motivador: ['Falta-te acreditar dez minutos mais cedo!', 'Está quase, sente-se.'], teimoso: ['Fizeste o teu papel.', 'Na próxima, mais perto do médio, como te disse.'] },
  lo: { exigente: ['Isto não é nível. Vê o vídeo antes de falarmos.', 'Se é para jogar assim, há quem queira o lugar.'], paternal: ['Todos temos dias destes. O que conta é terça-feira.', 'Levanta a cabeça. Falamos amanhã.'], distante: ['Passa por ti sem parar.', 'O teu nome não é dito na palestra. Percebeste.'], motivador: ['Esse não eras tu. Quero o outro de volta.', 'Uma má tarde não manda em ninguém.'], teimoso: ['Não ouviste nada do que te pedi.', 'Assim não dá para insistir em ti.'] },
};

function finishMatch(M) {
  const s = M.st, a = S.p.a, L = lvlOf(M), mins = M.mt; const res = M.gm > M.go ? 1 : M.gm < M.go ? -1 : 0; M.res = res; M.rep = null;
  if (mins > 0) {
    const f = mins / 90; const n = Math.round({ CM: 44, CAM: 34, LW: 26, ST: 18 }[M.pos] * f * rr(.8, 1.2) * clamp(1 + (M.sMy - M.sOp) / 60, .7, 1.4)); const acc = clamp(.78 + (sk(M, { pCurto: 5, compost: 2, decis: 2, toque: 1 }) - L) * .006, .58, .94); const c = Math.round(n * clamp(acc + gauss(0, .03), .5, .97)); s.pA += n; s.pC += c; s.prog += Math.round(n * .045 * clamp(1 + (a.visao - L) / 60, .5, 1.6)); s.loss += Math.round((n - c) * .35); s.duA += Math.round(5 * f + rnd() * 2); s.duW += Math.round((5 * f + rnd() * 2) * clamp(.46 + (a.protec + a.forca - 2 * L) / 260, .2, .75)); s.duW = Math.min(s.duW, s.duA); s.defOk += Math.round(f * rr(.4, 2.2)); s.defA = Math.max(s.defA, s.defOk); s.km = round1(mins * (.098 + a.resist * .00018 + (M.pos === 'CM' ? .006 : 0)) + rr(-.2, .2)); s.spr = Math.round(f * (M.pos === 'CM' ? 11 : 19) * rr(.75, 1.25));
    const eff = sk(M, POS[M.pos].w); const base = 6.12 + clamp((eff - L) / 18, -.9, .7) * Math.min(1, .35 + mins / 75) + gauss(0, .17 + (70 - a.consist) * .002);
    M.rat = round1(clamp(base + (M.rp > 0 ? M.rp * .5 : M.rp * .75) + (res > 0 ? .14 : res < 0 ? -.12 : 0) + M.day * .17 - { LW: 0, CAM: .05, CM: .13, ST: .16 }[M.pos], 2.4, 10)); M.rep = report(M); M.taskOk = M.task.map(t => !!TASKS[t].c(s)); const q = M.rat >= 7.1 ? 'hi' : M.rat >= 6.1 ? 'mid' : 'lo'; M.quote = pick(COACHQ[q][M.coach.pe]);
  } return M;
}
// Guarda o jogo na carreira e mexe com tudo o resto
function commitMatch(M) {
  const i = M.info, c = S.car.cur, p = S.p, s = M.st, mins = M.mt, K = M.nt ? 'N' : M.tr || i.t === 'F' ? 'F' : i.t; const L = lvlOf(M);
  const last = { d: S.day, t: K, my: M.myN, op: M.opN, ok: M.opp, gf: M.gm, ga: M.go, m: mins, g: s.g, a: s.as, r: M.rat, h: M.home ? 1 : 0, cid: i.cid || i.e || (i.tour ? 'tour' : ''), st: i.st ?? null };
  if (mins > 0) {
    const r = c[K]; r[0]++; r[1] += s.g; r[2] += s.as; r[3] += mins; r[4] += M.rat; c.min += mins; c.mMin = (c.mMin || 0) + mins; c.mRat.push(M.rat); c.dq[0] += M.dec.filter(d => d.dq >= .7).length; c.dq[1] += M.dec.length; if (M.rat > c.best) c.best = M.rat;
    if (K !== 'F' && K !== 'N') { const cl = S.car.clubs[S.car.clubs.length - 1]; cl.m++; cl.g += s.g; cl.as += s.as; S.club.gp++; } if (K === 'N') { if (S.nt.lvl === 'U20') S.car.nt.u20++; else { S.car.nt.c++; S.car.nt.g += s.g; S.car.nt.as += s.as; } }
    p.forma.push(M.rat); if (p.forma.length > 10) p.forma.shift(); const f = mins / 90;
    // Desenvolvimento em jogo
    const w = POS[M.pos].w; const e = {}; for (const k in w) e[k] = w[k] / POS[M.pos].sum; for (const k of ['resist', 'concen', 'consist', 'compost']) e[k] = (e[k] || 0) + .05; const ch = 1 + clamp((L - ovr()) / 14, -.4, .35) + (M.rat > 7 ? .12 : 0); const g = trainGain(e, 2.5 * f, ch); for (const k in g) S.mGain[k] = (S.mGain[k] || 0) + g[k]; addAttr('consist', M.rat > 6.4 ? .05 * f : -.02);
    S.todayLoad = (S.todayLoad || 0) + mins * 7.3 + 60; p.c.R = clamp(p.c.R + mins * .085);
    const d = M.rat - 6.45; psy('confianca', d * 4.2 * Math.min(1, .4 + f)); psy('autocrenca', d * 1.1); psy('motivacao', d * 1.2 + (s.g ? 1.2 : 0)); if (M.imp > .6) { psy('pressao', M.rat > 6.4 ? 2.2 : .6); addAttr('compost', .12); } if (M.rat < 5.6) psy('resiliencia', .8);
    if (S.club && !M.nt && K !== 'F') { const t = S.club; t.trust = clamp(t.trust + d * 2.3 * Math.min(1, mins / 55) + M.taskOk.reduce((x, o) => x + (o ? .8 : -.45), 0)); t.team = clamp(t.team + (M.res > 0 ? .5 : M.res < 0 ? -.3 : 0) + d * .5); if (M.cards === 1 && !M.red) { t.yel++; if (t.yel % 5 === 0) { t.sus = 1; note('Quinto amarelo. Falhas o próximo jogo.', 'mau'); } } if (M.red) { t.sus = ri(1, 2); note(`Expulso. Suspenso ${plural(t.sus, 'jogo', 'jogos')}.`, 'mau'); psy('emocional', -3); } }
    const capR = clamp((L - 38) * 1.55 + (ovr() - L) * 1.5, 3, 100), mult = K === 'F' ? .35 : 1; if (p.rep < capR) addRep((M.rat - 6.2) * f * .42 * mult * (1 - p.rep / capR) + s.g * .05 * mult); else if (M.rat < 5.8) addRep(-.06);
    p.fol = Math.round(p.fol * (1 + Math.max(-.004, (M.rat - 6.3) * .006 + s.g * .012 + s.as * .006)) + Math.max(0, (L - 44)) ** 2 * .35 * f * Math.max(.2, M.rat - 5.8) * mult);
    if (K !== 'F' || M.trScout) scoutMatch(M, L); if (M.hurt) injure('jogo');
    if (K !== 'F') { const R = S.car.recs; if (s.g >= 3) { R.hat = (R.hat || 0) + 1; mem(`${s.g} golos frente a ${M.opN}.`, 5, 'jogo'); S.p.fol = Math.round(S.p.fol * 1.04); } if (!S.car.best || M.rat > S.car.best.r || (M.rat === S.car.best.r && M.imp > (S.car.best.i || 0))) S.car.best = { ...last, i: M.imp }; if (!S.car.worst || M.rat < S.car.worst.r) S.car.worst = { ...last, i: M.imp }; if (!S.flags.estreia) { S.flags.estreia = S.day || 1; mem(`Estreia oficial, frente a ${M.opN}. Nota ${dec(M.rat)}.`, 8, 'marco'); S.q.push({ k: 'ev', id: 'estreia' }); } if (s.g && !S.flags.golo1) { S.flags.golo1 = S.day || 1; mem(`Primeiro golo oficial, frente a ${M.opN}.`, 8, 'marco'); S.q.push({ k: 'ev', id: 'golo1' }); } if (M.imp >= .7 && M.rat >= 8.2) mem(`Grande noite frente a ${M.opN}: nota ${dec(M.rat)}${s.g ? ', ' + plural(s.g, 'golo', 'golos') : ''}.`, 6, 'jogo'); if (M.imp >= .7 && M.rat < 5.2) mem(`Noite difícil frente a ${M.opN}: nota ${dec(M.rat)}.`, 3, 'jogo'); }
  } else if (M.sel === 'sup') { psy('motivacao', -1.2); psy('resiliencia', .3); }
  S.car.matches.push(last); S.lastMatch = { ...last, st2: s, rep: M.rep, task: M.task, taskOk: M.taskOk, quote: M.quote, coach: M.coach.n, dec: M.dec, pos: M.pos, sel: M.sel, ent: M.ent, out: M.out, comp: matchComp(i), cards: M.cards, red: M.red, en: Math.round(M.en), tr: M.tr ? 1 : 0 };
  S.reps = S.reps || []; if (mins > 0) { S.reps.unshift(S.lastMatch); if (S.reps.length > 8) S.reps.pop(); } S.prep = 0;
  if (i.t === 'C') cupResult(i, M.gm, M.go, chance(.5)); if (i.t === 'N') ntResult(i, M.gm, M.go); if (i.t !== 'N' && i.t !== 'F') S.todayRes = M.home ? [M.gm, M.go] : [M.go, M.gm]; S.todayMatch = null;
}
function matchComp(i) { return i.t === 'L' ? `${compName(i.cid)}, jornada ${i.rd}` : i.t === 'E' ? `${EUN[i.e]}, ${KON[i.st]}${i.leg != null && i.st !== 'f' ? (i.leg ? ', 2.ª mão' : ', 1.ª mão') : i.st === 'lp' ? ` ${i.rd}` : ''}` : i.t === 'C' ? `${TACA[S.w.cup?.c || 'PT']}, ${CUPR[i.st]}` : i.t === 'N' ? i.n : i.n || 'Jogo particular'; }

// ── Que jogo há neste dia ──
function matchOn(n = S.day) {
  const nt = ntMatchOn(n); if (nt) return nt; if (!S.club || S.club.out || S.nt.called) return null; return euMatchOn(n, S.club.id) || cupMatchOn(n) || leagueMatchOn(n, S.club.id);
}
function nextMatch() {
  for (let d = S.day; d < S.day + 45; d++) { const nt = ntMatchOn(d); if (nt) return { ...nt, d }; if (S.club && !S.club.out) { const m = euMatchOn(d, S.club.id) || (S.w.cup && S.w.cup.r === cupDates(S.w.sy).indexOf(d) && S.w.cup.alive ? cupMatchOn(d) : null); if (m) return { ...m, d }; const l = leagueMatchOn(d, S.club.id); if (l) return { ...l, d }; } } return S.club && !S.club.out ? nextLeagueMatch(S.club.id, S.day) : null;
}

// ── Selecção de Moçambique ──
function ntSquadLvl() { const o = ovr(), st = S.w.nt['Moçambique']; if (!S.flags.fpf && !S.club) return null; if (S.club && S.club.reg.s !== 'ok') return null; if (!S.club) return null; const a = CLUBS[S.club.id].team; if (o >= st - 4.5 && (a !== 'S19' || o > st)) return 'A'; if (S.w.sy - 2009 <= 19 && o >= 49.5) return 'U20'; return null; }
function ntTick(n) {
  const w = ntWindow(n); const T = S.nt.tour;
  if (w && n === w.a && !S.p.inj) { const l = ntSquadLvl(); const q = S.w.ntq; if (l && chance(l === 'A' ? .93 : .6)) { const U = l === 'U20'; const left = q.tot - q.r; const ds = w.ds.slice(0, U ? 2 : w.ds.length); S.nt.lvl = l; S.nt.called = { k: w.k, lvl: l, ds, m: ds.map((d, i) => { const qf = !U && i < left; const op = qf && qOpp(q, q.r + i) ? qOpp(q, q.r + i) : pick(AFR.slice(1, 36)); return { d, opp: op, off: qf ? 1 : 0, home: chance(.5) ? 1 : 0, done: 0 }; }) }; S.q.push({ k: 'ev', id: S.flags['nt' + l] ? 'convocatoria' : 'convocatoria1', a: { l } }); } else simQual(w); }
  if (w && n === w.ds[w.ds.length - 1] + 1) S.nt.called = null; if (!w && S.nt.called && !S.nt.called.tour) S.nt.called = null;
  tourTick(n);
}
const qOpp = (q, r) => q.opp[r - (q.tot - q.opp.length)]; // a lista pode começar a meio do grupo
function simQual(w) { const q = S.w.ntq; for (let i = 0; i < w.ds.length && q.r < q.tot; i++) { const op = qOpp(q, q.r) || pick(AFR.slice(1)); const [x, y] = simNT(S.w.nt['Moçambique'], NT[op] || 70, 0); q.p += x > y ? 3 : x === y ? 1 : 0; q.r++; news(`Moçambique ${x}-${y} ${op} (${q.n}, apuramento).`, 1, 'selecção'); } qualEnd(); }
function qualEnd() { const q = S.w.ntq; if (q.r < q.tot || q.done) return; q.done = 1; q.ok = q.p >= q.need; news(q.ok ? `Moçambique está apurado para o ${q.n}.` : `Moçambique falha o apuramento para o ${q.n}.`, 3, 'selecção'); if (q.ok && S.nt.called && S.nt.lvl === 'A') { mem(`Ajudou Moçambique a apurar-se para o ${q.n}.`, 8, 'seleccao'); addRep(1); S.q.push({ k: 'ev', id: 'apurados', a: { n: q.n, wc: q.k === 'wc' } }); } }
function newQual(y) { const c = nextCycle(y); const tot = c.k === 'wc' ? 10 : 6; S.w.ntq = { k: c.k, y: c.y, n: c.k === 'wc' ? `Mundial ${c.y}` : `CAN ${c.y}`, p: 0, r: 0, tot, need: c.k === 'wc' ? 20 : 9, opp: (g => g.concat(g.slice().reverse()))(shuffle(AFR.slice(1, 42)).slice(0, tot / 2)) }; }
function ntMatchOn(n) {
  const c = S.nt.called; if (c && c.m) { const m = c.m.find(x => x.d === n && !x.done); if (m) { const U = c.lvl === 'U20'; return { t: 'N', opp: m.opp, home: !!m.home, sMy: S.w.nt['Moçambique'] - (U ? 15 : 0), sOp: (NT[m.opp] || 70) - (U ? 15 : 0), n: U ? 'Selecção Sub-20, particular' : m.off ? `${S.w.ntq.n}, apuramento` : 'Selecção, particular', ref: m }; } }
  const T = S.nt.tour; if (T && T.in && T.alive && T.ds[T.i] === n) return { t: 'N', tour: 1, opp: T.op[T.i], home: false, neu: true, sMy: S.w.nt['Moçambique'], sOp: NT[T.op[T.i]], n: `${T.n}, ${T.st[T.i]}` }; return null;
}
function ntResult(i, g, c) { if (i.ref) { i.ref.done = 1; const m = S.nt.called && S.nt.called.m.find(x => x.d === S.day); if (m) m.done = 1; if (i.ref.off) { const q = S.w.ntq; q.p += g > c ? 3 : g === c ? 1 : 0; q.r++; qualEnd(); } } else if (i.tour) tourRes(g, c); }
function tourTick(n) {
  const q = S.w.ntq; const y = D.y(n);
  if (D.m(n) === 6 && D.dd(n) === 12 && q.y === y && q.done) {
    const wc = q.k === 'wc'; const t0 = n + (wc ? 1 : 7); if (q.ok) { const big = Object.keys(NT).filter(x => x !== 'Moçambique'); const pool = wc ? big.filter(x => NT[x] > 74) : AFR.slice(1, 26); const op = shuffle(pool).slice(0, 3); const inn = !S.p.inj && ntSquadLvl() === 'A'; S.nt.tour = { n: q.n, wc, y, i: 0, alive: 1, in: inn, p: 0, gd: 0, op, ds: [t0 + 2, t0 + 7, t0 + 12], st: ['1.º jogo do grupo', '2.º jogo do grupo', '3.º jogo do grupo'] }; if (inn) { S.nt.called = { tour: 1 }; S.nt.lvl = 'A'; S.q.push({ k: 'ev', id: 'fasefinal', a: { n: q.n, wc, op } }); } } else worldTour(q); 
  }
  const T = S.nt.tour; if (T && T.alive && T.ds[T.i] === n - 1 && !T.in) { const [g, c] = simNT(S.w.nt['Moçambique'], NT[T.op[T.i]], 1); tourRes(g, c); } if (T && !T.alive && !T.done) { T.done = 1; S.nt.called = null; worldTour(q, T.won); S.nt.tour = null; newQual(y); }
  if (D.m(n) === 7 && D.dd(n) === 20 && q.y === y && !S.nt.tour) newQual(y);
}
function tourRes(g, c) {
  const T = S.nt.tour; const op = T.op[T.i]; news(`${T.n}: Moçambique ${g}-${c} ${op}.`, 2, 'selecção'); const KO = T.wc ? ['16-avos-de-final', 'oitavos-de-final', 'quartos-de-final', 'meia-final', 'final'] : ['oitavos-de-final', 'quartos-de-final', 'meia-final', 'final'];
  if (T.i < 3) { T.p += g > c ? 3 : g === c ? 1 : 0; T.gd += g - c; T.i++; if (T.i === 3) { if (T.p >= 4 || (T.p === 3 && T.gd >= 0)) { addKO(T, KO); note(`Moçambique passa a fase de grupos: ${T.n}.`, 'bom'); } else { T.alive = 0; note(`Moçambique cai na fase de grupos: ${T.n}.`, 'mau'); } } return; }
  const win = g > c || (g === c && chance(.5)); const k = T.i - 3; if (!win) { T.alive = 0; note(`Moçambique eliminado (${T.st[T.i]}) na prova ${T.n}.`, 'mau'); mem(`${T.n}: ${T.st[T.i]} com Moçambique.`, 5 + k, 'seleccao'); return; } if (T.st[T.i] === 'final') { T.alive = 0; T.won = 1; if (T.in) { S.car.trophies.push({ y: S.w.sy, n: T.n, k: null, d: S.day, e: 1 }); S.car.cur.tro.push(T.n); addRep(T.wc ? 15 : 6); mem(`Campeão: ${T.n}, por Moçambique.`, 10, 'titulo'); S.q.push({ k: 'ev', id: 'campeao', a: { n: T.n } }); } news(`Moçambique ganha o ${T.n}. Maputo não dorme.`, 5, 'selecção'); return; } T.i++; addKO(T, KO);
}
function addKO(T, KO) { const k = T.i - 3; const st = KO[k]; const pool = (T.wc ? Object.keys(NT).filter(x => NT[x] > 76) : AFR.slice(1, 18)).filter(x => !T.op.includes(x)); T.op.push(wpick(pool, x => Math.exp((NT[x] - 78) / (7 - k))) || pool[0]); T.ds.push(T.ds[T.ds.length - 1] + ri(4, 5)); T.st.push(st); }
function worldTour(q, won) { const wc = q.k === 'wc'; const pool = wc ? Object.keys(NT) : AFR; const w = won ? 'Moçambique' : wpick(pool.filter(x => x !== 'Moçambique'), x => Math.exp(((S.w.nt[x] || NT[x]) - 85) / 2.6)); S.w.champs[q.y] = S.w.champs[q.y] || {}; S.w.champs[q.y][wc ? 'wc' : 'can'] = w; S.w.lastWin = { k: q.k, w, y: q.y }; if (!won) news(`${w} ganha o ${q.n}.`, 3, 'selecção'); }

// ── Vida do clube por mês ──
function clubMonth() {
  const c = S.club; if (!c) return; for (const r of c.riv) { r.f = clamp(lerp(r.f, gauss(6.6, .35), .5), 5.6, 7.6); if (r.a < 22) r.o = round1(r.o + rr(0, .3)); }
  if (chance(.02) && c.gp > 4) { const old = c.coach; S.w.cn[c.id] = (S.w.cn[c.id] || 0) + 1; c.coach = coachOf(c.id); c.trust = clamp(48 + philFit(c.coach.ph) * 3); S.q.push({ k: 'ev', id: 'novoMister', a: { old: old.n } }); news(`${cName(c.id)} muda de treinador: sai ${old.n}, entra ${c.coach.n}.`, 1, 'clubes'); }
  const i = ri(0, CLUBS.length - 1); if (CLUBS[i].team === 'A' && i !== c.id && chance(.8)) worldSack(); promoCheck();
}
function worldSack() { const el = CLUBS.filter(c => c.team === 'A' && strOf(c.i) > 74 && (!S.club || c.i !== S.club.id)); const c = pick(el); const o = coachOf(c.i).n; S.w.cn[c.i] = (S.w.cn[c.i] || 0) + 1; news(`${cName(c.i)} troca de treinador: ${o} sai, ${coachOf(c.i).n} assume.`, 1, 'clubes'); }
function promoCheck() { // subir dentro do clube
  const c = S.club; if (!c || c.con.loan || S.p.inj || c.reg.s !== 'ok') return; const f = family(c.id), t = CLUBS[c.id].team, o = ovr(); const up = f.map(i => CLUBS[i]).filter(x => strOf(x.i) > strOf(c.id) + .5 && (x.team === 'A' || (x.team === 'S23' && t === 'S19'))).sort((a, b) => strOf(a.i) - strOf(b.i))[0]; if (!up) return; const gap = strOf(up.i) - o; if (S.flags.promoD && S.day - S.flags.promoD < 60) return;
  if (gap < (age() < 20 ? 6.5 : 4.5) && c.trust > 52 && c.gp >= 5 && chance(gap < 2 ? .6 : .26)) { S.flags.promoD = S.day; S.q.push({ k: 'ev', id: 'sobes', a: { to: up.i } }); }
}

// ── Viragem de época ──
function seasonAwards() { // início de Junho
  const w = S.w, y = w.sy, c = S.car.cur, big = ['EN1', 'ES1', 'DE1', 'IT1', 'FR1']; const me = S.club ? { n: S.p.nome, k: S.club.id, g: c.L[1], a: c.L[2], m: c.L[0], r: c.L[0] ? c.L[4] / c.L[0] : 0 } : null; const won = [], scale = S.club ? clamp((LG[clubLg(S.club.id)].f - 42) / 40, .12, 1) : .12; const win = (id, txt, rep, wgt = 6) => { S.car.awards.push({ y, n: txt, d: S.day }); c.aw.push(txt); addRep(id === 'bota' || id === 'ucl' ? rep : rep * scale); mem(`Prémio: ${txt}.`, wgt, 'premio'); won.push(txt); };
  const lgme = S.club && clubLg(S.club.id);
  if (lgme && me.m >= 12) {
    const T = scorers(lgme, 3)[0]; const ln = LG[lgme].n; const young = age() <= 21; const avgs = w.stars.filter(s => clubLg(s.k) === lgme && s.s[0] > 10).map(starAvg); const bestO = Math.max(6.9, ...avgs); const top = T && T.me && me.g >= 9 && (avgs.length > 2 || me.g >= me.m * .6); const isY = YOUTH.has(lgme) || CLUBS[S.club.id].team !== 'A';
    if (top) win('ms', `Melhor marcador, ${ln}`, isY ? 1 : 2.5); if (me.r > 7.05 && me.r + c.L[1] * .018 > bestO + (isY ? 0 : .02) + .25 * rnd()) win('mj', `Jogador do ano, ${ln}`, isY ? 1.2 : 3, 7); if (young && !isY && me.r > 6.85 && me.m > 18 && chance(.65)) win('jv', `Jovem do ano, ${ln}`, 1.5); if (me.r > 6.95 && me.m > 18 && chance(clamp((me.r - 6.8) * 1.6, .2, .95))) win('xi', `Onze do ano, ${ln}`, isY ? .5 : 1.2, 4);
  }
  // Bota de Ouro europeia: golos com coeficiente por campeonato
  const E = w.stars.filter(s => EUSLOTS[clubLg(s.k)]).map(s => ({ n: s.n, k: s.k, v: s.s[1] * (big.includes(clubLg(s.k)) ? 2 : 1.5), g: s.s[1] })); if (me && EUSLOTS[lgme]) E.push({ n: S.p.nome, k: me.k, v: me.g * (big.includes(lgme) ? 2 : 1.5), g: me.g, me: 1 }); E.sort((a, b) => b.v - a.v); w.shoe = E.slice(0, 5); if (E[0]) { news(`Bota de Ouro europeia: ${E[0].n}, ${E[0].g} golos.`, 2, 'prémios'); if (E[0].me) win('bota', 'Bota de Ouro europeia', 5, 9); }
  // Pontuação para a Bola de Ouro
  const uc = w.eu.UCL; const bo = []; for (const s of w.stars) { const lg = clubLg(s.k), tl2 = big.includes(lg) ? 1 : EUSLOTS[lg] ? .72 : .55; const g = s.s[1] + s.e[1], a = s.s[2] + s.e[2]; if (s.o < 80 && g < 25) continue; let v = (s.o - 80) * 2.3 + (g * .5 + a * .38) * tl2 + (starAvg(s) - 7) * 13 * tl2 + gauss(0, 3.2); if (uc.win === s.k) v += 13; else if (uc.fin && uc.fin.includes(s.k)) v += 6; if ((w.champs[y] || {})[lg] === s.k) v += 6 * tl2; if (w.lastWin && w.lastWin.y === y + 1 && w.lastWin.w === NATN[s.c]) v += w.lastWin.k === 'wc' ? 12 : 3; if (['DC', 'LD', 'LE', 'MD'].includes(s.p)) v -= 2; bo.push({ n: s.n, k: s.k, v, y: s.y }); }
  if (me) { const T = sTot(c), tl2 = big.includes(lgme) ? 1 : EUSLOTS[lgme] ? .72 : .5; if (CLUBS[S.club.id].team === 'A' && ovr() > 74) { let v = (ovr() - 80) * 2.3 + (T[1] * .5 + T[2] * .38) * tl2 + ((T[0] ? T[4] / T[0] : 6) - 7) * 13 * tl2 + (S.p.img - 50) * .06; if (uc.win === me.k) v += 13; else if (uc.fin && uc.fin.includes(me.k)) v += 6; if ((w.champs[y] || {})[lgme] === me.k) v += 6 * tl2; if (c.tro.some(t => /Mundial/.test(t))) v += 18; else if (c.tro.some(t => /CAN/.test(t))) v += 7; bo.push({ n: S.p.nome, k: me.k, v, y: 2009, me: 1 }); } if (uc.win === me.k && c.E[0] > 6) { const best = Math.max(...w.stars.filter(s => s.k === uc.win).map(s => s.e[1] * 1 + s.e[2] * .6), 0); if (c.E[1] + c.E[2] * .6 + (c.E[4] / c.E[0] - 7) * 3 > best * .85) win('ucl', 'Jogador da época da Liga dos Campeões', 4, 9); } }
  bo.sort((a, b) => b.v - a.v); w.bo = { y, l: bo.slice(0, 30) }; if (won.length) S.q.push({ k: 'ev', id: 'premio', a: { n: won.length === 1 ? won[0] : listPt(won), many: won.length } });
}
function ballon() { // fim de Outubro
  const b = S.w.bo; if (!b || b.done) return; b.done = 1; const W = b.l[0]; (S.w.champs[b.y] = S.w.champs[b.y] || {}).bo = W.n; S.w.boH = S.w.boH || []; S.w.boH.push({ y: b.y + 1, l: b.l.slice(0, 10).map(x => [x.n, x.k, x.me ? 1 : 0]) }); news(`Bola de Ouro ${b.y + 1}: ${W.n}.`, 4, 'prémios'); const i = b.l.findIndex(x => x.me); if (i >= 0) { S.car.boBest = Math.min(S.car.boBest || 99, i + 1); if (i === 0) { S.car.awards.push({ y: b.y + 1, n: 'Bola de Ouro', d: S.day }); S.car.cur.aw.push('Bola de Ouro'); addRep(10); mem('Bola de Ouro.', 12, 'premio'); } else mem(`${i + 1}.º na Bola de Ouro de ${b.y + 1}.`, i < 10 ? 6 : 4, 'premio'); S.q.push({ k: 'ev', id: 'bolaOuro', a: { p: i + 1, w: W.n } }); }
}
function goldenBoy() { const b = S.w.bo; if (!b) return; const L = b.l.filter(x => b.y + 1 - x.y <= 21); let all = S.w.stars.filter(s => b.y + 1 - s.y <= 21).map(s => ({ n: s.n, v: s.o + gauss(0, 1) })); if (S.club && b.y + 1 - 2009 <= 21) all.push({ n: S.p.nome, v: ovr() + ((forma() ?? 6.5) - 6.5) * 2, me: 1 }); all.sort((x, y) => y.v - x.v); if (!all[0]) return; news(`Golden Boy ${b.y + 1}: ${all[0].n}.`, 2, 'prémios'); if (all[0].me) { S.car.awards.push({ y: b.y + 1, n: 'Golden Boy', d: S.day }); S.car.cur.aw.push('Golden Boy'); addRep(4); mem('Prémio: Golden Boy.', 9, 'premio'); S.q.push({ k: 'ev', id: 'premio', a: { n: 'Golden Boy', id: 'gb' } }); } }
function theBest() { const b = S.w.bo; if (!b) return; const L = b.l.slice(0, 5).map(x => ({ ...x, v: x.v + gauss(0, 3) })).sort((x, y) => y.v - x.v); if (!L[0]) return; news(`FIFA The Best: ${L[0].n}.`, 2, 'prémios'); if (L[0].me) { S.car.awards.push({ y: b.y + 1, n: 'FIFA The Best', d: S.day }); S.car.cur.aw.push('FIFA The Best'); addRep(6); mem('Prémio: FIFA The Best.', 10, 'premio'); S.q.push({ k: 'ev', id: 'premio', a: { n: 'FIFA The Best', id: 'fb' } }); } const af = ['MAR', 'SEN', 'NIG', 'GAN', 'CIV', 'CMR', 'EGI', 'ANG', 'CPV', 'ARS', 'MOZ']; const A = S.w.stars.filter(s => af.includes(s.c)).map(s => ({ n: s.n, v: s.o + gauss(0, 1.4) })); if (S.club && CLUBS[S.club.id].team === 'A') A.push({ n: S.p.nome, v: ovr() + ((forma() ?? 6.5) - 6.8) * 2, me: 1 }); A.sort((x, y) => y.v - x.v); if (A[0]) { news(`Jogador Africano do Ano: ${A[0].n}.`, 2, 'prémios'); if (A[0].me) { S.car.awards.push({ y: D.y(S.day), n: 'Jogador Africano do Ano', d: S.day }); S.car.cur.aw.push('Jogador Africano do Ano'); addRep(4); mem('Prémio: Jogador Africano do Ano.', 9, 'premio'); S.q.push({ k: 'ev', id: 'premio', a: { n: 'Jogador Africano do Ano', id: 'caf' } }); } } }

function seasonRoll() { // 1 de Julho
  const w = S.w, c = S.car.cur; c.o1 = round1(ovr()); c.k = S.club ? S.club.id : c.k; delete c.mRat; delete c.mMin; S.car.seasons.push(c);
  // Classificações finais, subidas e descidas
  w.last = {}; w.cupW = {}; const fin = {}; for (const id in LG) { let o = null; if (id === 'PT3') { const s = w.c['PT3.S'], a = w.c['PT3.MA'], b = w.c['PT3.MB']; if (s) { const x = tableOrder(a), y = tableOrder(b); o = [...tableOrder(s)]; for (let i = 0; i < 6; i++) o.push(x[i], y[i]); } } else if (SPLIT[id]) { const t = w.c[id]; o = tableOrder(t); const m = w.c[id + '.M']; if (m) o = [...o.slice(0, 4), ...tableOrder(m)]; } else o = tableOrder(w.c[id]); fin[id] = o || w.teams[id].slice(); w.last[id] = fin[id]; }
  for (const id in EUSLOTS) { const cc = LG[id].c; if (id === 'EN1' || id === 'SC1') { } const ch = (w.champs[w.sy] || {})['cup' + cc]; w.cupW[id] = ch ?? wpick(fin[id].slice(0, 12), t => Math.exp((strOf(t) - 76) / 5)); }
  if (S.club) c.pos = fin[clubLg(S.club.id)].indexOf(S.club.id) + 1;
  const mv = []; for (const id in LG) { const up = LG[id].up; if (!up) continue; const rel = LG[up].rel; const P = fin[up], Q = fin[id]; const can = Q.filter(t => !(/ B$/.test(CLUBS[t].b) && (up === 'PT1' || up === 'ES1'))); const go = can.slice(0, rel), dn = P.slice(P.length - rel); go.forEach((t, i) => { const d = dn[i]; if (d == null) return; mv.push([t, id, up], [d, up, id]); }); }
  for (const [t, a, b] of mv) { w.teams[a] = w.teams[a].filter(x => x !== t); } for (const [t, a, b] of mv) { w.teams[b].push(t); w.lg[t] = b; w.st[t] += LG[b].f > LG[a].f ? 1.1 : -1.3; if (S.club && S.club.id === t) { const u = LG[b].f > LG[a].f; note(u ? `${cName(t)} sobe: ${LG[b].n}.` : `${cName(t)} desce: ${LG[b].n}.`, u ? 'bom' : 'mau'); mem(u ? `Subida de divisão com ${cName(t)}.` : `Descida de divisão com ${cName(t)}.`, 5, 'clube'); } }
  for (let i = 0; i < CLUBS.length; i++) { const b = LG[w.lg[i]].f; const tgt = lerp(CLUBS[i].s0, b, .35); w.st[i] = clamp(w.st[i] + gauss(0, 1.15) + (tgt - w.st[i]) * .1, 30, 93); }
  for (const k in w.nt) w.nt[k] = clamp(w.nt[k] + gauss(0, .8) + (NT[k] - w.nt[k]) * .12, 55, 93); if (ovr() > 76) w.nt['Moçambique'] = clamp(w.nt['Moçambique'] + .6, 55, 80);
  starsRoll(); w.sy++; w.prev = { y: w.sy - 1, sc: {} }; startComps(); initEurope(false); initCup(); S.car.cur = newSeasonRec(); if (w.tr.length > 60) w.tr = w.tr.slice(0, 60);
  // Escola
  if (S.esc.on) { const ap = S.esc.med >= 9.5; S.esc.hist.push({ ano: S.esc.ano, med: round1(S.esc.med), ok: ap }); if (ap) { S.esc.ano++; if (S.esc.ano > 12) { S.esc.on = false; S.esc.fim = round1(S.esc.med); mem(`Acabou o 12.º ano com média de ${dec(S.esc.med)}.`, 6, 'escola'); S.q.push({ k: 'ev', id: 'fim12' }); } } else { S.esc.neg++; S.q.push({ k: 'ev', id: 'chumbou' }); } S.esc.faltas = 0; }
  endOfContract();
}
function starsRoll() {
  const w = S.w; const keep = []; for (const s of w.stars) {
    const a = w.sy + 1 - s.y; if (a < 24) s.o += clamp((s.t - s.o) * rr(.18, .42), 0, 6.5); else if (a < 28) s.o += (s.t - s.o) * .3 + gauss(0, .4); else if (a < 31) s.o += gauss(-.15, .5); else s.o -= rr(.3, 1.5) + Math.max(0, a - 34) * .35; s.o = round1(clamp(s.o, 40, 97));
    const out = a >= 41 || (a >= 34 && chance((a - 32) * .09 + (s.o < 72 ? .15 : 0))); if (out) { if (s.o > 80 || s.r) news(`${s.n} termina a carreira aos ${a} anos.`, 2, 'mundo'); continue; } s.ps = [...s.s, ...s.e]; s.s = [0, 0, 0, 0]; s.e = [0, 0, 0]; keep.push(s); }
  w.stars = keep; w.sy++; for (let i = 0; i < 16; i++) addStar(pick(['EN1', 'ES1', 'DE1', 'IT1', 'FR1', 'PT1', 'NL1', 'BR1', 'AR1', 'PT1', 'BE1', 'PT2', 'MZ1', 'PT3', 'TR1']), true); w.sy--;
  if (w.stars.length > 290) { w.stars.sort((a, b) => b.o - a.o); w.stars = w.stars.slice(0, 285); } transferSummer();
}
function moveStar(s, to) { const f = s.k; s.k = to; const sq = x => Math.round(x > 110 ? 110 + (x - 110) * .42 : x); const v = sq(14 * Math.exp((s.o - 76) / 5.4) * (w => w < 24 ? 1.5 : w < 29 ? 1.1 : w < 32 ? .6 : .2)(S.w.sy + 1 - s.y)); if (s.o > 77 || s.g9) { S.w.tr.unshift({ d: S.day, n: s.n, a: f, b: to, v }); if (s.o > 84 || s.g9) news(`${s.n} troca ${cBase(f)} por ${cBase(to)}${v > 2 ? ` por ${v} M€` : ''}.`, 2, 'mercado'); } }
function transferSummer(n = 34, win) { const w = S.w; const tops = CLUBS.filter(c => c.team === 'A'); const L = shuffle(w.stars); let m = 0; for (const s of L) { if (m >= n) break; const here = strOf(s.k), a = w.sy + 1 - s.y; const d = s.o - here; if (!chance(win ? .05 : d > 4 ? .42 : d < -6 ? .4 : .09)) continue; const el = tops.filter(c => c.i !== s.k && Math.abs(strOf(c.i) - s.o + (a > 32 ? 4 : 0)) < 4.5 && c.c !== 'MZ'); const t = wpick(el, c => Math.exp((strOf(c.i) - 78) / 8) * ((c.c === 'SA' || c.c === 'US' || c.c === 'QA') ? (a > 30 ? 2.4 : .2) : 1)); if (t) { moveStar(s, t.i); m++; } } }
function endOfContract() {
  const c = S.club; if (!c) return; if (c.con.loan) { const b = c.back; if (c.gp) mem(`Fim do empréstimo a ${cName(c.id)}: ${c.gp} jogos.`, 3, 'clube'); const l = S.car.clubs[S.car.clubs.length - 1]; l.b = S.day; joinClub(b.id, b.con, roleFor(ovr() - strOf(b.id)), { quiet: 1 }); note(`Fim do empréstimo. Voltas a ${cName(b.id)}.`, ''); S.q.push({ k: 'ev', id: 'voltaEmp', a: { n: cName(b.id) } }); }
  const k = S.club; const y = S.w.sy; const t = CLUBS[k.id].team; const tooOld = (t === 'S19' && y - 2009 > 18) || (t === 'S23' && y - 2009 > 22);
  if (k.con.until <= y && !k.renewed) { const fam = family(k.id).map(i => CLUBS[i]).filter(x => x.team !== 'S19' && strOf(x.i) < ovr() + 7 && (x.team !== 'S23' || y - 2009 <= 22)).sort((a, b) => strOf(b.i) - strOf(a.i))[0]; const want = k.trust > 42 && (ovr() > strOf(k.id) - 6); if (tooOld && fam && k.trust > 46 && ovr() > strOf(fam.i) - 7) { pushOffer(mkOffer(fam.i, { via: 'teu clube' })); leaveSoft(); } else if (!tooOld && want) { pushOffer(mkOffer(k.id, { renew: 1, via: 'renovação' })); const o = S.offers[S.offers.length - 1]; if (o) o.renew = true; } else { const n = cName(k.id); leaveClub(`Fim de ligação com ${n}.`); S.q.push({ k: 'ev', id: 'dispensado', a: { n, old: tooOld } }); } }
  else if (tooOld) { const fam = family(k.id).map(i => CLUBS[i]).filter(x => x.team !== t && x.team !== 'S19' && (x.team !== 'S23' || y - 2009 <= 22)).sort((a, b) => Math.abs(strOf(a.i) - ovr()) - Math.abs(strOf(b.i) - ovr()))[0]; const con = k.con; if (fam) { joinClub(fam.i, con, roleFor(ovr() - strOf(fam.i)), { quiet: 1, team: 40 }); note(`Passas a trabalhar com ${cName(fam.i)}.`, 'bom'); } }
  if (S.club) { S.club.gp = 0; S.club.yel = 0; S.club.renewed = 0; S.club.riv = mkRivals(S.club.id); S.club.mates = mkMates(S.club.id); }
}
function leaveSoft() { const l = S.car.clubs[S.car.clubs.length - 1]; if (l && l.b == null) l.b = S.day; S.club = null; S.w.cup = null; }

// ── O dia ──
function startDay() {
  const n = S.day, [y, m, d] = D.ymd(n); if (S.over) return; S.mGain = S.mGain || {};
  if (m === 7 && d === 1) seasonRoll(); if (d === 1 && n > 0) { monthEnd(); payMonth(); clubMonth(); }
  if (D.wd(n) === 1) { weekly(); interestTick(); marketTick(); oppTick(); } dailyAge(); regDay(); ntTick(n);
  if (m === 6 && d === 8) { seasonAwards(); S.q.push({ k: 'ev', id: 'balanco' }); } if (m === 10 && d === 27) ballon(); if (m === 11 && d === 24) goldenBoy(); if (m === 12 && d === 16) theBest(); if (m === 1 && d === 20) transferSummer(8, 1);
  if (m === S.p.birth[1] && d === S.p.birth[2]) S.q.push({ k: 'ev', id: age() === 17 ? 'anos17' : age() === 18 ? 'anos18' : 'anos' });
  S.offers = S.offers.filter(o => { if (o.st !== 'open') return false; if (n > o.exp) { note(`A proposta de ${cName(o.k)} expirou.`, 'mau'); if (o.renew) { leaveClub(`Sem acordo, deixas ${cName(o.k)}.`); } return false; } return true; });
  S.opps = S.opps.filter(o => o.d >= n - 1);
  for (const o of S.opps) if (o.d === n && o.st === 'acc') S.q.push({ k: 'opp', id: o.id });
  // Jogo do dia
  const info = matchOn(n); S.todayMatch = null; S.todayRes = null;
  if (info) { if (info.t === 'N') { const str = info.sMy; const g = ovr() + (S.nt.lvl === 'U20' ? 0 : -1) - str + gauss(0, 1.6); const sel = S.p.inj ? 'fora' : g > -1.2 ? 'tit' : g > -6 ? 'sup' : chance(.5) ? 'sup' : 'fora'; S.todayMatch = { info, sel }; }
    else { const c = S.club; let sel = 'fora'; if (canPlay()) sel = S.cfg.force || selection(); else if (c.sus > 0 && c.reg.s === 'ok' && !S.p.inj) { c.sus--; sel = 'sus'; } S.todayMatch = { info, sel }; }
    if (S.todayMatch.sel === 'tit' || S.todayMatch.sel === 'sup') S.q.push({ k: 'match' }); }
  ticks(); queueEvents(n);
}
function endDay() {
  const t = S.todayMatch; if (t && (t.sel === 'fora' || t.sel === 'sus')) { const i = t.info; if (i.t === 'N') { const [g, c] = simNT(i.sMy, i.sOp, i.neu); ntResult(i, g, c); note(`Não saíste do banco. Moçambique ${g}-${c} ${i.opp}.`, ''); } else { const sc = simScore(i.h, i.a, i.neu, YOUTH.has(clubLg(S.club.id))); S.todayRes = sc; const home = i.h === S.club.id; if (i.t === 'C') cupResult(i, home ? sc[0] : sc[1], home ? sc[1] : sc[0], chance(.5)); const why = S.p.inj ? 'Vês da bancada, lesionado.' : t.sel === 'sus' ? 'Cumpres castigo.' : S.club.reg.s !== 'ok' ? 'Ainda sem inscrição, vês da bancada.' : 'Ficas fora da convocatória.'; note(`${why} ${cName(i.h)} ${sc[0]}-${sc[1]} ${cName(i.a)}.`, ''); if (t.sel === 'fora' && canPlay()) { psy('motivacao', -1.6); psy('confianca', -.8); S.club.outN = (S.club.outN || 0) + 1; } } }
  else if (t) { const M = buildMatch(t.info, t.sel); autoPlay(M); finishMatch(M); commitMatch(M); }
  runSessions(); worldDay(S.club ? S.club.id : null, S.todayRes); night(); S.prep = (S.prep || 0) * .86; S.day++; S.todayMatch = null; startDay();
}
function schoolTxt() { return S.esc.on ? `${S.esc.ano}.º ano` : 'Ensino secundário concluído'; }

// Avanço rápido: pára sempre que há uma decisão. Só simula jogos se o jogador o permitir.
function simMatchNow() { const t = S.todayMatch; const i = S.q.findIndex(x => x.k === 'match'); if (i >= 0) S.q.splice(i, 1); if (!t) return null; const M = buildMatch(t.info, t.sel); autoPlay(M); finishMatch(M); commitMatch(M); return M; }
function fastForward(days, simM, stop) { let k = 0; S.ff = simM ? 2 : 1; while (k < days && !S.over) { if (S.q.length) { if (simM && S.q[0].k === 'match') { simMatchNow(); continue; } break; } if (stop && stop()) break; endDay(); k++; } while (simM && S.q.length && S.q[0].k === 'match') simMatchNow(); S.ff = 0; return k; }
