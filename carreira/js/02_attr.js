'use strict';
// ───────────────────────── Atributos, posições e treino ─────────────────────────
const ATTR = {
  tec: { n: 'Técnica', k: {
    ctrl: 'Controlo de bola', toque: 'Primeiro toque', pCurto: 'Passe curto', pLongo: 'Passe longo', ruptura: 'Passe de ruptura', visao: 'Visão de jogo',
    drible: 'Drible', condCurta: 'Condução curta', peFraco: 'Pé fraco', fintas: 'Fintas', remate: 'Remate', final: 'Finalização', rLonge: 'Remate de longe',
    cruz: 'Cruzamento', efeito: 'Efeito', protec: 'Protecção de bola', rPressao: 'Recepção sob pressão' } },
  fis: { n: 'Física', k: {
    acel: 'Aceleração', veloc: 'Velocidade máxima', agil: 'Agilidade', equil: 'Equilíbrio', forca: 'Força', resist: 'Resistência', explos: 'Explosão',
    salto: 'Impulsão', coord: 'Coordenação', recup: 'Recuperação' } },
  men: { n: 'Mental', k: {
    compost: 'Compostura', confi: 'Confiança', concen: 'Concentração', decis: 'Decisão', antec: 'Antecipação', criat: 'Criatividade', posic: 'Posicionamento',
    agress: 'Agressividade competitiva', lider: 'Liderança', determ: 'Determinação', consist: 'Consistência', resil: 'Resiliência', profis: 'Profissionalismo' } },
  tac: { n: 'Táctica', k: {
    scan: 'Varrimento (scanning)', consc: 'Consciência do jogo', espaco: 'Leitura do espaço', entreL: 'Movimento entre linhas', posDef: 'Posicionamento defensivo',
    pressao: 'Inteligência na pressão', trans: 'Leitura das transições', semBola: 'Movimento sem bola', gestao: 'Gestão do jogo', ritmo: 'Percepção do ritmo' } },
};
const AK = Object.values(ATTR).flatMap(g => Object.keys(g.k));
const ANAME = Object.assign({}, ...Object.values(ATTR).map(g => g.k));
const AGROUP = {}; for (const [g, v] of Object.entries(ATTR)) for (const k in v.k) AGROUP[k] = g;

// Ponto de partida aos 16 anos: boa bola, pouca leitura de jogo, quase nenhuma competição.
const START_A = {
  ctrl: 55, toque: 49, pCurto: 50, pLongo: 42, ruptura: 44, visao: 48, drible: 56, condCurta: 56, peFraco: 37, fintas: 58, remate: 46, final: 41, rLonge: 43,
  cruz: 40, efeito: 46, protec: 43, rPressao: 39,
  acel: 55, veloc: 53, agil: 58, equil: 56, forca: 39, resist: 43, explos: 51, salto: 43, coord: 54, recup: 53,
  compost: 39, confi: 39, concen: 45, decis: 40, antec: 41, criat: 57, posic: 40, agress: 44, lider: 35, determ: 70, consist: 35, resil: 54, profis: 60,
  scan: 37, consc: 39, espaco: 44, entreL: 43, posDef: 33, pressao: 37, trans: 39, semBola: 42, gestao: 32, ritmo: 38,
};
// Desvio do tecto de cada atributo em relação ao potencial escondido
const CAP_OFF = {
  ctrl: 6, toque: 5, pCurto: 3, pLongo: 0, ruptura: 4, visao: 5, drible: 8, condCurta: 8, peFraco: -2, fintas: 8, remate: 1, final: 2, rLonge: 2, cruz: 1, efeito: 4, protec: -1, rPressao: 3,
  acel: 5, veloc: 2, agil: 7, equil: 5, forca: -9, resist: 0, explos: 3, salto: -9, coord: 5, recup: 2,
  compost: 2, confi: 4, concen: 1, decis: 3, antec: 2, criat: 9, posic: 1, agress: -3, lider: 0, determ: 10, consist: 1, resil: 6, profis: 8,
  scan: 4, consc: 3, espaco: 4, entreL: 5, posDef: -9, pressao: -2, trans: 1, semBola: 3, gestao: 1, ritmo: 2,
};

const POS = {
  CM: { n: 'Médio centro', s: 'MC', w: { pCurto: 9, pLongo: 5, toque: 7, rPressao: 8, visao: 6, ctrl: 5, scan: 8, consc: 6, decis: 8, ritmo: 6, gestao: 4, posDef: 5, trans: 4, pressao: 4, resist: 6, compost: 5, concen: 3, posic: 4, forca: 3, antec: 4, protec: 4, equil: 2, espaco: 3, ruptura: 3 } },
  CAM: { n: 'Médio ofensivo', s: 'MO', w: { visao: 9, ruptura: 9, criat: 8, toque: 7, ctrl: 6, entreL: 8, pCurto: 6, decis: 7, espaco: 6, rLonge: 4, drible: 5, condCurta: 5, compost: 5, final: 4, scan: 5, agil: 3, semBola: 4, peFraco: 2, efeito: 2, rPressao: 5 } },
  LW: { n: 'Extremo esquerdo', s: 'EE', w: { drible: 9, acel: 8, condCurta: 7, agil: 6, veloc: 6, fintas: 5, ctrl: 6, explos: 5, cruz: 5, final: 6, remate: 3, decis: 6, criat: 5, semBola: 5, equil: 4, visao: 4, peFraco: 3, ruptura: 3, toque: 5, trans: 3, compost: 4, efeito: 3 } },
  ST: { n: 'Ponta-de-lança', s: 'PL', w: { final: 11, semBola: 8, compost: 8, remate: 6, posic: 7, toque: 6, acel: 6, veloc: 5, forca: 5, protec: 5, salto: 4, antec: 6, decis: 5, explos: 3, peFraco: 4, espaco: 4, rLonge: 2, drible: 3 } },
};
const POSK = ['LW', 'CAM', 'CM', 'ST'];
for (const p of POSK) POS[p].sum = sum(Object.values(POS[p].w));

const PSY = { confianca: 'Confiança', motivacao: 'Motivação', disciplina: 'Disciplina', concentracao: 'Concentração', pressao: 'Gestão da pressão', autocrenca: 'Crença em si', emocional: 'Controlo emocional', adaptacao: 'Adaptação', resiliencia: 'Resiliência' };

// Exercícios: cat, nome, carga (UA por sessão normal), efeitos (somam ~1), o que pede
const EX = {
  // Técnica
  dominio: { c: 'tec', n: 'Domínio de bola', l: 190, e: { ctrl: .4, condCurta: .25, coord: .2, equil: .15 }, t: 'Toques curtos, mudanças de ritmo, bola sempre a um palmo do pé.' },
  insideOut: { c: 'tec', n: 'Parte de dentro e de fora', l: 190, e: { condCurta: .4, ctrl: .25, agil: .15, drible: .2 }, t: 'Dentro-fora em linha e em curva, com mudança de direcção.' },
  sola: { c: 'tec', n: 'Controlo de sola', l: 170, e: { ctrl: .35, protec: .25, condCurta: .25, equil: .15 }, t: 'Puxar, rolar e esconder a bola do adversário.' },
  croqueta: { c: 'tec', n: 'La Croqueta', l: 190, e: { fintas: .35, rPressao: .25, condCurta: .25, agil: .15 }, t: 'Pé para pé entre dois adversários, sem perder a passada.' },
  pedaladas: { c: 'tec', n: 'Pedaladas', l: 210, e: { fintas: .45, drible: .25, coord: .2, explos: .1 }, t: 'Uma, duas, saída explosiva. Sem saída não conta.' },
  lcuts: { c: 'tec', n: 'L-cuts', l: 200, e: { fintas: .3, agil: .25, drible: .3, rPressao: .15 }, t: 'Puxar para trás e sair a 90 graus.' },
  toque1: { c: 'tec', n: 'Primeiro toque', l: 180, e: { toque: .5, ctrl: .2, rPressao: .15, peFraco: .15 }, t: 'Bolas pelo ar e pelo chão, sempre a preparar o gesto seguinte.' },
  passe: { c: 'tec', n: 'Precisão de passe', l: 190, e: { pCurto: .4, pLongo: .2, ruptura: .2, efeito: .1, peFraco: .1 }, t: 'Parede, alvos e passes tensos a 10, 20 e 30 metros.' },
  fraco: { c: 'tec', n: 'Pé fraco', l: 180, e: { peFraco: .7, ctrl: .1, cruz: .1, final: .1 }, t: 'Tudo com a esquerda: passe, recepção, remate.' },
  cones: { c: 'tec', n: 'Drible entre cones', l: 220, e: { drible: .4, condCurta: .25, agil: .2, coord: .15 }, t: 'Percurso com cronómetro e olhos levantados.' },
  pressaoRec: { c: 'tec', n: 'Receber sob pressão', l: 230, e: { rPressao: .45, protec: .2, toque: .2, scan: .15 }, t: 'De costas, com um colega a apertar. Precisa de companhia.', need: 1 },
  finaliza: { c: 'tec', n: 'Finalização', l: 220, e: { final: .4, remate: .25, rLonge: .2, compost: .15 }, t: 'Remates de dentro e de fora da área, com os dois pés.' },
  cruza: { c: 'tec', n: 'Cruzamento e efeito', l: 200, e: { cruz: .45, efeito: .35, peFraco: .1, pLongo: .1 }, t: 'Bola em movimento, do corredor para a área.' },
  // Táctica
  scanning: { c: 'tac', n: 'Varrimento antes da bola', l: 90, e: { scan: .55, consc: .25, decis: .2 }, t: 'Olhar por cima do ombro duas vezes antes de cada recepção.' },
  conscEx: { c: 'tac', n: 'Consciência do jogo', l: 80, e: { consc: .45, antec: .25, espaco: .3 }, t: 'Situações reduzidas com paragens: onde estavam todos?' },
  posicEx: { c: 'tac', n: 'Posicionamento', l: 100, e: { posic: .4, posDef: .3, espaco: .3 }, t: 'Ocupar o espaço certo nas quatro fases do jogo.' },
  leitura: { c: 'tac', n: 'Leitura de jogo em vídeo', l: 25, e: { antec: .25, consc: .25, gestao: .2, ritmo: .3 }, t: 'Uma hora de vídeo com perguntas, não com resumos.' },
  decisao: { c: 'tac', n: 'Tomada de decisão', l: 150, e: { decis: .5, visao: .2, compost: .15, pCurto: .15 }, t: 'Jogos de 3 contra 2 com regras que mudam a meio.', need: 1 },
  semBolaEx: { c: 'tac', n: 'Movimento sem bola', l: 160, e: { semBola: .45, entreL: .3, espaco: .25 }, t: 'Desmarcações de apoio, ruptura e arrasto.' },
  pressaoEx: { c: 'tac', n: 'Pressão', l: 210, e: { pressao: .45, agress: .15, resist: .15, posDef: .25 }, t: 'Quando saltar, por que lado, com quem atrás.', need: 1 },
  transEx: { c: 'tac', n: 'Transições', l: 230, e: { trans: .5, decis: .15, acel: .15, resist: .2 }, t: 'Os cinco segundos a seguir a ganhar ou perder a bola.', need: 1 },
  criarEsp: { c: 'tac', n: 'Criar espaço', l: 150, e: { espaco: .35, entreL: .35, criat: .15, semBola: .15 }, t: 'Arrastar o marcador para abrir a linha a outro.' },
  // Física
  forcaEx: { c: 'fis', n: 'Força geral', l: 230, e: { forca: .55, protec: .1, equil: .15, recup: .2 }, t: 'Padrões básicos com técnica limpa, adequados à idade.' },
  potencia: { c: 'fis', n: 'Potência', l: 250, e: { explos: .45, salto: .3, acel: .25 }, t: 'Saltos e lançamentos, poucas repetições, qualidade total.' },
  acelEx: { c: 'fis', n: 'Aceleração', l: 240, e: { acel: .55, explos: .25, coord: .2 }, t: 'Saídas de 5 a 15 metros com recuperação completa.' },
  sprintEx: { c: 'fis', n: 'Sprint', l: 270, e: { veloc: .55, acel: .25, resist: .2 }, t: 'Corrida lançada de 20 a 40 metros.' },
  agilEx: { c: 'fis', n: 'Agilidade', l: 210, e: { agil: .5, equil: .25, coord: .25 }, t: 'Travar e sair, com estímulo visual.' },
  coordEx: { c: 'fis', n: 'Coordenação', l: 140, e: { coord: .5, equil: .25, agil: .25 }, t: 'Escada, ritmo e dissociação.' },
  resistEx: { c: 'fis', n: 'Resistência', l: 300, e: { resist: .65, recup: .25, determ: .1 }, t: 'Intervalado curto, perto do esforço do jogo.' },
  inferior: { c: 'fis', n: 'Força de membros inferiores', l: 260, e: { forca: .35, explos: .25, veloc: .15, remate: .15, salto: .1 }, t: 'Agachamento, afundo e excêntricos de posteriores.' },
  superior: { c: 'fis', n: 'Força de membros superiores', l: 170, e: { forca: .6, protec: .3, equil: .1 }, t: 'Empurrar, puxar e rodar. Serve para aguentar o duelo.' },
  // Mental
  visual: { c: 'men', n: 'Visualização', l: 8, e: { compost: .35, confi: .35, concen: .3 }, t: 'Dez minutos a ver o gesto antes de o fazer.', psy: { confianca: .5, concentracao: .5 } },
  respira: { c: 'men', n: 'Respiração e foco', l: 5, e: { concen: .45, compost: .4, recup: .15 }, t: 'Baixar o ritmo e escolher onde pôr a atenção.', psy: { emocional: .7, pressao: .5 } },
  diario: { c: 'men', n: 'Diário do jogador', l: 4, e: { consist: .35, profis: .3, resil: .35 }, t: 'O que fiz bem, o que repito amanhã, o que mudo.', psy: { disciplina: .6, resiliencia: .4 } },
  pressSim: { c: 'men', n: 'Simular pressão', l: 150, e: { compost: .4, concen: .2, decis: .2, resil: .2 }, t: 'Última bola, resultado em aberto, colegas a ver.', psy: { pressao: .9 } },
  lideranca: { c: 'men', n: 'Comunicação em campo', l: 60, e: { lider: .6, confi: .2, agress: .2 }, t: 'Falar cedo, curto e útil.', psy: { adaptacao: .5, autocrenca: .3 }, need: 1 },
  // Posicional
  posCM: { c: 'pos', n: 'Programa de médio centro', l: 230, e: { pCurto: .14, rPressao: .16, scan: .14, ritmo: .14, posDef: .1, toque: .12, trans: .1, gestao: .1 }, t: 'Receber de lado, escolher o lado, ditar o ritmo.', pos: 'CM' },
  posCAM: { c: 'pos', n: 'Programa de médio ofensivo', l: 230, e: { entreL: .18, ruptura: .18, visao: .14, espaco: .12, rLonge: .12, decis: .12, toque: .14 }, t: 'Viver entre linhas e servir o último passe.', pos: 'CAM' },
  posLW: { c: 'pos', n: 'Programa de extremo', l: 260, e: { drible: .18, acel: .14, cruz: .13, final: .13, condCurta: .14, semBola: .14, decis: .14 }, t: 'Um contra um, dentro ou linha, e decidir no último terço.', pos: 'LW' },
  posST: { c: 'pos', n: 'Programa de ponta-de-lança', l: 240, e: { final: .22, posic: .16, semBola: .18, protec: .14, compost: .14, antec: .16 }, t: 'Atacar o primeiro poste, segurar e servir.', pos: 'ST' },
  // Preparação de jogo
  adversario: { c: 'prep', n: 'Estudar o adversário', l: 10, e: { antec: .4, consc: .3, gestao: .3 }, t: 'Como defendem, quem salta, onde está o espaço.', prep: 1 },
  planoJogo: { c: 'prep', n: 'Plano de jogo', l: 12, e: { gestao: .35, concen: .35, profis: .3 }, t: 'Três tarefas para o jogo, escritas.', prep: 1 },
  bolasParadas: { c: 'prep', n: 'Bolas paradas', l: 110, e: { efeito: .4, cruz: .3, remate: .3 }, t: 'Livres e cantos, vinte bem feitos.', prep: .6 },
  activacao: { c: 'prep', n: 'Activação', l: 90, e: { coord: .4, acel: .3, concen: .3 }, t: 'Curta e viva, na véspera. Nunca pesada.', prep: .8 },
  // Recuperação
  descanso: { c: 'rec', n: 'Descanso', l: 0, e: {}, t: 'Não fazer nada também é treino.', rec: 7 },
  mobil: { c: 'rec', n: 'Mobilidade e alongamentos', l: 20, e: { recup: .5, agil: .25, equil: .25 }, t: 'Vinte minutos para voltar a ter amplitude.', rec: 6 },
  caminhada: { c: 'rec', n: 'Recuperação activa', l: 60, e: { recup: .6, resist: .4 }, t: 'Bicicleta leve ou caminhada, sem cronómetro.', rec: 5 },
  massagem: { c: 'rec', n: 'Fisioterapia e massagem', l: 5, e: { recup: 1 }, t: 'Mãos de quem sabe nos sítios que doem.', rec: 11, cost: 25 },
  nutricao: { c: 'rec', n: 'Refeição e hidratação planeadas', l: 0, e: { profis: .5, recup: .5 }, t: 'Comer para o treino de amanhã.', rec: 5 },
};
const CAT = { tec: 'Técnica', tac: 'Táctica', fis: 'Física', men: 'Mental', pos: 'Posicional', prep: 'Preparação de jogo', rec: 'Recuperação' };
const INTENS = [{ n: 'Leve', u: .6, l: .6 }, { n: 'Normal', u: 1, l: 1 }, { n: 'Forte', u: 1.28, l: 1.45 }];
// Com quem se treina: qualidade, custo por sessão, condição
const WITH = {
  solo: { n: 'Sozinho', q: .8, cost: 0 },
  colegas: { n: 'Com colegas', q: .92, cost: 0 },
  clube: { n: 'Treinador do clube', q: 1.1, cost: 0 },
  indiv: { n: 'Treinador individual', q: 1.32, cost: 25 },
  pt: { n: 'Preparador físico', q: 1.3, cost: 20, only: ['fis', 'rec'] },
  academia: { n: 'Academia privada', q: 1.18, cost: 15 },
};
// Treino de equipa: distribuição larga
const TEAM_E = { pCurto: .08, toque: .07, rPressao: .05, posic: .07, posDef: .06, pressao: .06, trans: .07, semBola: .07, consc: .06, decis: .07, resist: .08, entreL: .04, concen: .04, agress: .04, final: .04, forca: .03, gestao: .03, ritmo: .04 };

const PRESETS = {
  equilibrado: { n: 'Equilibrado', d: 'Técnica, físico e cabeça em doses que aguentas.', wake: 7, bed: 22.5, wakeF: 8.5, bedF: 23,
    p: [[null, 'mobil', null], [null, 'cones', 'diario'], [null, 'toque1', null], [null, 'acelEx', 'scanning'], [null, 'passe', null], [null, 'finaliza', 'leitura'], ['posLW', null, null]] },
  tecnico: { n: 'Bola no pé', d: 'Muita repetição técnica, pouco peso.', wake: 7, bed: 22.5, wakeF: 8.5, bedF: 23,
    p: [['dominio', null, null], [null, 'croqueta', 'visual'], [null, 'toque1', null], [null, 'cones', 'fraco'], [null, 'passe', null], [null, 'finaliza', null], ['lcuts', 'fraco', null]] },
  atleta: { n: 'Corpo de atleta', d: 'Força, potência e sprint. Exige dormir bem.', wake: 7, bed: 22, wakeF: 8, bedF: 22.5,
    p: [[null, 'caminhada', null], [null, 'forcaEx', 'mobil'], [null, 'acelEx', null], [null, 'inferior', 'respira'], [null, 'agilEx', null], [null, 'potencia', 'mobil'], ['resistEx', null, null]] },
  cabeca: { n: 'Ler o jogo', d: 'Varrimento, vídeo, decisão. Carga baixa.', wake: 7, bed: 22.5, wakeF: 8.5, bedF: 23,
    p: [[null, 'leitura', null], [null, 'scanning', 'diario'], [null, 'semBolaEx', null], [null, 'posicEx', 'leitura'], [null, 'conscEx', null], [null, 'criarEsp', 'scanning'], ['scanning', null, null]] },
  cinco: { n: 'Rotina das 05:00', d: 'Manhãs atléticas antes das aulas. Só funciona se a luz apagar às 20:45.', wake: 5, bed: 20.75, wakeF: 5, bedF: 20.75,
    p: [['mobil', 'leitura', 'diario'], ['acelEx', 'cones', 'visual'], ['coordEx', 'toque1', 'diario'], ['forcaEx', 'scanning', 'respira'], ['agilEx', 'passe', 'diario'], ['mobil', 'finaliza', 'leitura'], ['posLW', 'fraco', 'diario']] },
  recupera: { n: 'Semana de descarga', d: 'Baixar a carga antes que o corpo obrigue.', wake: 7.25, bed: 22, wakeF: 9, bedF: 22.5,
    p: [[null, 'descanso', null], [null, 'mobil', null], [null, 'dominio', 'respira'], [null, 'caminhada', null], [null, 'scanning', null], [null, 'mobil', 'diario'], [null, 'descanso', null]] },
};
