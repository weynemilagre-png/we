'use strict';
// ───────────────────────── Motor de jogo: 22 jogadores, varrimento, decisão, execução ─────────────────────────
const GOAL = { x: 34, y: 105 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function xG(x, y) { const dx = Math.abs(x - 34), dy = Math.max(.5, 105 - y), d = Math.hypot(dx, dy); const an = Math.atan2(7.32 * dy, dx * dx + dy * dy - 13.4); return sig(-.253 - .13 * d + 1.3 * Math.max(0, an)); }
function xT(x, y) { return .012 * Math.pow(y / 105, 1.5) + .62 * Math.pow(xG(x, y), 1.12) * (y > 66 ? 1 : .25); }
function lossCost(x, y) { return .012 + .1 * Math.pow((105 - y) / 105, 2.2); }
function segDist(p, a, b) { const vx = b.x - a.x, vy = b.y - a.y, l = vx * vx + vy * vy || 1; const t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l, 0, 1); return [Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy), t]; }
const SECN = { N: 'À frente', S: 'Atrás', W: 'À esquerda', E: 'À direita' };
function secOf(me, p) { const dx = p.x - me.x, dy = p.y - me.y; return Math.abs(dx) > Math.abs(dy) * 1.05 ? (dx < 0 ? 'W' : 'E') : dy >= 0 ? 'N' : 'S'; }

// ── Preparação ──
const TASKS = {
  simples: { t: 'Joga simples na primeira fase', c: s => s.lossOwn === 0 }, um: { t: 'Procura o um contra um', c: s => s.drA >= 2 }, costas: { t: 'Ataca as costas da defesa', c: s => s.runs >= 1 }, olhar: { t: 'Olha antes de receber', c: s => s.scanN >= Math.max(2, s.scanM * .65) },
  fecha: { t: 'Fecha por dentro sem bola', c: s => s.defOk >= 1 }, salta: { t: 'Salta na pressão com critério', c: s => s.prOk >= 1 }, remata: { t: 'Remata quando houver espaço', c: s => s.sh >= 1 }, ultimo: { t: 'Arrisca o último passe', c: s => s.ch + s.tbA >= 1 }, perdas: { t: 'Menos de três perdas', c: s => s.loss < 3 },
};
const TASKP = { CM: ['simples', 'olhar', 'salta', 'perdas', 'fecha'], CAM: ['ultimo', 'olhar', 'remata', 'perdas', 'salta'], LW: ['um', 'costas', 'fecha', 'remata', 'ultimo'], ST: ['costas', 'remata', 'salta', 'perdas'] };

function buildMatch(info, sel, o = {}) {
  const nt = info.t === 'N'; const my = o.my ?? (nt ? null : S.club.id), home = nt ? info.home : info.h === my; const opp = nt ? null : home ? info.a : info.h;
  const sMy = nt ? info.sMy : o.sMy ?? strOf(my), sOp = nt ? info.sOp : o.sOp ?? strOf(opp); const coach = o.coach || (nt ? { n: 'Seleccionador', ph: 'trans', pe: 'motivador', sk: 1, yo: .6, id: 'nt' } : S.club.coach);
  const mates = o.mates || (nt ? mkNTMates() : S.club.mates); const imp = o.imp ?? (info.neu || info.st === 'f' ? 1 : info.t === 'E' ? .7 : info.t === 'C' ? .55 : nt ? .75 : .3);
  const M = { info, nt, my, opp, myN: o.myN || (nt ? 'Moçambique' : cName(my)), opN: o.opN || (nt ? info.opp : cName(opp)), home, neu: info.neu, sMy, sOp, min: 0, gm: 0, go: 0, sel, on: sel === 'tit', ent: sel === 'tit' ? 0 : null, out: null, en: clamp(101 - S.p.c.F * .5, 35, 100), mt: 0, pos: S.p.pos, mates, coach, imp, tr: !!o.trial, len: o.len || 90, seq: 0, last: -3, dec: [], lines: [], rat: null, done: false, ht: false, cards: 0, red: false, yo: !nt && YOUTH.has(clubLg(my)), prep: S.prep || 0, ap: 1, hurt: false,
    st: { pA: 0, pC: 0, prog: 0, ch: 0, as: 0, g: 0, sh: 0, sot: 0, xg: 0, drA: 0, drC: 0, loss: 0, lossOwn: 0, defA: 0, defOk: 0, prA: 0, prOk: 0, runs: 0, mov: 0, crA: 0, crC: 0, tbA: 0, tbC: 0, duA: 0, duW: 0, scanN: 0, scanM: 0, uP: 0, uPok: 0, km: 0, spr: 0, foul: 0, won: 0 }, rp: 0, inf: 0 };
  M.day = gauss(0, clamp(1.35 - S.p.a.consist * .009, .5, 1.15)) + (S.p.c.sono < 55 ? -.35 : 0); M.task = o.trial ? ['olhar', M.pos === 'CM' ? 'simples' : 'um'] : shuffle(TASKP[M.pos]).slice(0, 2); if (sel === 'sup') M.entAt = plannedEntry(M); return M;
}
function plannedEntry(M) { const t = S.club ? S.club.trust : 50; if (M.nt) return chance(.65) ? ri(58, 82) : null; return chance(clamp(.52 + t * .004, .4, .92)) ? ri(Math.round(72 - t * .16), 84) : null; }
function mkNTMates() { const g = S.w.stars.filter(s => s.c === 'MOZ'); const used = new Set(); return MPOS.map((p, i) => { const s = g.find(x => x.p === p && !used.has(x.n)); if (s) { used.add(s.n); return { n: s.n, p, o: s.o }; } return { n: mkName('MZ', 'nt' + i + S.seed + Math.floor(S.w.sy / 4)), p, o: (S.w.nt['Moçambique'] || 69) - 1 }; }); }

function sk(M, mix) {
  let v = 0, s = 0; for (const k in mix) { v += mix[k] * S.p.a[k]; s += mix[k]; } v /= s; const y = S.p.psy;
  v += (M.en - 72) * .085 + (y.confianca - 50) * .05 + (S.p.c.R - 50) * .045 - M.imp * (58 - y.pressao) * .07 + M.prep * 1.4 + (y.concentracao - 50) * .02; if (M.ap === 2) v += (y.autocrenca - 50) * .02; return v + M.day * 2.1;
}
const lvlOf = M => M.sOp * .72 + M.sMy * .28; // ritmo do jogo
const pOf = (s, L, k) => sig((s - L - k) / 8.6);

// ── Geometria das duas equipas ──
const IDX = { LW: 9, CAM: 7, CM: 6, ST: 10 };
const FM = [[34, 6], [59, 38], [43, 27], [25, 27], [9, 38], [34, 41], [46, 50], [24, 55], [60, 67], [8, 67], [34, 75]];
const jit = v => rr(-v, v);
function shape(M, bx, by) {
  const dy = (by - 50) * .72, dx = (bx - 34) * .22, line = clamp(by + rr(19, 27), 62, 94); M.line = line;
  const tm = FM.map(([x, y], i) => i ? { i, x: clamp(x + dx + jit(3), 3, 65), y: clamp(y + dy + jit(3), 10, line + (i >= 8 ? rr(-5, .4) : -3)) } : { i, x: 34 + jit(2), y: clamp(6 + (by - 40) * .25, 4, 30) });
  const s = (bx - 34) * .42, v = M.opp == null ? .5 : hrnd('f' + M.opp); const back = v < .22 ? [8, 20, 34, 48, 60] : [11, 26, 42, 57], mids = v < .22 ? [17, 34, 51] : v < .6 ? [12, 27, 41, 56] : [20, 34, 48], fw = v < .22 ? [28, 40] : v < .6 ? [28, 40] : [12, 34, 56]; const my = clamp(by + rr(7, 12), 42, line - 8);
  const op = [...back.map(x => ({ r: 'D', x: clamp(x + s * .8 + jit(2), 3, 65), y: line + jit(1.4) })), ...mids.map(x => ({ r: 'M', x: clamp(x + s + jit(2.5), 3, 65), y: my + jit(2.5) })), ...fw.map(x => ({ r: 'A', x: clamp(x + s * .7 + jit(3), 3, 65), y: clamp(by + jit(6) - 1, 25, my - 5) }))].slice(0, 10);
  op.push({ r: 'GR', x: 34 + (bx - 34) * .12, y: clamp(line + 14, 96, 103.5) }); return { tm, op };
}
function away(p, q, d) { const r = dist(p, q) || .1; if (r < d) { p.x = clamp(q.x + (p.x - q.x) / r * d, 2, 66); p.y = clamp(q.y + (p.y - q.y) / r * d, 2, 103); } }
function setup(M, mx, my, o = {}) {
  const bx = o.bx ?? mx, by = o.by ?? my; const { tm, op } = shape(M, bx, by); const mi = IDX[M.pos]; const me = { x: mx, y: my }; const T = tm.filter(t => t.i !== mi);
  if (M.pos === 'LW' && mx > 34) T.forEach(t => { if (t.i === 8) t.x = 68 - t.x; });
  const fo = op.slice(0, 10); let pr = null;
  if (o.press) { pr = fo.filter(p => o.pr ? p.r === o.pr : true).sort((a, b) => dist(a, me) - dist(b, me))[0]; const an = o.pa ?? rr(-.6, .6); pr.x = clamp(mx + Math.sin(an) * o.press, 2, 66); pr.y = clamp(my + Math.cos(an) * o.press, 2, 102); pr.pr = 1; }
  fo.forEach(p => { if (p !== pr) away(p, me, o.gap ?? 5); }); T.forEach(t => away(t, me, 6)); T.forEach(t => fo.forEach(p => p !== pr && away(p, t, 1.6)));
  // Portador da bola
  let from = null; if (o.carrier !== undefined) { from = T.find(t => t.i === o.carrier) || T.slice().sort((a, b) => dist(a, { x: bx, y: by }) - dist(b, { x: bx, y: by }))[0]; from.x = bx; from.y = by; }
  return { me, tm: T, op, from, ball: { x: bx, y: by }, presser: pr };
}
// Abre um homem livre num lado e esconde uma armadilha noutro: é isto que o varrimento descobre
function salt(G, free, trap) {
  const inS = s => G.tm.filter(t => t.i && secOf(G.me, t) === s && dist(t, G.me) < 34 && t !== G.from).sort((a, b) => b.y - a.y); const f = free && inS(free)[0];
  if (f) { G.op.slice(0, 10).forEach(p => { if (p.pr) return; away(p, f, 6.5); const [d, t] = segDist(p, G.me, f); if (d < 3 && t > .08) { const a = Math.atan2(f.y - G.me.y, f.x - G.me.x) + Math.PI / 2; const sg = chance(.5) ? 1 : -1; p.x = clamp(p.x + Math.cos(a) * 4.2 * sg, 2, 66); p.y = clamp(p.y + Math.sin(a) * 4.2 * sg, 2, 102); } }); f.free = 1; }
  if (trap) { const p = G.op.slice(0, 10).filter(q => !q.pr).sort((a, b) => dist(a, G.me) - dist(b, G.me))[0]; const v = { N: [0, 1], S: [0, -1], W: [-1, 0], E: [1, 0] }[trap]; const r = rr(3.6, 5); p.x = clamp(G.me.x + v[0] * r + jit(1), 2, 66); p.y = clamp(G.me.y + v[1] * r + jit(1), 2, 102); p.trap = 1; }
  G.free = f; return G;
}

// ── Opções a partir da geometria ──
function passP(M, G, t, o = {}) {
  const d = dist(G.me, t), L = lvlOf(M); let lane = 99; for (const p of G.op.slice(0, 10)) { const [x, tt] = segDist(p, G.me, t); if (tt > .06) lane = Math.min(lane, x + (tt > .9 ? 1.2 : 0)); } const rec = Math.min(...G.op.slice(0, 10).map(p => dist(p, t)));
  let k = -27 + Math.max(0, d - 10) * .6; k += lane < 1.2 ? 21 : lane < 2.4 ? 12 : lane < 3.8 ? 5 : 0; k += rec < 2 ? 7 : rec < 4 ? 3 : 0; if (o.th) k += 14; const prd = G.presser ? dist(G.presser, G.me) : 9; k += prd < 2 ? 6 : prd < 3.5 ? 3 : 0;
  const mix = o.th ? { ruptura: 5, visao: 3, efeito: 1, pCurto: 1 } : d < 16 ? { pCurto: 5, toque: 1.5, decis: 1, visao: 1, compost: 1.5 } : d < 28 ? { pCurto: 3.5, pLongo: 2.5, visao: 2.5, compost: 1.5 } : { pLongo: 5.5, visao: 2.5, efeito: 2 }; return pOf(sk(M, mix), L, k);
}
const nm = (M, t) => M.mates[t.i].n.split(' ').slice(-1)[0];
function optPass(M, G, t, kind) {
  const p = passP(M, G, t), up = t.y - G.me.y, v = xT(t.x, t.y) * (t.free ? 1.25 : 1); const far = dist(G.me, t); const lado = t.x < G.me.x ? 'esquerda' : 'direita';
  const lbl = up < -4 ? `Atrás para ${nm(M, t)}` : up > 9 ? `Passe vertical para ${nm(M, t)}` : far > 26 ? `Variar o jogo para ${nm(M, t)}` : `Apoio na ${lado}, ${nm(M, t)}`;
  return { id: 'p' + t.i, k: up > 9 || (far > 26 && up > -3) ? 'prog' : 'safe', t: lbl, to: { x: t.x, y: t.y }, p, v, c: lossCost(G.me.x, G.me.y), sec: secOf(G.me, t), ti: t.i, id3: up > 9 ? [.2, .1, .7] : [0, .3, .7] };
}
function optThrough(M, G, t) { const to = { x: clamp(t.x + (34 - t.x) * .16 + jit(2), 6, 62), y: clamp(M.line + rr(5, 9), t.y + 4, 99) }; const p = passP(M, G, to, { th: 1 }); return { id: 't' + t.i, k: 'through', t: `Passe nas costas para ${nm(M, t)}`, to, p, v: Math.max(.12, xT(to.x, to.y) * 1.15), c: lossCost(G.me.x, G.me.y) * .8, sec: secOf(G.me, to), ti: t.i, id3: [.45, 0, .55] }; }
function optCarry(M, G, dir, o = {}) {
  const v = { N: [0, 1], S: [0, -1], W: [-1, 0], E: [1, 0], NW: [-.7, .75], NE: [.7, .75] }[dir]; const L = lvlOf(M), r = o.r || 9; const to = { x: clamp(G.me.x + v[0] * r, 3, 65), y: clamp(G.me.y + v[1] * r, 4, 101) };
  let ob = null, od = 99; for (const p of G.op.slice(0, 10)) { const [d, t] = segDist(p, G.me, to); if (d < 3.4 && t > .05) { const q = dist(p, G.me); if (q < od) { od = q; ob = p; } } } const one = !!ob; const s = one ? sk(M, { drible: 3.5, acel: 1.8, agil: 1.5, fintas: 1.4, condCurta: 1.8 }) : sk(M, { condCurta: 3, ctrl: 2.5, acel: 1.5, toque: 1.5, rPressao: 1.5 }); const k = one ? (od < 2.6 ? 2 : -1) + (o.k || 0) : -13 + (o.k || 0);
  return { id: 'c' + dir, k: one ? 'dribble' : 'carry', t: o.t || (one ? 'Enfrentar no um contra um' : 'Conduzir para o espaço'), to, p: pOf(s, L, k), v: Math.max(xT(to.x, to.y) * (one ? 1.5 : 1.15) + (one ? .016 : .004), .004), c: lossCost(G.me.x, G.me.y) * (one ? .85 : 1), sec: secOf(G.me, to), id3: one ? [.85, .1, .05] : [.35, .2, .45] };
}
function optTurn(M, G) { const L = lvlOf(M); const tr = G.op.some(p => p.trap && secOf(G.me, p) === 'N'); const pd = G.presser ? dist(G.presser, G.me) : 8; const to = { x: G.me.x + jit(3), y: G.me.y + 7 }; return { id: 'turn', k: 'turn', t: 'Rodar sobre o adversário', to, p: pOf(sk(M, { rPressao: 3, toque: 2.5, agil: 1.5, fintas: 1.2, ctrl: 1.5, equil: 1 }), L, (pd < 2.2 ? 2 : pd < 4 ? -5 : -13) + (tr ? 10 : 0)), v: xT(to.x, to.y) * 1.6 + .02, c: lossCost(G.me.x, G.me.y), sec: 'N', id3: [.65, 0, .35] }; }
function optShield(M, G) { return { id: 'shield', k: 'shield', t: 'Proteger e esperar apoio', to: { x: G.me.x, y: G.me.y }, p: pOf(sk(M, { protec: 3, forca: 2, equil: 1.5, compost: 1.5, rPressao: 1.5 }), lvlOf(M), -12), v: xT(G.me.x, G.me.y) * .7, c: lossCost(G.me.x, G.me.y), sec: 'S', id3: [0, .6, .4] }; }
function optShot(M, G, o = {}) {
  const { me } = G; const bl = G.op.slice(0, 10).filter(p => segDist(p, me, GOAL)[0] < 1.6 && p.y > me.y).length; const d = dist(me, GOAL); const g0 = xG(me.x, me.y) * Math.pow(.74, bl) * (o.q || 1); const s = sk(M, d > 18.5 ? { rLonge: 4.5, remate: 2.5, efeito: 1.5, compost: 1.5 } : { final: 5, remate: 2, compost: 2.5, peFraco: .6 }); const p = clamp(g0 * Math.exp((s - lvlOf(M)) / 24), .004, .9);
  return { id: 'shot', k: 'shot', t: o.t || (d > 18.5 ? 'Rematar de fora' : 'Rematar'), to: { x: 34 + jit(2.6), y: 105 }, p, v: 1, c: .012, sec: 'N', bl, gx: g0, id3: [.5, .3, .2] };
}
function optCross(M, G) { const T = G.tm.filter(t => t.y > 82 && Math.abs(t.x - 34) < 17).sort((a, b) => b.y - a.y); const t = T[0] || G.tm.find(t => t.i === 10) || G.tm[G.tm.length - 1]; const far = { x: clamp(t.x, 24, 46), y: clamp(Math.max(t.y, 95), 92, 100) }; return { id: 'cross', k: 'cross', t: `Cruzar para ${nm(M, t)}`, to: far, p: pOf(sk(M, { cruz: 6, efeito: 2, visao: 2 }), lvlOf(M), 1.5), v: .15, c: .012, sec: secOf(G.me, far), ti: t.i, id3: [.25, .25, .5] }; }

function choosePasses(M, G, o = {}) {
  const c = G.tm.filter(t => t.i && dist(t, G.me) > 4.5 && dist(t, G.me) < (o.max || 42)).map(t => optPass(M, G, t)); c.forEach(x => x.ev = x.p * x.v - (1 - x.p) * x.c); const out = [];
  const safe = c.filter(x => x.k === 'safe').sort((a, b) => b.p - a.p)[0]; if (safe) out.push(safe); const pr = c.filter(x => x.k === 'prog' && x.p > .12).sort((a, b) => b.ev - a.ev); if (pr[0]) out.push(pr[0]); const fr = G.free && c.find(x => x.ti === G.free.i); if (fr && !out.includes(fr)) out.push(fr); else if (pr[1] && out.length < 3) out.push(pr[1]);
  const near = c.filter(x => !out.includes(x)).sort((a, b) => b.ev - a.ev)[0]; if (near && out.length < (o.n || 3)) out.push(near); return out.slice(0, o.n || 3);
}

// ── Situações ──
const TX = {
  build: ['A equipa sai a jogar e a bola vem para ti, de costas para o ataque.', 'O central levanta a cabeça e procura-te entre a primeira linha.', 'Primeira fase de construção. Pedes a bola e ela vem tensa.', 'O guarda-redes acelerou o passe. Vais receber com gente a chegar.'],
  lines: ['Encontraste espaço entre a linha média e a defesa. A bola vem a caminho.', 'O passe passou no meio de dois. Recebes entre linhas.', 'Os médios deles abriram. Tens um segundo, talvez menos.', 'Recebes de lado, com a defesa a decidir se salta.'],
  wing: ['Um contra um no corredor. O lateral deles baixa o centro de gravidade.', 'Bola no pé, linha à tua esquerda, o lateral a recuar.', 'O lateral hesita entre dar a linha ou dar o meio.', 'Tens o corredor e um adversário pela frente. A bancada levanta-se.'],
  trans: ['Recuperação a meio-campo e a bola sobra para ti. Eles estão abertos.', 'Contra-ataque. Campo à frente e três camisolas a recuar.', 'Ganharam a segunda bola e puseram-na em ti, em corrida.', 'Eles tinham subido quase todos. Agora é correr e decidir.'],
  back: ['Bola longa para ti, central colado às costas.', 'Recebes de costas, com um braço já no teu ombro.', 'O passe vem para o peito. O central quer antecipar.'],
  box: ['Bola dentro da área, à tua frente. Um instante.', 'O cruzamento sobra e vem ter contigo.', 'Ficas de frente para a baliza com a defesa a fechar.', 'Passe atrasado para a marca de penálti. És tu que lá estás.'],
  long: ['A bola rola limpa à entrada da área. Ninguém sai.', 'Eles recuaram todos. Tens metros para armar o remate.', 'Segunda bola à entrada da área, mesmo à tua medida.'],
  off: ['{P} tem a bola e levanta a cabeça. Tu estás sem ela.', 'A jogada está do outro lado e {P} procura uma linha.', '{P} conduz. O teu marcador olha para a bola, não para ti.'],
  press: ['O central deles recebe mal orientado.', 'Passe lento na primeira linha deles. É um sinal.', 'O guarda-redes jogou curto e o lateral está de costas.'],
  def: ['Eles viram o jogo para o teu lado e o lateral sobe nas tuas costas.', 'Perderam-te um segundo e já há um homem a correr para o teu espaço.', 'O médio deles recebe de frente, no espaço que é teu.'],
  second: ['Bola dividida no ar. Vai cair perto de ti.', 'Corte da defesa deles, a bola vem a pingar.', 'Ressalto a meio-campo. Chegas tu ou chega o deles.'],
  fk: ['Livre directo, vinte e três metros, ligeiramente à esquerda.', 'Falta à entrada da área. A barreira mexe-se.', 'Livre frontal. O árbitro conta os passos.'],
  pen: ['Penálti. A bola está na marca e o estádio calou-se.', 'Apontam para a marca. Ninguém pega na bola. Olham para ti.'],
  talkDown: ['Sofreram e as cabeças baixaram. {P} está com as mãos na cintura.', 'Dois passes falhados seguidos e já se ouvem reclamações entre colegas.'],
  talkUp: ['Estão em vantagem e a equipa começa a recuar sem querer.'],
};
const GN = { build: 'Receber na construção', lines: 'Entre linhas', wing: 'Um contra um', trans: 'Transição', back: 'De costas para a baliza', box: 'Na área', long: 'Entrada da área', off: 'Movimento sem bola', press: 'Pressão', def: 'Defender o espaço', second: 'Segunda bola', fk: 'Livre directo', pen: 'Grande penalidade', talk: 'Comunicação' };
const KW = { CM: { build: 25, lines: 9, press: 12, def: 15, trans: 12, off: 8, long: 5, second: 9 }, CAM: { lines: 27, trans: 12, off: 14, press: 9, box: 4, long: 8, build: 9, second: 5, def: 5 }, LW: { wing: 32, trans: 14, off: 16, def: 13, press: 9, box: 8, lines: 7, long: 4 }, ST: { back: 26, off: 24, box: 12, press: 14, trans: 9, second: 10, long: 5 } };

function genMoment(M, forced, at) {
  const kind = forced || wpick(Object.keys(KW[M.pos]), k => KW[M.pos][k] * (M.kl === k ? .35 : 1)); M.kl = kind; let G, opts = [], vis = [], def = false; const left = M.pos === 'LW';
  const mo = { kind, n: GN[kind], txt: '', scan: false };
  if (kind === 'build' || kind === 'lines') {
    const b = kind === 'build'; const mx = b ? rr(18, 50) : rr(16, 48), my = b ? rr(36, 50) : rr(62, 73); const by = my - rr(13, 20), bx = clamp(mx + jit(15), 8, 60);
    G = setup(M, mx, my, { bx, by, carrier: b ? pick([2, 3, 5]) : pick([5, 6, 3]), press: rr(2.2, 5.5), pa: rr(-1.2, 1.2), gap: 5.5 }); const secs = shuffle(['N', 'W', 'E']); salt(G, secs[0], chance(.7) ? secs[1] : null); vis = ['S']; mo.scan = true;
    opts = choosePasses(M, G, { n: b ? 3 : 2 }); opts.push(optTurn(M, G)); if (!b) { const r = G.tm.filter(t => t.i >= 8).sort((a, q) => q.y - a.y)[0]; if (r) opts.push(optThrough(M, G, r)); if (my > 68) { const s = optShot(M, G, { q: .8 }); opts.push(s); } } else opts.push(optShield(M, G));
  } else if (kind === 'wing') {
    const right = !left && chance(.5); const mx = right ? rr(57, 64) : rr(4, 11), my = rr(70, 84); G = setup(M, mx, my, { press: rr(2.6, 4.6), pa: jit(.35) + (right ? -.25 : .25), pr: 'D', gap: 6 }); const ins = right ? 'W' : 'E', out = right ? 'E' : 'W'; salt(G, chance(.6) ? ins : 'S', chance(.45) ? ins : null); vis = ['N']; mo.scan = true; mo.ball = 1;
    opts.push(optCarry(M, G, right ? 'NW' : 'NE', { t: 'Puxar para dentro', r: 10 })); opts.push(optCarry(M, G, 'N', { t: 'Ir pela linha', r: 11, k: -.5 })); if (my > 76) opts.push(optCross(M, G)); opts.push(...choosePasses(M, G, { n: 2, max: 30 }));
  } else if (kind === 'trans') {
    const mx = left ? rr(8, 26) : rr(22, 46), my = rr(50, 63); G = setup(M, mx, my, { press: rr(6, 9), pa: jit(.5), gap: 8 }); M.line = clamp(my + rr(17, 24), 70, 88); const run = G.tm.filter(t => t.i >= 7).slice(0, 4); run.forEach((t, i) => { t.y = clamp(my + rr(3, 13), 50, M.line - 1); t.x = clamp([10, 34, 58, 46][i] + jit(4), 4, 64); }); const bk = G.op.slice(0, 4); const ct = G.op.slice(4, 10); bk.forEach((p, i) => { p.y = M.line + jit(2); p.x = clamp([20, 32, 44, 56][i] + jit(3), 4, 64); }); ct.forEach(p => { p.y = Math.min(p.y, my - rr(1, 9)); }); salt(G, pick(['E', 'W', 'N']), null); vis = ['N']; mo.scan = true; mo.ball = 1;
    const r = run.slice().sort((a, b) => b.y - a.y)[0]; opts.push(optThrough(M, G, r)); opts.push(optCarry(M, G, 'N', { t: 'Acelerar com bola', r: 14 })); opts.push(...choosePasses(M, G, { n: 2, max: 36 })); opts.push({ ...optShield(M, G), id: 'slow', t: 'Travar e organizar', k: 'slow', id3: [0, .2, .8], p: .93, v: xT(G.me.x, G.me.y) * .8 });
  } else if (kind === 'back') {
    const mx = rr(22, 46), my = rr(66, 80); G = setup(M, mx, my, { bx: clamp(mx + jit(14), 6, 62), by: my - rr(18, 28), carrier: pick([2, 3, 5, 6]), press: rr(1.3, 2.2), pa: jit(.5), pr: 'D', gap: 5 }); salt(G, pick(['S', 'W', 'E']), chance(.4) ? pick(['W', 'E']) : null); vis = ['S']; mo.scan = true; opts = choosePasses(M, G, { n: 2, max: 26 }); opts.forEach(o => { if (o.k === 'safe') o.t = o.t.replace('Atrás', 'De primeira'); }); opts.push(optTurn(M, G)); opts.push(optShield(M, G)); const r = G.tm.filter(t => t.i >= 7).sort((a, q) => q.y - a.y)[0]; if (r) { const t = optThrough(M, G, r); t.t = `Desviar para a corrida de ${nm(M, r)}`; opts.push(t); }
  } else if (kind === 'box') {
    const mx = at ? at.x : clamp(34 + gauss(left ? -5 : 0, 7), 18, 50), my = at ? at.y : rr(87, 97); G = setup(M, mx, my, { press: rr(1.6, 4), pa: rr(-1.4, 1.4), gap: 3.2 }); M.line = 93; vis = ['N', 'W', 'E', 'S']; mo.ball = 1; opts.push(optShot(M, G, { t: 'Rematar de primeira' })); const c = optCarry(M, G, pick(['W', 'E']), { t: 'Simular e puxar', r: 4, k: 1 }); c.v = xG(c.to.x, c.to.y) * .95; c.k = 'dribble'; opts.push(c); const sq = G.tm.filter(t => t.i >= 6).sort((a, b) => dist(a, G.me) - dist(b, G.me)).slice(0, 2); sq.forEach(t => { if (t.y < 82) { t.y = rr(86, 95); t.x = clamp(mx + (t.x < mx ? -1 : 1) * rr(7, 14), 16, 52); } }); const t = sq[0]; if (t) { const o = optPass(M, G, t); o.k = 'square'; o.t = `Servir ${nm(M, t)}`; o.v = xG(t.x, t.y) * .8; o.p *= .8; opts.push(o); } opts.push({ ...optShield(M, G), t: 'Segurar e reiniciar' });
  } else if (kind === 'long') {
    const mx = at ? at.x : rr(22, 46), my = at ? at.y : rr(78, 85); G = setup(M, mx, my, { press: rr(3.5, 6.5), pa: jit(.8), gap: 5 }); vis = ['N', 'W', 'E', 'S']; mo.ball = 1; opts.push(optShot(M, G)); const r = G.tm.filter(t => t.i >= 8).sort((a, q) => q.y - a.y)[0]; if (r) opts.push(optThrough(M, G, r)); opts.push(optCarry(M, G, 'N', { t: 'Entrar na área com bola', r: 8 })); opts.push(...choosePasses(M, G, { n: 1, max: 26 }));
  } else if (kind === 'off') {
    const mx = left ? rr(8, 20) : M.pos === 'ST' ? rr(26, 44) : rr(20, 46), my = M.pos === 'ST' ? rr(74, 84) : rr(62, 78); const bx = clamp(mx + (mx < 34 ? 1 : -1) * rr(14, 26), 6, 62), by = my - rr(6, 18); G = setup(M, mx, my, { bx, by, carrier: pick([5, 6, 7, 8].filter(i => i !== IDX[M.pos])), press: rr(2.2, 4.5), pa: jit(1), pr: 'D', gap: 5 }); vis = ['N', 'W', 'E', 'S']; const L = lvlOf(M), hi = sk(M, { semBola: 4, espaco: 2, antec: 1.5, acel: 1.5 }); const space = clamp((103 - M.line) / 30, .2, 1); const tight = G.presser ? dist(G.presser, G.me) : 5;
    const dp = { x: clamp(mx + (34 - mx) * .35, 8, 60), y: clamp(M.line + rr(6, 10), my + 6, 99) }; opts.push({ id: 'depth', k: 'run', t: 'Atacar as costas', to: dp, p: pOf(hi, L, 9 - space * 7 - (tight < 3 ? 3 : 0)), v: .13, c: .004, sec: 'N', nx: 'box', id3: [.4, .4, .2] });
    const sh = { x: clamp(mx + (bx - mx) * .3, 4, 64), y: my - 7 }; opts.push({ id: 'short', k: 'run', t: 'Vir receber ao pé', to: sh, p: pOf(sk(M, { entreL: 3.5, semBola: 3, scan: 1.5, espaco: 2 }), L, -11 + (tight < 3 ? 4 : 0)), v: .022 + xT(sh.x, sh.y), c: .004, sec: 'S', nx: 'lines', id3: [0, .2, .8] });
    opts.push({ id: 'drag', k: 'drag', t: 'Arrastar o marcador', to: { x: clamp(mx + (mx < 34 ? 10 : -10), 4, 64), y: my + 3 }, p: pOf(sk(M, { espaco: 4, entreL: 2, consc: 2, semBola: 2 }), L, -5), v: .05, c: .002, sec: 'E', id3: [0, .55, .45] }); if (M.pos !== 'CM') opts.push({ id: 'wide', k: 'run', t: 'Ficar aberto na linha', to: { x: mx < 34 ? 4 : 64, y: my + 2 }, p: pOf(sk(M, { posic: 3, semBola: 2, consc: 2 }), L, -12), v: .024, c: .002, sec: 'W', nx: 'wing', id3: [.4, .3, .3] });
  } else if (kind === 'press' || kind === 'def') {
    def = true; const pr = kind === 'press'; const mx = left ? rr(8, 24) : rr(20, 48), my = pr ? rr(66, 82) : rr(34, 54); G = setupDef(M, mx, my, pr); vis = ['N', 'W', 'E', 'S']; const L = lvlOf(M);
    if (pr) { opts.push({ id: 'curve', k: 'press', t: 'Saltar, tapando a linha de passe', to: { x: G.ball.x - 1, y: G.ball.y - 2 }, p: pOf(sk(M, { pressao: 4, antec: 2, acel: 1.5, decis: 1, resist: 1 }), L, -2), v: .06, c: .006, id3: [.1, .7, .2] }, { id: 'full', k: 'press', t: 'Ir a direito, a toda a velocidade', to: { ...G.ball }, p: pOf(sk(M, { agress: 3, acel: 3, veloc: 1.5, resist: 1.5 }), L, 5), v: .075, c: .022, id3: [.4, .5, .1] }, { id: 'lane', k: 'press', t: 'Cortar o passe para o médio', to: { x: (G.ball.x + G.opt.x) / 2, y: (G.ball.y + G.opt.y) / 2 }, p: pOf(sk(M, { antec: 3, pressao: 3, consc: 2, posDef: 1 }), L, 1), v: .07, c: .008, id3: [.1, .4, .5] }, { id: 'hold', k: 'hold', t: 'Manter a posição e falar', to: { x: mx, y: my }, p: .95, v: .006, c: .002, id3: [0, .5, .5] }); }
    else { opts.push({ id: 'track', k: 'track', t: 'Acompanhar até ao fim', to: { x: G.run.x, y: G.run.y - 8 }, p: pOf(sk(M, { resist: 2, veloc: 2, posDef: 2.5, concen: 1.5, determ: 1 }), L, -5), v: .05, c: .03, id3: [0, .9, .1] }, { id: 'delay', k: 'delay', t: 'Conter e empurrar para fora', to: { x: (G.ball.x + mx) / 2, y: (G.ball.y + my) / 2 }, p: pOf(sk(M, { posDef: 3, posic: 2, decis: 1.5, antec: 1.5 }), L, -8), v: .035, c: .02, id3: [0, .5, .5] }, { id: 'tackle', k: 'tackle', t: 'Entrar ao desarme', to: { ...G.ball }, p: pOf(sk(M, { agress: 2.5, antec: 2, forca: 1.5, equil: 1, posDef: 2 }), L, 4), v: .075, c: .045, id3: [.45, .5, .05] }, { id: 'leave', k: 'leave', t: 'Passar o homem a um colega', to: { x: mx, y: my }, p: pOf(sk(M, { lider: 2, consc: 3, posDef: 1.5 }), L, -4), v: .03, c: .04, id3: [.2, 0, .5] }); }
  } else if (kind === 'second') {
    const mx = rr(20, 48), my = rr(46, 72); G = setup(M, mx, my, { press: rr(2, 3.6), pa: rr(-1, 1), gap: 4.5 }); G.ball = { x: mx + jit(4), y: my + rr(2, 5) }; vis = ['N', 'W', 'E', 'S']; const L = lvlOf(M); opts.push({ id: 'chest', k: 'duel', t: 'Amortecer e ficar com ela', to: { x: mx, y: my }, p: pOf(sk(M, { toque: 3, antec: 2, protec: 1.5, forca: 1 }), L, 0), v: .035, c: .02, id3: [.2, .2, .6] }, { id: 'onetouch', k: 'duel', t: 'Tocar de primeira para o lado', to: { x: mx + (mx < 34 ? 10 : -10), y: my - 1 }, p: pOf(sk(M, { pCurto: 2.5, toque: 2, scan: 2, decis: 1 }), L, -6), v: .02, c: .02, id3: [0, .1, .9] }, { id: 'head', k: 'duel', t: 'Atacar a bola de cabeça', to: { x: mx, y: my + 14 }, p: pOf(sk(M, { salto: 4, forca: 2, agress: 2 }), L, 1), v: .022, c: .01, id3: [.1, .8, .1] }, { id: 'volley', k: 'long', t: 'Esticar logo na frente', to: { x: 34, y: clamp(my + 30, 0, 98) }, p: pOf(sk(M, { pLongo: 4, visao: 2, remate: 1 }), L, 6), v: .06, c: .012, id3: [.7, .1, .2] });
  } else if (kind === 'fk') {
    const mx = rr(24, 34), my = rr(80, 83); G = setup(M, mx, my, { gap: 9.2 }); for (let i = 0; i < 4; i++) { const p = G.op[i]; const a = Math.atan2(GOAL.y - my, GOAL.x - mx); p.x = mx + Math.cos(a) * 9.2 + (i - 1.5) * 1; p.y = my + Math.sin(a) * 9.2; } vis = ['N', 'W', 'E', 'S']; mo.ball = 1; const s = sk(M, { efeito: 4, remate: 2, rLonge: 2, compost: 1.5 }), L = lvlOf(M); opts.push({ id: 'fkd', k: 'shot', t: 'Bater por cima da barreira', to: { x: 30.6, y: 105 }, p: clamp(.065 * Math.exp((s - L) / 22), .01, .28), v: 1, c: .01, id3: [.7, .1, .2] }, { id: 'fkl', k: 'shot', t: 'Rasteiro por baixo', to: { x: 33, y: 105 }, p: clamp(.04 * Math.exp((s - L) / 26), .01, .2), v: 1, c: .01, id3: [.9, 0, .1] }); const c = optCross(M, G); c.t = 'Pôr na zona do segundo poste'; opts.push(c); const sp = choosePasses(M, G, { n: 1, max: 20 })[0]; if (sp) { sp.t = `Jogar curto em ${nm(M, G.tm.find(t => t.i === sp.ti))}`; opts.push(sp); }
  } else if (kind === 'pen') {
    G = setup(M, 34, 94, { gap: 10 }); G.op.slice(0, 10).forEach((p, i) => { p.y = rr(84, 87.5); p.x = 18 + i * 3.4; }); G.tm.forEach((t, i) => { if (t.y > 80) { t.y = rr(82, 86); t.x = 20 + i * 3; } }); G.op[10].y = 104.6; G.op[10].x = 34; vis = ['N', 'W', 'E', 'S']; mo.ball = 1; const s = sk(M, { compost: 5, final: 3, remate: 1.5 }), b = .77 + (s - lvlOf(M)) * .006 - M.imp * .04; const P = (id, t, x, q, i3) => ({ id, k: 'pen', t, to: { x, y: 105 }, p: clamp(b + q, .4, .94), v: 1, c: .02, id3: i3 }); opts.push(P('pl', 'Colocado à esquerda', 31.2, 0, [.1, .3, .6]), P('pr', 'Colocado à direita', 36.8, rr(-.04, .03), [.1, .3, .6]), P('pf', 'Forte ao meio', 34, rr(-.1, .05), [.3, .6, .1]), P('pp', 'Picar a bola', 34.2, rr(-.22, .02), [1, 0, 0]));
  } else if (kind === 'talk') {
    const down = M.gm < M.go; G = setup(M, rr(26, 42), rr(45, 55), { gap: 7 }); vis = ['N', 'W', 'E', 'S']; const s = sk(M, { lider: 5, compost: 2, resil: 2 }); const L = 46 + (S.club ? (50 - S.club.team) * .25 : 4); mo.down = down; opts.push({ id: 'calm', k: 'talk', t: 'Juntar dois ou três e falar baixo', to: G.me, p: pOf(s, L, -5), v: .05, c: .004, id3: [0, .5, .5] }, { id: 'shout', k: 'talk', t: 'Levantar a voz para todos', to: G.me, p: pOf(s, L, 5), v: .08, c: .03, id3: [.6, .4, 0] }, { id: 'ball', k: 'talk', t: 'Pedir a bola e acalmar o jogo', to: G.me, p: pOf(sk(M, { gestao: 3, ritmo: 3, pCurto: 2 }), lvlOf(M), -8), v: .045, c: .012, id3: [.1, .1, .8] }, { id: 'quiet', k: 'talk', t: 'Ficar calado e fazer a minha parte', to: G.me, p: .97, v: .012, c: .001, id3: [0, .6, .4] }); mo.txt = pick(down ? TX.talkDown : TX.talkUp);
  }
  // Avaliação e limpeza
  if (M.ap !== 1) for (const o of opts) { if (!o || o.k === 'pen' || o.k === 'talk') continue; const sf = ['safe', 'slow', 'shield', 'hold', 'delay', 'prog'].includes(o.k), rs = ['dribble', 'through', 'turn', 'tackle', 'shot'].includes(o.k); o.p = clamp(o.p + (M.ap === 2 ? (rs ? (o.k === 'shot' ? .008 : .025) : sf ? -.015 : 0) : (sf ? .02 : rs ? (o.k === 'shot' ? -.004 : -.025) : 0)), .004, .985); }
  const st = PHIL[M.coach.ph].st; opts = opts.filter(Boolean).filter((o, i, a) => a.findIndex(x => x.id === o.id) === i); const cap5 = opts.length > 5 ? 5 : opts.length;
  opts.forEach(o => { o.ev = o.p * o.v - (1 - o.p) * o.c; o.evc = o.ev + (['safe', 'slow', 'shield', 'hold', 'delay'].includes(o.k) ? st.seguro : ['dribble', 'through', 'shot', 'turn'].includes(o.k) ? st.risco : 0) * .12; });
  if (opts.length > cap5) opts = opts.sort((a, b) => b.ev - a.ev).slice(0, cap5);
  const L = [...opts].sort((a, b) => b.evc - a.evc); const hi = L[0].evc, lo = L[L.length - 1].evc; opts.forEach(o => { o.dq = hi - lo < 1e-4 ? 1 : clamp((o.evc - lo) / (hi - lo), 0, 1); o.best = o === L[0]; });
  const a = S.p.a; const gl = mo.scan ? 1 + (a.scan >= 42 ? 1 : 0) + (a.scan >= 64 ? 1 : 0) : 0; if (mo.scan && a.scan >= 80) { const h = ['N', 'W', 'E', 'S'].filter(s => !vis.includes(s)); if (h.length) vis.push(pick(h)); }
  Object.assign(mo, { G, opts: shuffle(opts), vis: vis.slice(), gl, gl0: gl, def, min: M.min, txt: (mo.txt || pick(TX[kind])).replace('{P}', G.from ? nm(M, G.from) : nm(M, G.tm.find(t => t.i) || G.tm[0])), T: 6.5 + a.decis * .05 + a.compost * .03 - M.imp * 1.2, lossy: 0 });
  // O que o Weyne julga ver: com pouca decisão, lê mal o risco
  opts.forEach(o => { o.n = gauss(0, clamp((72 - a.decis) / 72, 0, .7) * .16); }); return mo;
}
function setupDef(M, mx, my, press) {
  const me = { x: mx, y: my }; const mi = IDX[M.pos]; const tm = FM.map(([x, y], i) => i ? { i, x: clamp(x + jit(3), 3, 65), y: clamp((press ? y + (my - 62) * .8 : y * .62 + 6) + jit(3), 8, 96) } : { i, x: 34, y: 7 }).filter(t => t.i !== mi); const ball = press ? { x: clamp(mx + jit(12), 8, 60), y: clamp(my + rr(7, 12), 70, 98) } : { x: clamp(mx + (mx < 34 ? -1 : 1) * rr(1, 8) + jit(3), 4, 64), y: my + rr(6, 11) };
  const base = press ? [[34, 103], [12, 92], [26, 95], [42, 95], [57, 92], [34, 82], [22, 76], [46, 76], [10, 64], [34, 62], [58, 64]] : [[34, 102], [12, 74], [26, 80], [42, 80], [56, 74], [34, 66], [24, 58], [46, 58], [9, 46], [34, 32], [59, 46]]; const op = base.map(([x, y], i) => ({ r: i ? 'M' : 'GR', x: clamp(x + jit(3), 3, 65), y: clamp(y + jit(3), 12, 103.5) })); const gk = op.shift(); const h = op.slice().sort((a, b) => dist(a, ball) - dist(b, ball))[0]; h.x = ball.x; h.y = ball.y + .8; h.bola = 1; const rest = op.filter(p => p !== h).sort((a, b) => dist(a, me) - dist(b, me)); const opt = rest[1] || rest[0]; const run = rest[0]; if (!press) { run.x = clamp(mx + (mx < 34 ? -4 : 4), 3, 65); run.y = my + 2; run.run = 1; } op.forEach(p => { if (p !== h && p !== run) away(p, me, 5); }); tm.forEach(t => away(t, me, 6)); op.push(gk); return { me, tm, op, ball, from: null, presser: null, opt, run };
}

// ── Resolver a decisão ──
const R1 = {
  safe: [['Passe certo. {N} devolve o ritmo à equipa.', 'Simples e bem feito. A bola continua nossa.', 'Dois toques e saiu redonda para {N}.'], ['O passe saiu curto e foi interceptado.', 'Demoraste meio segundo. O adversário meteu o pé.', 'Bola atrasada sem força. Perigo.']],
  prog: [['Passe entre linhas, {N} recebe virado para a frente.', 'Quebraste uma linha de pressão com um toque.', 'A bola chega limpa a {N} e a equipa sobe dez metros.'], ['O passe vertical ficou no pé do médio deles.', 'Boa ideia, execução fraca. Corte.', 'Viste a linha um instante tarde.']],
  through: [['Que bola. {N} fica na cara do guarda-redes.', 'Entre o central e o lateral, com a força certa.', 'Ninguém mais viu aquele espaço.'], ['Passe nas costas com força a mais. Bola para o guarda-redes.', 'O central leu-te os olhos e cortou.', 'Saiu comprida. A corrida de {N} não chegou.']],
  carry: [['Progrides com a bola colada e a equipa ganha metros.', 'Ninguém saltou e tu agradeceste.', 'Condução de cabeça levantada.'], ['Adiantaste a bola um palmo a mais.', 'Conduziste para cima da pressão.', 'O toque longo deu-lhes a bola.']],
  dribble: [['Passaste. Ele ficou a olhar para o relvado.', 'Mudança de ritmo e já lá vais.', 'Finta curta, saída rápida. Está ultrapassado.'], ['Ele não caiu na finta e roubou.', 'Tentaste mais um toque e perdeste-a.', 'O corpo dele chegou primeiro.']],
  turn: [['Rodaste e ficaste de frente para o jogo.', 'Primeiro toque para o lado cego dele. Livre.', 'Saíste da pressão com uma meia volta.'], ['Rodaste para cima de um homem que não tinhas visto.', 'O primeiro toque fugiu e apertaram-te.', 'Sentiste o pé por trás e a bola foi.']],
  shield: [['Aguentaste o encosto até chegar apoio.', 'Corpo entre ele e a bola. Falta ganha.', 'Seguraste e jogaste atrás. Sem drama.'], ['Ele foi mais forte no choque.', 'Esperaste tempo a mais e cercaram-te.']],
  slow: [['Travaste. A equipa arrumou-se à tua volta.', 'Nem todos os contra-ataques são para acabar. Posse garantida.'], ['Travaste, hesitaste e perdeste-a.']],
  cross: [['Cruzamento tenso, {N} ataca a bola.', 'A bola sai com curva para fora do guarda-redes.'], ['O cruzamento bateu no primeiro defesa.', 'Saiu comprido e morreu na linha lateral.']],
  square: [['Viste {N} melhor colocado e serviste.', 'Passe para o lado, baliza aberta.'], ['O passe ficou nas pernas do central.', 'Serviste, mas {N} já não esperava.']],
  run: [['Passe de {F} para a tua corrida. Chegas primeiro.', 'O movimento foi na altura certa e a bola veio.'], ['Arrancaste cedo. Fora-de-jogo.', 'Fizeste o movimento e a bola não veio.', '{F} preferiu o outro lado.']],
  drag: [['Levaste o marcador contigo e abriu-se um corredor.', 'Ninguém te passou a bola. Passaram-na para o espaço que criaste.'], ['O marcador não te seguiu.', 'O movimento foi bom, a equipa não o leu.']],
  press: [['Pressão no momento certo. Bola recuperada lá em cima.', 'Obrigaste-o a bater sem olhar. É nossa.'], ['Saltaste tarde e jogaram nas tuas costas.', 'Ele rodou e deixou-te fora da jogada.']],
  hold: [['Ficaste na posição e fechaste o meio.', 'Não saltaste. A equipa manteve-se junta.'], ['Ficaste a ver.']],
  track: [['Correste vinte e cinco metros para trás e cortaste.', 'Acompanhaste até ao fim. O treinador aponta para ti e bate palmas.'], ['Ele ganhou-te dois metros na corrida.', 'Chegaste, mas tarde. O cruzamento saiu.']],
  delay: [['Obrigaste-o a jogar para trás.', 'Contiveste o tempo suficiente para chegar ajuda.'], ['Deu-te um passo de avanço e passou por dentro.']],
  tackle: [['Desarme limpo. Bola no pé e cabeça levantada.', 'Entraste na altura certa.'], ['Falhaste o tempo de entrada. Falta.', 'Foste ao chão e ele seguiu.']],
  leave: [['Apontaste, o lateral pegou e tu fechaste por dentro.', 'Comunicação perfeita. O espaço desapareceu.'], ['Ninguém pegou no homem. Ficou solto.']],
  duel: [['Ganhaste a segunda bola.', 'Chegaste primeiro e jogaste bem.'], ['Perdeste a dividida.', 'A bola escapou-te por pouco.']],
  long: [['Bola longa bem medida. A defesa deles recua a correr.'], ['Bateste para ninguém.']],
  talk: [['Responderam. Vê-se nos dez minutos seguintes.', 'Baixou a tensão. A equipa voltou a jogar.'], ['Não caiu bem. Alguém virou costas.', 'As palavras perderam-se no barulho.']],
};
const SAVE = ['O guarda-redes defende para canto.', 'Defesa apertada, junto ao poste.', 'Rematas bem, ele adivinha.', 'Boa defesa. Levas as mãos à cabeça.'], OFFT = ['Passa ao lado.', 'Por cima. Faltou dobrar o corpo.', 'A rasar o poste.', 'Saiu torto, estavas desequilibrado.'], BLOCK = ['Bateu num defesa.', 'Bloqueado antes de chegar à baliza.'], GOL = ['Golo. É teu.', 'Golo! A bola bate na rede e o banco vem todo.', 'Golo. Nem festejas, apontas para cima.', 'Golo. Baixa, colocada, sem hipótese.'], ASG = ['{N} não falha. Assistência tua.', '{N} encosta. O golo é dele, a jogada é tua.', 'Golo de {N}. Vem direito a ti a apontar.'], MISS = ['{N} permite a defesa.', '{N} atira por cima. O passe merecia mais.', '{N} demora e perde o ângulo.'];
const tl = (a, v) => pick(a).replace('{N}', v || 'o colega').replace('{F}', v || 'o colega');

function perceived(mo, o) { if (mo.scan && o.sec && !mo.vis.includes(o.sec) && !['shield', 'slow'].includes(o.k)) return null; const p = ['shot', 'pen'].includes(o.k) ? clamp(Math.pow(o.p, .55), 0, 1) : o.p; return clamp(p + (o.n || 0), .02, .98); }
const RISK = p => p == null ? ['Às cegas', 0] : p >= .8 ? ['Seguro', 4] : p >= .6 ? ['Provável', 3] : p >= .4 ? ['Dividido', 2] : p >= .22 ? ['Arriscado', 1] : ['Muito difícil', 1];

function resolve(M, mo, o, elapsed = 0) {
  const s = M.st, a = S.p.a, G = mo.G; let p = o.p; const blind = mo.scan && o.sec && !mo.vis.includes(o.sec) && !['shield', 'slow'].includes(o.k); if (blind) p -= .12; if (mo.gl0 && mo.gl0 === mo.gl) p -= .03; const late = clamp((elapsed - mo.T * .6) / mo.T, 0, 1); if (!['shot', 'pen'].includes(o.k)) p -= late * .14; p = clamp(p, .01, .985);
  if (mo.scan) { s.scanM += mo.gl0; s.scanN += mo.gl0 - mo.gl; if (mo.gl0 !== mo.gl) { addAttr('scan', .006 * (mo.gl0 - mo.gl)); ident(0, 0, .05); } }
  const ok = chance(p); const who = o.ti != null ? nm(M, G.tm.find(t => t.i === o.ti) || G.tm[0]) : G.from ? nm(M, G.from) : null; const own = G.me.y < 46; const r = { ok, o, txt: '', goal: 0, as: 0, opg: 0, next: null, dq: o.dq, blind, to: o.to }; let rp = (o.dq - .62) * .15; const up = ['build', 'lines', 'back', 'wing'].includes(mo.kind) && G.presser && dist(G.presser, G.me) < 4; if (up) s.uP++; ident(o.id3[0] * .5, o.id3[1] * .5, o.id3[2] * .5); if (!['talk'].includes(o.k)) M.inf += .4;
  const lose = (c = 1) => { s.loss++; if (own) s.lossOwn++; rp -= own ? .26 : .1 * c; if (chance(o.c * (own ? 3.1 : 1.1) * Math.exp((M.sOp - M.sMy) / 26))) { M.go++; r.opg = 1; rp -= own ? .5 : .12; } };
  const mate = (q, txt) => { const t = M.mates[o.ti]; const g = clamp(q * Math.exp(((t ? t.o : M.sMy) - lvlOf(M)) / 30), .02, .88); if (chance(g)) { M.gm++; s.as++; r.as = 1; rp += .72; r.txt += ' ' + tl(ASG, who); } else r.txt += ' ' + tl(MISS, who); };
  const k = o.k; r.txt = k === 'shot' || k === 'pen' ? '' : tl(R1[k][ok ? 0 : 1], who);
  if (['safe', 'prog', 'through', 'square', 'cross'].includes(k)) { if (k !== 'cross') { s.pA++; if (ok) s.pC++; } }
  if (k === 'safe') { rp += ok ? .025 : 0; if (!ok) lose(1.4); else if (chance(.05 + o.v)) r.txt += ' A jogada cresce pelo outro lado.'; }
  else if (k === 'prog') { if (ok) { s.prog++; rp += .12; if (o.v > .05 && chance(.3)) { s.ch++; rp += .1; mate(clamp(o.v * .6, .03, .14)); } else if (chance(.3) && mo.kind === 'build') r.next = { k: 'lines', t: 'A bola vem outra vez para ti, mais à frente.' }; } else lose(); }
  else if (k === 'through') { s.tbA++; if (ok) { s.tbC++; s.prog++; s.ch++; rp += .24; mate(.19); } else lose(.4); }
  else if (k === 'square') { if (ok) { s.ch++; rp += .14; mate(clamp(o.v * .75, .05, .3)); } else lose(.5); }
  else if (k === 'cross') { s.crA++; if (ok) { s.crC++; s.ch++; rp += .17; mate(.1); } else rp -= .035; }
  else if (k === 'carry' || k === 'slow' || k === 'shield') { if (ok) { rp += k === 'carry' ? .08 : .04; if (k === 'shield') { s.duA++; s.duW++; } if (k === 'carry' && o.to.y > 58 && chance(.45)) r.next = { k: o.to.y > 80 ? 'long' : o.to.y > 68 && Math.abs(o.to.x - 34) > 18 ? 'wing' : 'lines', at: o.to, t: 'Continuas com ela.' }; } else { if (k === 'shield') s.duA++; lose(); } }
  else if (k === 'dribble' || k === 'turn') { s.drA++; s.duA++; if (ok) { s.drC++; s.duW++; rp += k === 'turn' ? .13 : .17; if (mo.kind === 'box') r.next = { k: 'box', at: { x: o.to.x, y: o.to.y }, t: 'Ganhaste o espaço. Agora é a baliza.', open: 1 }; else if (chance(.62)) r.next = { k: k === 'turn' ? (G.me.y > 60 ? 'long' : 'trans') : o.to.y > 84 && Math.abs(o.to.x - 34) < 22 ? 'box' : o.to.y > 80 && Math.abs(o.to.x - 34) < 20 ? 'long' : o.id === 'cN' ? 'cutback' : 'long', at: o.to, t: 'Ficaste de frente. E agora?' }; } else { if (chance(.2)) { r.ok = true; r.foul = 1; s.won++; r.txt = 'Derrubado. Falta a nosso favor.'; rp += .07; if (G.me.y > 77 && Math.abs(G.me.x - 34) < 18 && chance(.45)) r.next = G.me.y > 88 && chance(.5) ? { k: 'pen', t: 'Dentro da área. Penálti.' } : { k: 'fk', t: 'Livre perigoso.' }; } else lose(.9); } }
  else if (k === 'shot' || k === 'pen') {
    s.sh++; s.xg += k === 'pen' ? .78 : o.gx || o.p; if (ok) { M.gm++; s.g++; s.sot++; r.goal = 1; rp += 1; r.txt = pick(GOL); } else { const t = rnd(); const on = k === 'pen' ? .62 : .36; if (o.bl && t < .28) r.txt = pick(BLOCK); else if (t < .28 + on) { s.sot++; r.txt = k === 'pen' ? 'O guarda-redes adivinhou o lado.' : pick(SAVE); rp += k === 'pen' ? -.45 : .05; if (k !== 'pen' && chance(.09)) r.next = { k: 'box', at: { x: clamp(34 + jit(6), 24, 44), y: 97 }, t: 'Ressalto à tua frente.' }; } else { r.txt = k === 'pen' ? 'Ao poste e fora. Silêncio.' : pick(OFFT); rp -= k === 'pen' ? .5 : .05; } }
  } else if (k === 'run') { s.runs++; if (ok) { s.mov++; rp += .08; r.next = { k: o.nx, at: o.nx === 'box' ? { x: o.to.x, y: clamp(o.to.y, 86, 98) } : null, t: o.nx === 'box' ? 'Estás isolado.' : 'Tens a bola.', open: o.nx === 'box' }; } else rp -= .02; }
  else if (k === 'drag') { s.mov++; if (ok) { rp += .1; if (chance(.16)) { M.gm++; r.txt += ' Golo da equipa, no espaço que deixaste.'; rp += .15; r.tg = 1; } } else rp -= .01; }
  else if (k === 'press') { s.prA++; s.defA++; if (ok) { s.prOk++; s.defOk++; rp += .16; if (chance(.42)) r.next = { k: G.me.y > 74 ? 'box' : 'trans', t: 'Recuperaste a bola em zona alta.', at: G.me.y > 74 ? { x: clamp(G.ball.x, 20, 48), y: rr(84, 90) } : null }; } else { rp -= .08; if (chance(.05 * Math.exp((M.sOp - M.sMy) / 26))) { M.go++; r.opg = 1; r.txt += ' Saíram pelo teu lado e marcaram.'; rp -= .2; } } }
  else if (k === 'hold') rp += .015;
  else if (['track', 'delay', 'tackle', 'leave'].includes(k)) { s.defA++; s.duA++; if (ok) { s.defOk++; s.duW++; rp += k === 'tackle' ? .19 : .14; } else { rp -= .13; if (k === 'tackle') { s.foul++; if (chance(.3)) { M.cards++; r.card = 1; r.txt += ' Amarelo.'; if (M.cards >= 2) { M.red = true; r.txt += ' O segundo. Estás expulso.'; rp -= 1.1; } } } if (!M.red && chance(o.c * 2 * Math.exp((M.sOp - M.sMy) / 24))) { M.go++; r.opg = 1; r.txt += ' Golo deles.'; rp -= .25; } } }
  else if (k === 'duel') { s.duA++; if (ok) { s.duW++; rp += .08; } else rp -= .05; } else if (k === 'long') { if (ok) { s.prog++; rp += .07; } else rp -= .04; }
  else if (k === 'talk') { if (ok) { if (o.id !== 'quiet') { rp += .08; M.boost = 14; addAttr('lider', .05); if (S.club && !M.nt) S.club.team = clamp(S.club.team + 1.5); } } else { rp -= .06; if (S.club && !M.nt) S.club.team = clamp(S.club.team - 2); } }
  if (up && r.ok) s.uPok++; M.rp += rp; r.rp = rp; M.en = clamp(M.en - (['press', 'track', 'dribble', 'run', 'tackle', 'carry'].includes(k) ? rr(.9, 2) : .4), 12, 100);
  const bst = mo.opts.find(x => x.best); M.dec.push({ m: M.min, k: mo.kind, o: o.t, ok: r.ok ? 1 : 0, dq: round1(o.dq * 10) / 10, b: bst && bst !== o ? bst.t : null, bl: blind ? 1 : 0, rp: Math.round(rp * 100) / 100, g: r.goal, a: r.as, x: o.k }); M.seq++; return r;
}
function nextFrom(M, r) { // encadeia a jogada
  const n = r.next; if (!n || M.chain > 1) { M.chain = 0; return null; } M.chain = (M.chain || 0) + 1; let k = n.k, at = n.at; if (k === 'cutback') { k = 'box'; const left = (at ? at.x : 10) < 34; const mo = genMoment(M, 'wing'); mo.txt = 'Chegaste à linha de fundo. Cabeça levantada.'; return mo; }
  const mo = genMoment(M, k, at); mo.txt = n.t + ' ' + mo.txt; if (n.open) { const sh = mo.opts.find(o => o.k === 'shot'); if (sh) { sh.p = clamp(sh.p * 1.45, .05, .62); sh.t = k === 'box' ? 'Rematar ao poste mais longe' : sh.t; } const all = mo.opts; all.forEach(o => { o.ev = o.p * o.v - (1 - o.p) * o.c; o.evc = o.ev; }); const L = [...all].sort((a, b) => b.evc - a.evc); all.forEach(o => { o.best = o === L[0]; o.dq = clamp((o.evc - L[L.length - 1].evc) / ((L[0].evc - L[L.length - 1].evc) || 1), 0, 1); }); } return mo;
}

// ── Passagem do tempo ──
const AMB = { f: ['{P} marca para a equipa.', 'Golo! Jogada pelo lado contrário, {P} finaliza.', '{P} aparece ao segundo poste. Golo.', 'Canto, confusão, {P} empurra. Golo.'], c: ['Sofremos. Erro na saída de bola.', 'Golo deles, num remate de fora da área.', 'Golo do adversário, de canto.', 'Contra-ataque deles e golo.'], q: ['O jogo está partido a meio-campo.', '{P} remata por cima.', 'O adversário tem mais bola nesta fase.', 'Duelo duro no centro do terreno.', 'O vosso guarda-redes segura um cruzamento.', 'A equipa troca a bola sem progredir.', '{P} ganha um canto.', 'O treinador pede linhas mais juntas.', 'Falta cirúrgica deles a meio-campo.', 'A bancada puxa pela equipa.'] };
function stepMatch(M) { // avança até haver texto, momento teu, intervalo ou fim
  const out = { lines: [], mo: null, ht: false, end: false, ev: null }; const a = S.p.a; let g = 0;
  while (g++ < 60) {
    M.min++; if (M.on) { M.mt++; M.en = clamp(M.en - .33 * (1.28 - a.resist / 150) * [.88, 1, 1.12][M.ap], 10, 100); }
    const ha = M.neu ? 1 : M.home ? 1.12 : .89, base = M.yo ? 1.5 : 1.3, x = (M.sMy - M.sOp) / 22, bo = M.boost > 0 ? 1.18 : 1; if (M.boost > 0) M.boost--; const lf = base * Math.exp(x) * ha * bo * (M.on ? .77 : 1) / 90, lc = base * Math.exp(-x) / ha * (M.on ? .98 : 1) / 90; const P = () => M.mates[wpick([10, 10, 8, 9, 7, 6, 2], () => 1)].n.split(' ').slice(-1)[0];
    if (chance(lf)) { M.gm++; out.lines.push([M.min, pick(AMB.f).replace('{P}', P()), 'f']); } if (chance(lc)) { M.go++; out.lines.push([M.min, pick(AMB.c), 'c']); }
    if (M.sel === 'sup' && M.entAt === M.min && !M.on && M.ent == null) { M.on = true; M.ent = M.min; M.last = M.min - 3; out.lines.push([M.min, 'O quarto árbitro levanta a placa. Entras.', 'me']); }
    if (M.on && M.sel === 'tit' && !M.tr && M.min >= 58 && M.min < 88) { const tired = clamp((52 - M.en) / 260, 0, .16) + (S.p.c.R < 40 ? .02 : 0) + (M.rp < -.5 ? .02 : 0) + .004; if (chance(tired)) { M.on = false; M.out = M.min; out.lines.push([M.min, M.rp > .6 ? 'És substituído. Aplausos.' : 'És substituído.', 'me']); } }
    if (M.red && M.on) { M.on = false; M.out = M.min; out.lines.push([M.min, 'Sais do campo sem olhar para o banco.', 'c']); }
    if (M.on && !M.hurt && chance(.000085 * S.p.prone * (1 + Math.max(0, S.p.c.F - 45) / 30 + Math.max(0, acwr() - 1.3) * 2 + (S.p.pain ? 2 : 0)) * (age() > 31 ? 1.4 : 1))) { M.hurt = true; M.on = false; M.out = M.min; out.lines.push([M.min, 'Sentes algo e sentas-te no relvado. Não consegues continuar.', 'c']); }
    const half = Math.round(M.len / 2); if (M.min === half) { out.ht = true; M.ht = true; return out; } if (M.min >= M.len) { out.end = true; M.done = true; return out; }
    if (M.on) { const gap = M.min - M.last; const rate = (M.tr ? .34 : .125 + clamp((a.semBola + a.posic - 80) / 900, -.02, .05)) * [.9, 1, 1.1][M.ap]; if (gap >= (M.tr ? 2 : 3) && chance(rate)) { M.last = M.min; const diff = M.gm - M.go; const talk = !M.tr && M.min > 30 && (diff <= -1 || (diff === 1 && M.min > 70)) && !M.tk && chance(.14); if (talk) M.tk = 1; const pen = chance(.011) && a.final > 48 && !M.tr; out.mo = genMoment(M, talk ? 'talk' : pen ? 'pen' : chance(.02) && a.efeito > 52 ? 'fk' : null); return out; } }
    if (out.lines.length) return out; if (chance(.055)) { out.lines.push([M.min, pick(AMB.q).replace('{P}', P()), 'q']); return out; }
  } return out;
}
function autoPick(M, mo) { // decide como o Weyne decidiria: melhor leitura, melhor escolha
  const a = S.p.a; const need = ['N', 'W', 'E', 'S'].filter(s => !mo.vis.includes(s)); while (mo.gl > 0 && need.length && chance(.35 + a.scan / 130)) { mo.gl--; mo.vis.push(need.splice(Math.floor(rnd() * need.length), 1)[0]); }
  if (S.cfg.expert) { while (mo.gl > 0 && need.length) { mo.gl--; mo.vis.push(need.shift()); } return mo.opts.slice().sort((x, y) => (y.evc + (perceived(mo, y) == null ? -.02 : 0)) - (x.evc + (perceived(mo, x) == null ? -.02 : 0)))[0]; }
  const t = clamp((a.decis * .6 + a.consc * .25 + a.compost * .15) / 100, .2, .95); return wpick(mo.opts, o => Math.exp((o.dq + (perceived(mo, o) == null ? -.25 : 0)) * lerp(.2, 5.2, Math.pow(t, 1.35))));
}
function autoPlay(M, quick) { let g = 0; while (!M.done && g++ < 900) { const s = stepMatch(M); let mo = s.mo; while (mo) { const o = autoPick(M, mo); const r = resolve(M, mo, o, mo.T * .5); mo = nextFrom(M, r); if (M.red) mo = null; } if (s.ht && !M.done) { /* segue */ } } return M; }
