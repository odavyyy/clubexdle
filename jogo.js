(() => {
'use strict';
const $ = s => document.querySelector(s);
const P = PERSONAGENS;
const porId = Object.fromEntries(P.map(p => [p.id, p]));
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- desenhos ---------- */
function desenho(id) {
  if (ArteClubex.fn[id]) {
    const t = document.createElement('div');
    t.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${porId[id].vb}" aria-hidden="true">${ArteClubex.fn[id]()}</svg>`;
    return t.firstChild;
  }
  const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
  const g = c.getContext('2d');
  if (id === 'cm') {
    c.width = 444; c.height = 660;
    g.translate(2, 10); g.scale(6, 5.7);
    desenhaCerolitosMan(g);
    return c;
  }
  c.width = 520; c.height = 600;
  const pinta = ms => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 520, 600);
    g.translate(260, 570); g.scale(.7, .7);
    ArteCaravela[id](g, ms / 1000, { ph: id.length });
  };
  pinta(900);
  if (!reduz) {
    const roda = ms => { if (!c.isConnected) return; pinta(ms); requestAnimationFrame(roda); };
    requestAnimationFrame(roda);
  }
  return c;
}

/* ---------- datas e sorteio ---------- */
const fmtDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Campo_Grande', year: 'numeric', month: '2-digit', day: '2-digit' });
const INICIO = Date.UTC(2026, 11, 13);
const hojeStr = () => fmtDia.format(new Date());
const numDia = () => Math.round((Date.parse(hojeStr() + 'T00:00:00Z') - INICIO) / 864e5);
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function embaralha(a, semente) {
  let s = hash(semente); const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = Math.floor(s / 4294967296 * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
const mod = (a, n) => ((a % n) + n) % n;
const MODOS = {
  classico: { max: 5, nome: 'Clássico', sub: 'Compare as pistas', titulo: 'Adivinhe quem é o personagem de hoje', pool: P },
  bordao:   { max: 3, nome: 'Bordão', sub: 'Quem disse isso?', titulo: 'De quem é essa fala?', pool: P.filter(p => p.bordao) },
  silhueta: { max: 4, nome: 'Silhueta', sub: 'Só o contorno', titulo: 'De quem é essa silhueta?', pool: P },
  borrao:   { max: 4, nome: 'Borrão', sub: 'Desfocado', titulo: 'Quem está nessa foto borrada?', pool: P }
};
function sorteado(modo, dia) {
  const pool = MODOS[modo].pool, n = pool.length;
  const ciclo = Math.floor(dia / n), i = mod(dia, n);
  const ordem = c => embaralha(pool.map(p => p.id), modo + ':' + c);
  const atual = ordem(ciclo);
  if (atual[0] === ordem(ciclo - 1)[n - 1]) [atual[0], atual[1]] = [atual[1], atual[0]];
  return atual[i];
}

/* ---------- salvar ---------- */
const CHAVE = 'clubexdle.v2';
let salvo = {};
try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { salvo = {}; }
const grava = () => { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) { /* sem armazenamento: joga sem salvar */ } };
const stats = m => ((salvo.stats ||= {})[m] ||= { jogos: 0, seq: 0, melhor: 0, ultimo: null, dist: {} });
function partidaDoDia(m) {
  const d = hojeStr(); salvo.dia ||= {};
  if (!salvo.dia[m] || salvo.dia[m].data !== d) salvo.dia[m] = { data: d, palpites: [], fim: false };
  return salvo.dia[m];
}

/* ---------- estado ---------- */
let modo = 'classico', treino = false;
const treinos = {};
function partida() {
  if (!treino) return partidaDoDia(modo);
  return treinos[modo] ||= novoTreino();
}
function novoTreino(anterior) {
  const pool = MODOS[modo].pool.filter(p => p.id !== anterior);
  return { alvo: pool[Math.floor(Math.random() * pool.length)].id, palpites: [], fim: false };
}
const alvo = () => porId[treino ? partida().alvo : sorteado(modo, numDia())];

/* ---------- comparação ---------- */
const COLUNAS = [
  ['Universo', p => p.universo, (g, a) => g.universo === a.universo ? 'certo' : (g.universo === 'Os dois' || a.universo === 'Os dois') ? 'quase' : 'errado'],
  ['Grupo', p => p.grupo],
  ['Espécie', p => p.especie],
  ['Voz', p => p.voz],
  ['Cores', p => p.cores.join(', '), (g, a) => {
    const comum = g.cores.filter(c => a.cores.includes(c)).length;
    return comum === a.cores.length && comum === g.cores.length ? 'certo' : comum ? 'quase' : 'errado';
  }],
  ['Altura', p => p.altura == null ? '?' : p.altura.toFixed(2).replace('.', ',') + ' m', (g, a) => {
    if (g.altura === a.altura) return 'certo';
    if (g.altura == null || a.altura == null) return 'errado';
    return 'errado ' + (a.altura > g.altura ? 'sobe' : 'desce');
  }]
];
const nota = (col, g, a) => col[2] ? col[2](g, a) : col[1](g) === col[1](a) ? 'certo' : 'errado';

/* ---------- tela ---------- */
function monta() {
  const m = MODOS[modo], s = partida(), a = alvo();
  $('#titulo').textContent = m.titulo;
  document.querySelectorAll('.modo').forEach(b => b.setAttribute('aria-current', b.dataset.modo === modo));
  const restam = m.max - s.palpites.length;
  $('#aviso').textContent = (treino ? 'Treino livre · ' : '') + (s.fim ? `${s.palpites.length} de ${m.max} tentativas` : restam === 1 ? 'Última chance!' : `Restam ${restam} de ${m.max} tentativas`);
  const vidas = $('#vidas'); vidas.replaceChildren();
  for (let i = 0; i < m.max; i++) vidas.append(Object.assign(document.createElement('i'), { className: i >= s.palpites.length ? '' : s.palpites[i] === a.id ? 'certo' : 'errado' }));
  $('#treino').textContent = treino ? 'Voltar ao desafio do dia' : 'Treinar sem limite';
  const pista = $('#pista'); pista.replaceChildren(); pista.className = 'pista pista-' + modo;
  const erros = s.palpites.filter(id => id !== a.id).length;
  if (modo === 'bordao') {
    const q = document.createElement('blockquote'); q.textContent = '“' + a.bordao + '”'; pista.append(q);
    const ultima = erros >= m.max - 1;
    if (a.notaBordao && (ultima || s.fim)) pista.append(Object.assign(document.createElement('small'), { textContent: a.notaBordao }));
    else if (ultima && !s.fim) pista.append(Object.assign(document.createElement('small'), { textContent: 'Dica: ' + a.peca + '.' }));
  }
  if (modo === 'silhueta' || modo === 'borrao') {
    const q = document.createElement('div'); q.className = 'quadro';
    const d = desenho(a.id);
    if (!s.fim) {
      if (modo === 'silhueta') { d.style.filter = 'brightness(0)'; d.style.transform = `scale(${Math.max(1, 3 - erros * .55)})`; }
      else d.style.filter = `blur(${Math.max(8, 28 - erros * 6)}px)` + (erros < m.max - 1 ? ' grayscale(1)' : '');
      q.classList.add('escondido');
    }
    q.append(d); pista.append(q);
  }
  if (modo === 'classico' && !s.fim && erros >= m.max - 1) {
    pista.append(Object.assign(document.createElement('p'), { className: 'dica', textContent: 'Dica: ' + a.peca + '.' }));
  }
  $('#busca').hidden = s.fim;
  $('#campo').value = ''; fechaSugestoes();
  palpites(s, a);
  fim(s, a);
  ontem();
}

function miniatura(id) { const d = document.createElement('span'); d.className = 'mini'; d.append(desenho(id)); return d; }

function palpites(s, a, novo) {
  const box = $('#tabela'); box.replaceChildren();
  $('#legenda').hidden = modo !== 'classico' || !s.palpites.length;
  if (!s.palpites.length) return;
  const lista = [...s.palpites].reverse();
  if (modo !== 'classico') {
    for (const id of lista) {
      const li = document.createElement('div'); li.className = 'tentativa ' + (id === a.id ? 'certo' : 'errado') + (novo === id ? ' novo' : '');
      li.append(miniatura(id), Object.assign(document.createElement('b'), { textContent: porId[id].nome }), Object.assign(document.createElement('span'), { textContent: id === a.id ? 'Acertou' : 'Não é' }));
      box.append(li);
    }
    return;
  }
  const rola = document.createElement('div'); rola.className = 'rola';
  const t = document.createElement('table');
  t.innerHTML = `<thead><tr><th>Personagem</th>${COLUNAS.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead>`;
  const tb = t.createTBody();
  for (const id of lista) {
    const g = porId[id], tr = tb.insertRow(); if (novo === id) tr.className = 'novo';
    const th = document.createElement('th'); th.scope = 'row'; th.append(miniatura(id), Object.assign(document.createElement('span'), { textContent: g.nome })); tr.append(th);
    COLUNAS.forEach((col, i) => {
      const td = tr.insertCell(), n = nota(col, g, a);
      td.className = n; td.style.setProperty('--i', i);
      td.textContent = col[1](g);
      td.title = { certo: 'Correto', quase: 'Parcial', errado: 'Incorreto' }[n.split(' ')[0]] + (n.includes('sobe') ? ', o secreto é mais alto' : n.includes('desce') ? ', o secreto é mais baixo' : '');
      td.setAttribute('aria-label', td.textContent + ': ' + td.title);
    });
  }
  rola.append(t); box.append(Object.assign(document.createElement('p'), { className: 'rolar', textContent: 'Arraste a tabela pro lado pra ver tudo' }), rola);
}

function fim(s, a) {
  const box = $('#fim'); box.hidden = !s.fim; box.replaceChildren();
  if (!s.fim) return;
  const n = s.palpites.length, ganhou = s.palpites.includes(a.id);
  const d = document.createElement('div'); d.className = 'retrato'; d.append(desenho(a.id));
  const txt = document.createElement('div');
  txt.innerHTML = `<h2>${ganhou ? 'Entrou no Clubex!' : 'Era essa a resposta'}</h2><p class="nome"></p><p class="papel"></p><p class="conta">${ganhou ? (n === 1 ? 'De primeira. Muita aura.' : `Você acertou em ${n} tentativas.`) : 'Acabaram as tentativas.'}</p>`;
  txt.querySelector('.nome').textContent = a.nome; txt.querySelector('.papel').textContent = a.papel;
  const botoes = document.createElement('div'); botoes.className = 'botoes';
  const bt = (t, f, c = '') => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t, className: 'btn ' + c }); b.onclick = f; botoes.append(b); return b; };
  if (treino) bt('Jogar de novo', () => { treinos[modo] = novoTreino(a.id); monta(); $('#campo').focus(); });
  else {
    const b = bt('Compartilhar resultado', async () => {
      const texto = textoShare(s, a);
      try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); b.textContent = 'Copiado!'; } }
      catch (e) { if (e.name !== 'AbortError') { b.textContent = 'Não deu pra copiar'; } }
    });
    const ordem = Object.keys(MODOS), prox = ordem.find(m => m !== modo && !partidaDoDia(m).fim);
    if (prox) bt('Próximo: ' + MODOS[prox].nome, () => trocaModo(prox), 'claro');
  }
  txt.append(botoes);
  if (!treino) txt.append(Object.assign(document.createElement('p'), { className: 'relogio', id: 'relogio' }));
  box.append(d, txt); relogio();
}

function textoShare(s, a) {
  const linhas = modo === 'classico'
    ? s.palpites.map(id => COLUNAS.map(c => ({ certo: '🟩', quase: '🟨', errado: '🟥' })[nota(c, porId[id], a).split(' ')[0]]).join('')).reverse()
    : [s.palpites.map(id => id === a.id ? '🟩' : '🟥').join('')];
  return `Clubexdle ${MODOS[modo].nome} #${numDia() + 1}: ${s.palpites.includes(a.id) ? s.palpites.length : 'X'}/${MODOS[modo].max}\n${linhas.join('\n')}\n${location.origin + location.pathname}`;
}

function relogio() {
  const el = $('#relogio'); if (!el) return;
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Campo_Grande', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()).split(':').map(Number);
  let r = 86400 - (h * 3600 + m * 60 + s);
  const dois = n => String(n).padStart(2, '0');
  el.textContent = `Próximo personagem em ${dois(Math.floor(r / 3600))}:${dois(Math.floor(r / 60) % 60)}:${dois(r % 60)}`;
}

function ontem() {
  const d = numDia(), box = $('#ontem');
  box.hidden = treino || d < 1;
  if (!box.hidden) box.innerHTML = `Ontem era <b>${porId[sorteado(modo, d - 1)].nome}</b>`;
}

/* ---------- palpite ---------- */
function chutar(id) {
  const s = partida(), a = alvo();
  if (s.fim || s.palpites.includes(id)) return;
  s.palpites.push(id);
  const ganhou = id === a.id;
  if (ganhou || s.palpites.length >= MODOS[modo].max) {
    s.fim = true;
    if (!treino) registra(s.palpites.length, ganhou);
  }
  if (!treino) grava();
  monta();
  palpites(s, a, id);
  let atraso = 0;
  if (modo === 'classico') { COLUNAS.forEach((col, i) => Som.casa(nota(col, porId[id], a).split(' ')[0], i * .16)); atraso = COLUNAS.length * .16 + .1; }
  else if (!ganhou && !s.fim) Som.errado();
  if (s.fim) { if (ganhou) { Som.vitoria(atraso); festa(); } else Som.derrota(atraso); $('#fim').scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'nearest' }); }
  else $('#campo').focus({ preventScroll: true });
}
function registra(n, ganhou) {
  const e = stats(modo), d = numDia();
  if (!ganhou) { e.seq = 0; return; }
  if (e.ultimo === d) return;
  e.seq = e.ultimo === d - 1 ? e.seq + 1 : 1;
  e.melhor = Math.max(e.melhor, e.seq); e.ultimo = d; e.jogos++;
  e.dist[n] = (e.dist[n] || 0) + 1;
}

/* ---------- autocompletar ---------- */
const limpa = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/-/g, ' ').trim();
let opcoes = [], sel = 0;
function sugere() {
  const q = limpa($('#campo').value), ul = $('#sugestoes'), usados = partida().palpites, pool = MODOS[modo].pool;
  if (!q) return fechaSugestoes();
  const nomes = p => [p.nome, ...(q.length >= 3 ? p.apelidos : [])].map(limpa);
  const peso = p => nomes(p).some(n => n.startsWith(q)) ? 0 : nomes(p).some(n => n.split(' ').some(w => w.startsWith(q))) ? 1 : nomes(p).some(n => n.includes(q)) ? 2 : 9;
  opcoes = pool.filter(p => !usados.includes(p.id) && peso(p) < 9).sort((x, y) => peso(x) - peso(y) || x.nome.localeCompare(y.nome)).slice(0, 6);
  sel = 0; ul.replaceChildren();
  opcoes.forEach((p, i) => {
    const li = document.createElement('li'); li.role = 'option'; li.id = 'op' + i; li.setAttribute('aria-selected', i === 0);
    if (modo === 'classico') li.append(miniatura(p.id));
    li.append(Object.assign(document.createElement('span'), { textContent: p.nome }));
    li.onmousedown = e => { e.preventDefault(); chutar(p.id); };
    ul.append(li);
  });
  if (!opcoes.length) ul.append(Object.assign(document.createElement('li'), { className: 'nada', textContent: 'Ninguém com esse nome por aqui.' }));
  ul.hidden = false; $('#campo').setAttribute('aria-expanded', 'true');
}
function fechaSugestoes() { opcoes = []; $('#sugestoes').hidden = true; $('#campo').setAttribute('aria-expanded', 'false'); }
$('#campo').addEventListener('input', () => { Som.tecla(); sugere(); });
$('#campo').addEventListener('focus', sugere);
$('#campo').addEventListener('blur', fechaSugestoes);
$('#campo').addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!opcoes.length) return;
    sel = mod(sel + (e.key === 'ArrowDown' ? 1 : -1), opcoes.length);
    document.querySelectorAll('#sugestoes li').forEach((li, i) => li.setAttribute('aria-selected', i === sel));
  } else if (e.key === 'Escape') fechaSugestoes();
});
$('#busca').addEventListener('submit', e => { e.preventDefault(); if (opcoes[sel]) chutar(opcoes[sel].id); });

/* ---------- festa: chuva de cartolinhas ---------- */
function festa() {
  if (reduz) return;
  const cores = ['#E7B52C', '#F06BC8', '#6BD93A', '#F2C230', '#8B5BD6'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i'); c.className = 'confete';
    c.style.cssText = `left:${Math.random() * 100}vw;background:${cores[i % cores.length]};animation-delay:${Math.random() * .5}s;animation-duration:${1.8 + Math.random() * 1.4}s`;
    c.onanimationend = () => c.remove(); document.body.append(c);
  }
}

/* ---------- janelas ---------- */
function abreStats() {
  const corpo = $('#janela-corpo'); corpo.replaceChildren();
  const e = stats(modo), dist = Object.entries(e.dist), max = Math.max(1, ...dist.map(d => d[1]));
  corpo.innerHTML = `<h2>Estatísticas · ${MODOS[modo].nome}</h2>
    <div class="numeros"><div><b>${e.jogos}</b>vitórias</div><div><b>${e.ultimo >= numDia() - 1 && e.ultimo != null ? e.seq : 0}</b>sequência</div><div><b>${e.melhor}</b>melhor</div></div>
    ${dist.length ? '<h3>Acertos por tentativa</h3>' + dist.sort((a, b) => a[0] - b[0]).map(([n, q]) => `<div class="barra"><span>${n}</span><i style="width:${q / max * 85}%">${q}</i></div>`).join('') : '<p>Acerte o desafio do dia para começar a contar.</p>'}`;
  $('#janela').showModal();
}
function abreAjuda() {
  $('#janela-corpo').innerHTML = `<h2>Como jogar</h2>
    <p>Todo dia tem um personagem secreto em cada modo. Escreva um nome e escolha na lista.</p>
    <p><b>Clássico:</b> as cores comparam o seu palpite com o secreto.</p>
    <p class="chave"><span class="certo">Correto</span><span class="quase">Parcial</span><span class="errado">Incorreto</span></p>
    <p>As tentativas são contadas: 5 no Clássico, 3 no Bordão, 4 na Silhueta e no Borrão. A dica só aparece na última.</p>
    <p>Na altura, a seta diz se o secreto é mais alto (↑) ou mais baixo (↓).</p>
    <p><b>Bordão:</b> adivinhe quem fala a frase.<br><b>Silhueta:</b> o contorno se afasta a cada erro.<br><b>Borrão:</b> a imagem fica mais nítida a cada erro.</p>
    <p>O desafio troca à meia-noite de Naviraí. Sem paciência de esperar? Use o treino livre.</p>`;
  $('#janela').showModal();
}
$('#b-stats').onclick = () => { Som.janela(); abreStats(); };
$('#b-ajuda').onclick = () => { Som.janela(); abreAjuda(); };
const botaoSom = $('#b-som');
const pintaSom = () => { botaoSom.classList.toggle('mudo', !Som.ligado); botaoSom.setAttribute('aria-pressed', Som.ligado); botaoSom.title = Som.ligado ? 'Desligar o som' : 'Ligar o som'; };
botaoSom.onclick = () => { Som.alterna(); pintaSom(); };
pintaSom();
$('#janela').addEventListener('click', e => { if (e.target === $('#janela') || e.target.closest('.fecha')) $('#janela').close(); });

/* ---------- navegação ---------- */
function trocaModo(m) { modo = m; if (location.hash !== '#' + m) history.replaceState(null, '', '#' + m); monta(); mostra('jogo'); }
function mostra(qual) {
  $('#tela-jogo').hidden = qual !== 'jogo';
  $('#tela-arquivo').hidden = qual !== 'arquivo';
  $('#aba-jogo').setAttribute('aria-current', qual === 'jogo');
  $('#aba-arquivo').setAttribute('aria-current', qual === 'arquivo');
  document.body.classList.toggle('no-arquivo', qual === 'arquivo');
  if (qual === 'arquivo') montaArquivo();
}
function rota() {
  const h = location.hash.slice(1);
  if (h === 'arquivo') mostra('arquivo');
  else { if (MODOS[h]) modo = h; monta(); mostra('jogo'); }
}
document.querySelectorAll('.modo').forEach(b => b.onclick = () => { Som.botao(); trocaModo(b.dataset.modo); });
document.querySelectorAll('.abas a').forEach(b => b.addEventListener('click', () => Som.botao()));
$('#treino').onclick = () => { Som.botao(); treino = !treino; monta(); };
addEventListener('hashchange', rota);

/* ---------- arquivo ---------- */
let arquivoPronto = false;
function montaArquivo() {
  if (arquivoPronto) return; arquivoPronto = true;
  const g = $('#galeria'), filtro = $('#filtro');
  for (const p of P) {
    const c = document.createElement('article'); c.className = 'ficha'; c.dataset.u = p.universo;
    c.innerHTML = '<div class="palco"></div><div class="txt"><h3></h3><p></p><p class="bordao"></p></div>';
    c.querySelector('.palco').append(desenho(p.id));
    c.querySelector('h3').textContent = p.nome;
    c.querySelector('p').textContent = p.papel;
    c.querySelector('.bordao').textContent = p.bordao ? '“' + p.bordao + '”' : '';
    g.append(c);
  }
  filtro.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    filtro.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const u = b.dataset.u;
    g.querySelectorAll('.ficha').forEach(f => f.hidden = !!u && f.dataset.u !== u && f.dataset.u !== 'Os dois');
  });
}
document.querySelectorAll('.video').forEach(v => v.onclick = () => {
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.id}?autoplay=1`;
  f.title = v.dataset.titulo; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  const q = Object.assign(document.createElement('div'), { className: 'video' }); q.append(f); v.replaceWith(q);
});

/* ---------- início ---------- */
$('#defs').innerHTML = ArteClubex.DEFS;
document.querySelectorAll('[data-boneco]').forEach(e => e.append(desenho(e.dataset.boneco)));
let diaAtual = hojeStr();
setInterval(() => { if (hojeStr() !== diaAtual) { diaAtual = hojeStr(); monta(); } else relogio(); }, 1000);
rota();
})();
