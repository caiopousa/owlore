const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const teclado = () => document.documentElement.classList.contains('teclado'); // quem usa o teclado não espera animação

const { docs, eras, rels } = DADOS;
const doc = (id) => docs.find((d) => d.id === id);
const era = (d) => eras[d.era - 1];
const porDescoberta = [...docs].sort((a, b) => a.found - b.found);
const TIPOS = {
  causa: { nome: t('Causa e efeito'), cor: 'laranja', traco: [] },
  lugar: { nome: t('Mesmo lugar'), cor: 'preto', traco: [14, 4] },
  personagem: { nome: t('Mesmo personagem'), cor: 'preto', traco: [2, 5] },
  misterio: { nome: t('Mistério'), cor: 'selado', traco: [7, 7] },
};

// ---------- Formas: cada era tem a sua, com mais lados conforme o tempo passa ----------
const LADOS = { 1: 0, 2: 3, 3: 4, 4: 5, 5: 6, 6: 8, 7: 0 }; // 0 = círculo
const pontos = (n, r, giro = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [Math.cos(giro + i * 2 * Math.PI / n) * r, Math.sin(giro + i * 2 * Math.PI / n) * r]);
function forma(n) {
  const traco = (r, classe) => (LADOS[n]
    ? `<polygon class="${classe}" points="${pontos(LADOS[n], r, LADOS[n] % 4 ? undefined : -Math.PI / 2 + Math.PI / LADOS[n]).map((p) => p.map((v) => v.toFixed(2))).join(' ')}"/>`
    : `<circle class="${classe}" r="${r * .9}"/>`);
  return `<svg class="forma" viewBox="-12 -12 24 24" aria-hidden="true">${traco(10, 'fora')}${n === eras.length ? traco(6.5, 'fora') : ''}${traco(4, 'miolo')}</svg>`;
}

// ---------- Estado (só o que já foi lido e as preferências) ----------
// O logo do topo tem um lugar para cada pessoa em volta do fogo: acende quando a ficha dela é aberta. Nada na tela diz o que é, para não adiantar o final
const RODA = ['esker', 'chert', 'riebeck', 'gabbro', 'feldspar', 'solanum', 'prisioneiro'];
const pintarRoda = () => document.querySelectorAll('#lugares .aceso').forEach((c, i) => c.classList.toggle('sim', estado.visitas.includes(RODA[i])));
const CHAVE = 'dossie-kiwi-wiki'; // nome antigo do projeto: trocar apagaria o progresso salvo
let salvo = {};
try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { /* começa do zero */ }
const estado = { lidos: [], visitas: [], ordem: 'aconteceu', era: eras.length, visao: 'cards', som: true, somUi: true, volume: 30, ...salvo };
estado.lidos = estado.lidos.filter(doc); estado.visitas = estado.visitas.filter((id) => RODA.includes(id));
if (![0, 1, 2, 3].includes(estado.nivel)) estado.nivel = null; // null: ainda não escolheu
estado.era = Math.min(estado.era, eras.length);
// Tema: o do aparelho, até a pessoa escolher. O mapa é um canvas e lê as cores daqui.
const tinta = {}, noturno = matchMedia('(prefers-color-scheme: dark)');
function aplicarTema() {
  const escuro = (estado.tema || (noturno.matches ? 'escuro' : 'claro')) === 'escuro', raiz = document.documentElement;
  raiz.dataset.tema = escuro ? 'escuro' : 'claro';
  const cores = getComputedStyle(raiz);
  for (const nome of ['preto', 'branco', 'linha', 'laranja', 'selado']) tinta[nome] = cores.getPropertyValue('--' + nome).trim();
  tinta.fino = +cores.getPropertyValue('--fino');
  $('meta[name=theme-color]').content = tinta.branco;
  document.querySelectorAll('[data-troca=tema]').forEach((b) => b.setAttribute('aria-checked', escuro));
  if (aberto) desenharOnda(doc(aberto));
}
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { /* segue sem salvar */ } };
const lido = (id) => estado.lidos.includes(id);
const sequencia = () => (estado.ordem === 'chegou' ? porDescoberta : docs);

// ---------- Nível de spoiler ----------
// Cada era e artigo tem um nível (coluna "Spoiler" do ideas.md); um trecho pode subir o dele com {1}, {2} ou {3}.
const NIVEIS = [
  [t('Do zero'), t('Nunca joguei ou acabei de decolar.')],
  [t('No meio'), t('Já explorei bastante, mas não terminei.')],
  [t('Vi o final'), t('Terminei o jogo base.')],
  [t('Vi tudo'), t('Terminei também a expansão.')],
];
const rompidos = new Set(); // lacres abertos um a um: valem até recarregar a página
const nivel = () => estado.nivel ?? 0; // quem chega por um link, sem ter escolhido, vê o mínimo
const CADEADO = '<svg class="cadeado" viewBox="0 0 16 18" aria-hidden="true"><path d="M4 8V5a4 4 0 0 1 8 0V8"/><path d="M1.5 8H14.5V17H1.5Z"/><path class="traco" d="M8 11V14"/></svg>';
const nomear = (e, texto, aberto) => { e.innerHTML = aberto ? '' : CADEADO; e.append(texto); return e; }; // tudo o que está lacrado leva o cadeado antes do nome
const visivel = (d) => d.nivel <= nivel() || rompidos.has(d.id);
const eraVisivel = (e) => e.nivel <= nivel() || rompidos.has('e' + e.n);
let mapa = []; // eras que têm algo para mostrar neste nível: colunas do mapa e paradas da linha do tempo
const passoAtual = () => Math.max(0, mapa.findLastIndex((e) => e.n <= estado.era));
const haMais = () => { const b = el('button', { className: 'ha-mais', innerHTML: CADEADO }, t('Ainda há mais para descobrir aqui')); b.onclick = () => perguntarNivel(); return b; };
const nomeEra = (e) => (eraVisivel(e) ? e.name : t('Era lacrada'));
const titulo = (d) => (visivel(d) ? d.title : t('Lacrado'));
const barras = (n) => `<svg class="barras" viewBox="0 6.8 24 6.4" aria-hidden="true">${NIVEIS.map((_, i) => `<path class="${i <= n ? 'cheia' : ''}" d="M${i * 6 + 3} 7.2L${i * 6 + 5.8} 10L${i * 6 + 3} 12.8L${i * 6 + .2} 10Z"/>`).join('')}</svg>`; // nível de spoiler: quatro losangos em fila, acesos em laranja até o nível
const separar = (t) => { const m = t.match(/^\{(\d)\}/); return m ? [+m[1], t.slice(3)] : [0, t]; };
function tarja(n, aoAbrir) {
  const b = nomear(el('button', { className: 'tarja' }), el('span', { textContent: t('Lacrado. Nível: {0}. Toque para ler.', NIVEIS[n][0]) }));
  b.onclick = () => confirmarLacre(n, () => destrancar(b, () => { if (b.isConnected) aoAbrir(); }));
  return b;
}
function destrancar(onde, depois) { // o cadeado abre e só então o texto aparece. Teclado e movimento reduzido: na hora
  const haste = onde.querySelector('.cadeado path');
  if (!haste || teclado() || calmo.matches) return depois();
  if (haste.getAnimations().length) return; // segundo toque enquanto abre
  haste.style.transformOrigin = '12px 8px';
  haste.animate([{ transform: 'none' }, { transform: 'rotate(28deg)' }], { duration: 160, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'forwards' });
  setTimeout(depois, 180);
}
function surgir(no) { // a tarja sai da esquerda para a direita e o foco segue para o texto
  no.tabIndex = -1; no.style.outline = 'none'; no.focus({ preventScroll: true });
  if (teclado()) return;
  no.animate(calmo.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 280, easing: 'cubic-bezier(.77, 0, .175, 1)' });
}
function nivelPadrao() { if (estado.nivel == null) { estado.nivel = 0; salvar(); pintar(); } } // fechou sem escolher: o mais seguro
function fecharNivel() { $('#nivel').close(); nivelPadrao(); } // não espera o evento close, que pode demorar
function usarNivel(i) {
  const antes = estado.nivel == null ? null : docs.filter(visivel); // na primeira escolha tudo é novo: não há o que destacar
  if (i !== estado.nivel) dispersar();
  estado.nivel = i; salvar(); $('#nivel').close(); pintar(); rota();
  if (antes) anunciarNovos(docs.filter((d) => visivel(d) && !antes.includes(d)));
}
let novosAte = 0;
function anunciarNovos(novos) { // subiu o nível: as estrelas que entraram acendem em sequência e o mapa diz quantas são
  clearTimeout(novosAte); docs.forEach((d) => botoes[d.id].classList.remove('nova')); $('#novos').classList.remove('aberto');
  if (!novos.length || vista !== 'ceu' || aberto || $('#app').hidden) return;
  estado.era = eras.length; salvar(); atualizar(); verTudo(); // a linha do tempo podia estar escondendo alguma
  novos.forEach((d, i) => { botoes[d.id].style.setProperty('--vez', 120 + i * Math.min(50, 600 / novos.length) + 'ms'); botoes[d.id].classList.add('nova'); });
  $('#novos').textContent = t(novos.length === 1 ? '{0} novo artigo no céu' : '{0} novos artigos no céu', novos.length);
  $('#novos').classList.add('aberto');
  novosAte = setTimeout(() => { $('#novos').classList.remove('aberto'); novos.forEach((d) => botoes[d.id].classList.remove('nova')); }, 4500);
}
function passoNivel(confirma) { // a mesma janela troca de passo: não empilha outra por cima
  const de = $('#nivel-escolha'), para = $('#nivel-confirma');
  de.hidden = confirma; para.hidden = !confirma;
  $('#nivel').setAttribute('aria-labelledby', confirma ? 'confirma-titulo' : 'nivel-titulo');
  if ($('#nivel').open && !teclado()) (confirma ? para : de).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' });
}
function confirmarNivel(i) {
  const abre = (lista, um, varios) => { const n = lista.filter((x) => !visivel(x) && x.nivel <= i).length; return n && n + ' ' + t(n === 1 ? um : varios); };
  const partes = [abre(docs, 'artigo', 'artigos'), abre(GUIA, 'ficha', 'fichas')].filter(Boolean);
  $('#confirma-titulo').textContent = t('Mudar para “{0}”?', NIVEIS[i][0]);
  $('#confirma-texto').textContent = t('Isso abre {0} spoilers do que você ainda pode descobrir jogando. Dá para baixar o nível depois, mas não para desler.', partes.length ? t('{0}, com', partes.join(t(' e '))) : '').replace('  ', ' ');
  $('#confirma-sim').textContent = t('Mudar e ver spoilers');
  $('#confirma-sim').onclick = () => usarNivel(i);
  $('#confirma-nao').textContent = t('Voltar');
  $('#confirma-nao').onclick = () => { passoNivel(false); $('#niveis').children[i].focus(); };
  passoNivel(true);
  $('#confirma-titulo').focus();
}
function confirmarLacre(n, abrir) { // um trecho só: o nível da pessoa não muda
  $('#confirma-titulo').textContent = t('Abrir este trecho?');
  $('#confirma-texto').textContent = t('Ele é para quem está em “{0}” e pode estragar uma descoberta. Só este trecho abre. O seu nível continua o mesmo.', NIVEIS[n][0]);
  $('#confirma-sim').textContent = t('Abrir e ver spoiler');
  $('#confirma-sim').onclick = () => { fecharNivel(); abrir(); };
  $('#confirma-nao').textContent = t('Deixar lacrado');
  $('#confirma-nao').onclick = fecharNivel;
  passoNivel(true); $('#nivel').showModal(); $('#confirma-titulo').focus();
}
function perguntarNivel() { if (!$('#nivel').open) { passoNivel(false); $('#nivel').showModal(); } }

// ---------- Céu ----------
// Posições de 0 a 1. "chegou" é espalhado; "aconteceu" tem uma coluna por era (linha, no celular).
const ESPALHADO = [[.12, .13], [.62, .1], [.37, .16], [.87, .14], [.24, .33], [.76, .35], [.5, .31], [.1, .52], [.64, .54], [.37, .5], [.89, .56], [.5, .72], [.23, .69], [.77, .74], [.1, .86], [.38, .88], [.62, .88], [.91, .35], [.5, .52]];
const poeira = Array.from({ length: 400 }, () => [Math.random(), Math.random(), Math.random() ** 4 * 1.8 + .7, Math.random() * 6.3]); // sorteada uma vez só
const alvo = {}, atual = {}, botoes = {};
const ceu = $('#ceu'), fundo = $('#fundo');
let L = 0, A = 0, foco = null; // foco: estrela sob o mouse ou o teclado, ou a do artigo aberto
let sobre = null, aberto = null, grifo = null; // grifo: artigos da ficha aberta ou escolhida em "Ver no céu"

// ---------- Câmera: z é o zoom, x e y deslocam o mapa em pixels ----------
const ZMAX = 8, PERTO = 1.9; // a partir de PERTO, cada estrela mostra a frase do artigo
const cam = { x: 0, y: 0, z: 1 }, destino = { x: 0, y: 0, z: 1 };
let vx = 0, vy = 0; // inércia do arrasto
const cru = { x: 0, y: 0 }; // onde o dedo pediu, antes da resistência da borda
const telaX = (p) => p[0] * L * cam.z + cam.x, telaY = (p) => p[1] * A * cam.z + cam.y;
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
let alto = 1; // altura do conteúdo, em telas: passa de 1 só no celular baixo, onde o mapa rola
let gaveta = 0; // largura do mapa coberta pelo artigo: deixa puxar o mapa esse tanto a mais
function faixa(z, eixo) { const tam = eixo === 'x' ? L : A, folga = Math.min(z - 1, 1) * .35; return [tam - tam * z * (eixo === 'x' ? 1 : alto) - tam * folga - (eixo === 'x' ? gaveta : 0), tam * folga]; }
function limitar(c) {
  c.z = entre(c.z, 1, ZMAX);
  c.x = entre(c.x, ...faixa(c.z, 'x')); c.y = entre(c.y, ...faixa(c.z, 'y'));
}
// Passou da borda? Quanto mais puxa, menos anda. pegar() desfaz a conta, para o mapa não saltar ao ser tocado.
const ceder = (d, tam) => (1 - 1 / (d * .55 / tam + 1)) * tam;
const desceder = (d, tam) => (1 / (1 - Math.min(d / tam, .9)) - 1) * tam / .55;
function borda(v, eixo, conta) { const tam = eixo === 'x' ? L : A, [a, b] = faixa(cam.z, eixo); return v < a ? a - conta(a - v, tam) : v > b ? b + conta(v - b, tam) : v; }
const fora = (v, eixo) => { const [a, b] = faixa(destino.z, eixo); return v < a || v > b; };
function pegar() { cru.x = borda(cam.x, 'x', desceder); cru.y = borda(cam.y, 'y', desceder); }
function aproximar(fator, px = (L - gaveta) / 2, py = A / 2, direto = false) { // mantém parado o ponto (px, py)
  const z = entre(destino.z * fator, 1, ZMAX), k = z / destino.z;
  destino.x = px - (px - destino.x) * k; destino.y = py - (py - destino.y) * k; destino.z = z;
  limitar(destino); vx = vy = 0;
  if (direto) Object.assign(cam, destino);
}
function verTudo() { Object.assign(destino, { x: 0, y: 0, z: 1 }); vx = vy = 0; }
function irAte(id, direto = true) {
  if (!L || reuniao) return;
  destino.x = (L - gaveta) / 2 - alvo[id][0] * L * destino.z; destino.y = A / 2 - alvo[id][1] * A * destino.z;
  limitar(destino); vx = vy = 0;
  if (direto) Object.assign(cam, destino); // teclado: sem animação
}
// aria-disabled em vez de disabled: o botão apaga, mas o teclado não perde o lugar
function desativar(id, sim) { if ($(id).getAttribute('aria-disabled') !== String(sim)) $(id).setAttribute('aria-disabled', sim); }
function moverCamera(ms) {
  if (Math.abs(vx) + Math.abs(vy) > .02 && !dedos.size) {
    destino.x += vx * ms; destino.y += vy * ms;
    vx *= Math.exp(-ms / (fora(destino.x, 'x') ? 45 : 260)); vy *= Math.exp(-ms / (fora(destino.y, 'y') ? 45 : 260));
    cam.x = destino.x; cam.y = destino.y;
  } else if (!dedos.size) { vx = vy = 0; limitar(destino); } // volta sozinho para dentro da borda
  const v = calmo.matches ? 1 : 1 - Math.exp(-ms / 90);
  for (const k in cam) cam[k] += (destino[k] - cam[k]) * v;
  ceu.classList.toggle('perto', cam.z >= (ceu.classList.contains('perto') ? PERTO - .2 : PERTO)); // a folga evita piscar no limite
  desativar('#zoom-menos', destino.z <= 1.001); desativar('#zoom-tudo', destino.z <= 1.001 && destino.y > -1);
  desativar('#zoom-mais', destino.z >= ZMAX - .001);
}

// Celular: cada linha ocupa o que os nomes dela pedem, e a sobra vira respiro igual entre todas.
function distribuir(linhas) {
  const base = (id) => { const s = botoes[id].children[1]; return (s.offsetHeight ? s.offsetTop + s.offsetHeight : 38) - 22; }; // do centro da forma ao fim do nome
  const fundos = linhas.map((l) => Math.max(...l.map(base))), n = linhas.length, ultima = linhas.at(-1) || [];
  const reserva = docs.some((d) => !visivel(d)) ? 108 : L < 360 || ultima.some((id) => alvo[id][0] > .5) ? 62 : 38; // aviso ou botões do canto
  const pedido = 22 + fundos.reduce((a, b) => a + b, 0) + (n - 1) * 12, folga = Math.max(5, (A - reserva - pedido) / (n - .5));
  let y = 22 + folga / 2;
  linhas.forEach((l, i) => { for (const id of l) alvo[id][1] = y / A; y += fundos[i] + 12 + folga; });
  alto = Math.max(1, (pedido + folga * (n - .5) + reserva) / A);
}
function calcularAlvos() {
  const estreito = L < 700, ve = docs.filter(visivel), total = mapa.length, fileiras = [];
  alto = 1;
  for (const d of docs) alvo[d.id] = [.5, .5]; // o que está escondido espera no centro
  porDescoberta.filter(visivel).forEach((d, i) => {
    alvo[d.id] = estreito ? [i % 2 ? .75 : .25, 0] : ESPALHADO[i % ESPALHADO.length];
    if (estreito && estado.ordem !== 'aconteceu') (fileiras[i >> 1] ||= []).push(d.id);
  });
  if (estado.ordem === 'aconteceu') {
    let linha = 0; // no celular, cada linha leva até dois artigos da mesma era
    mapa.forEach((e, i) => {
      const grupo = ve.filter((d) => d.era === e.n), n = grupo.length, cheio = n > 3;
      grupo.forEach((d, j) => {
        const lado = n > 1 ? (j + .5) / n : (i % 2 ? .7 : .3);
        const par = j === n - 1 && n % 2 ? (i % 2 ? .7 : .3) : j % 2 ? .75 : .25;
        alvo[d.id] = estreito
          ? [par, 0]
          : [(i + .5) / total, i === total - 1 ? .1 + lado * .56 : cheio ? .08 + lado * .84 : .14 + lado * .68 + (i % 2 ? .07 : 0)];
        if (estreito) (fileiras[linha + (j >> 1)] ||= []).push(d.id);
      });
      linha += Math.ceil(n / 2);
    });
  }
  if (estreito && A) distribuir(fileiras);
  ordenarEstrelas();
}
// Quem navega pelo leitor de tela ou pelo Tab segue a ordem que se vê: a da descoberta, ou era por era, de cima para baixo
function ordenarEstrelas() {
  const passo = (d) => mapa.findIndex((e) => e.n === d.era), y = (d) => alvo[d.id][1], x = (d) => alvo[d.id][0];
  const lista = estado.ordem === 'chegou' ? [...porDescoberta] : [...docs].sort((a, b) => passo(a) - passo(b) || y(a) - y(b) || x(a) - x(b));
  const quero = lista.map((d) => botoes[d.id]), caixa = $('#estrelas');
  if (quero.every((b, i) => caixa.children[i] === b)) return;
  const ativo = document.activeElement; // mover um elemento tira o foco dele: devolve
  caixa.append(...quero, ...[...caixa.children].filter((b) => !quero.includes(b)));
  if (ativo !== document.activeElement && caixa.contains(ativo)) ativo.focus({ preventScroll: true });
}
function medir() {
  const l = ceu.clientWidth, a = ceu.clientHeight;
  if (!l || (l === L && a === A)) return;
  L = l; A = a; medirDeNovo = true;
  const r = Math.min(devicePixelRatio || 1, 2);
  fundo.width = L * r; fundo.height = A * r;
  fundo.getContext('2d').setTransform(r, 0, 0, r, 0, 0);
  calcularAlvos();
  gaveta = aoLado() ? $('#artigo').offsetWidth : 0;
  limitar(destino); Object.assign(cam, destino);
  if (gaveta && aberto) irAte(aberto);
}
// As linhas param em volta dos textos e das formas. Cada linha de texto vira uma caixa, medida a partir do centro da estrela.
const caixas = {}, peso = {}; // peso: 1 abre o vão inteiro; perto de 0, a linha passa (estrela apagada)
let medirDeNovo = true, frase = 0; // frase: o vão da frase aparece junto com ela, no zoom
function medirTextos() {
  medirDeNovo = false;
  const faixa = document.createRange();
  for (const id in botoes) {
    const b = botoes[id], o = b.getBoundingClientRect(), cx = o.left + o.width / 2, cy = o.top + 22;
    caixas[id] = [1, 2].map((k) => { faixa.selectNodeContents(b.children[k]); return [...faixa.getClientRects()].filter((r) => r.width > 1).map((r) => [r.left - cx, r.top - cy, r.width, r.height]); });
  }
}
function abrirVaos(c, passou) {
  const v = calmo.matches ? 1 : 1 - Math.exp(-passou / 60);
  rotulo += ((ceu.classList.contains('juntos') ? 0 : 1) - rotulo) * v;
  frase += (ceu.classList.contains('perto') - frase) * v;
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
  for (const id in botoes) {
    if (botoes[id].hidden) continue;
    const k = botoes[id].classList, quer = k.contains('futura') ? 0 : k.contains('longe') ? .4 : 1, x = telaX(atual[id]), y = telaY(atual[id]);
    peso[id] = (peso[id] ?? quer) + (quer - (peso[id] ?? quer)) * v;
    if (peso[id] < .02 || x < -120 || x > L + 120 || y < -160 || y > A + 40) continue;
    c.globalAlpha = peso[id]; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill();
    caixas[id].forEach((linhas, i) => { for (const [a, b, l, h] of linhas) for (const [folga, forca] of [[7, .5], [4, 1]]) { // borda em dois tons, para a linha sumir sem corte seco
      c.globalAlpha = peso[id] * forca * rotulo * (i ? frase : 1);
      c.fillRect(x + a - folga, y + b - folga / 2, l + folga * 2, h + folga);
    } });
  }
  c.globalCompositeOperation = 'source-over';
}
document.fonts?.ready.then(() => { medirDeNovo = true; if (L && !reuniao) calcularAlvos(); });
document.fonts?.addEventListener?.('loadingdone', () => { medirDeNovo = true; if (L && !reuniao) calcularAlvos(); });
// Entrada: a câmera mergulha no centro do sinal, os anéis passam por você e o mapa aparece no fundo.
const MERGULHO = 950; // só aqui passa de 300ms: acontece uma vez por visita e não trava o toque
let mergulho = 0; // quando começou; 0 = parado
const passo = (de, ate) => entre((performance.now() - mergulho - de) / (ate - de), 0, 1);
const suave = (u) => u * u * (3 - 2 * u);
function mergulhar() {
  mergulho = performance.now(); verTudo();
  $('#abertura').classList.add('saindo'); $('#abertura').inert = true;
  setTimeout(() => { if (!$('#app').hidden && estado.nivel == null) perguntarNivel(); }, MERGULHO - 150);
  setTimeout(emergir, MERGULHO + 60); // garante o fim mesmo se a aba estiver escondida
}
function emergir() {
  if (!mergulho) return;
  mergulho = 0;
  $('#abertura').classList.remove('saindo'); $('#abertura').inert = false;
  $('#abertura').hidden = !$('#app').hidden;
}
function chegar() { // o mapa vem do fundo; se a pessoa mexer nele, a câmera normal assume
  if (dedos.size || destino.z !== 1 || destino.x || destino.y) return false;
  const z = .45 + .55 * (1 - (1 - passo(250, MERGULHO)) ** 3);
  Object.assign(cam, { z, x: L / 2 * (1 - z), y: A / 2 * (1 - z) });
  return true;
}
// Reunião: quem lê tudo do próprio nível vê as ligações acenderem e as formas se juntarem em roda. Uma vez por nível; a legenda repete.
const ACENDER = 1500; // as linhas acendem e então as formas se juntam. Fica assim até a pessoa sair
let reuniao = null, rotulo = 1;
const doNivel = () => docs.filter((d) => d.nivel <= nivel()); // lacre aberto à mão não conta: vale o nível escolhido
const leuTudo = () => estado.nivel != null && doNivel().every((d) => lido(d.id));
const falta = () => leuTudo() && nivel() > (estado.reunido ?? -1);
const ordemLinhas = [...rels].sort((a, b) => Math.max(doc(a.a).era, doc(a.b).era) - Math.max(doc(b.a).era, doc(b.b).era));
const travarMapa = (sim) => { $('.regua').inert = $('#controles .ordem').inert = sim; }; // a régua e a ordem são do mapa: voltam junto com ele
function reunir(pronta) { // pronta: já estava aberta antes de recarregar, então não repete a entrada
  const roda = doNivel();
  estado.reunido = Math.max(nivel(), estado.reunido ?? -1); estado.era = eras.length; estado.juntos = true; salvar();
  mostrarLegenda(false); soltarGrifo(); atualizar(); verTudo();
  if (reuniao) return;
  reuniao = { inicio: performance.now() + (pronta === true ? -ACENDER - 3000 : 350), roda: roda.map((d) => d.id), fogo: nivel() >= 2 }; // antes do nível 2 o centro é só o sinal: a fogueira seria spoiler
  for (const d of docs) botoes[d.id].classList.toggle('na-roda', roda.includes(d));
  ceu.classList.add('reuniao'); travarMapa(true);
  $('#reuniao strong').textContent = reuniao.fogo ? t('Todos em volta do fogo.') : t('Você leu tudo até aqui.');
  $('#reuniao span').textContent = [t('O resto espera você jogar.'), t('O resto espera você chegar ao final.'), t('O jogo base está inteiro aqui.'), t('Não sobrou nada lacrado.')][nivel()];
}
function dispersar() {
  if (!reuniao) return;
  reuniao = null;
  estado.juntos = false; salvar();
  ceu.classList.remove('reuniao', 'juntos'); travarMapa(false);
  calcularAlvos();
}
function conduzir(t) { // um passo da reunião por quadro
  const passou = t - reuniao.inicio;
  if (passou < ACENDER) return;
  if (!ceu.classList.contains('juntos')) ceu.classList.add('juntos');
  const raio = Math.min(L, A) * .33, n = reuniao.roda.length;
  reuniao.roda.forEach((id, i) => {
    if (passou < ACENDER + i * 45) return;
    const a = -Math.PI / 2 + i * 2 * Math.PI / n + (calmo.matches ? 0 : (passou - ACENDER) / 60000);
    alvo[id] = [.5 + Math.cos(a) * raio / L, .45 + Math.sin(a) * raio / A];
  });
}
function centro(c, t) { // o que está no meio da roda
  const passou = t - reuniao.inicio - ACENDER - 500;
  if (passou < 0) return;
  const u = calmo.matches ? 1 : 1 - (1 - Math.min(1, passou / 700)) ** 3, some = 1, tempo = calmo.matches ? 0 : t;
  c.save(); c.translate(L / 2, A * .45); c.lineJoin = 'miter'; c.setLineDash([]);
  if (!calmo.matches) for (const atraso of [0, .5]) { // ondas de luz
    const v = (tempo / 3600 + atraso) % 1;
    c.globalAlpha = some * u * .5 * Math.sin(v * Math.PI); c.strokeStyle = tinta.laranja; c.lineWidth = 1.5 * tinta.fino;
    c.beginPath(); c.arc(0, 0, 20 + v * Math.min(L, A) * .26, 0, 7); c.stroke();
  }
  c.globalAlpha = some * u; c.scale(.6 + .4 * u, .6 + .4 * u);
  if (reuniao.fogo) {
    const chama = (l, a, f) => { // losango torto: a ponta balança
      const p = Math.sin(tempo / 190 + f) * 3 + Math.sin(tempo / 83 + f) * 1.5;
      c.beginPath(); c.moveTo(p, -a - Math.sin(tempo / 130 + f) * 3); c.lineTo(l, -a * .3); c.lineTo(l * .5, 8); c.lineTo(-l * .5, 8); c.lineTo(-l, -a * .22); c.closePath();
    };
    c.fillStyle = tinta.laranja; chama(15, 36, 0); c.fill();
    c.fillStyle = tinta.branco; chama(6, 14, 2); c.fill();
    c.strokeStyle = tinta.preto; c.lineWidth = 2 * tinta.fino; c.beginPath(); c.moveTo(-20, 18); c.lineTo(20, 8); c.moveTo(-20, 8); c.lineTo(20, 18); c.stroke();
  } else { c.fillStyle = tinta.laranja; c.beginPath(); c.arc(0, 0, 7, 0, 7); c.fill(); }
  c.restore();
}
$('#sair').onclick = dispersar;
addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && vista === 'ceu' && !document.querySelector('dialog[open]')) dispersar(); }, true);
let antes = 0, abertoEm = 0;
function quadro(t) {
  requestAnimationFrame(quadro);
  const passou = t - antes;
  antes = t;
  if (!$('#abertura').hidden) { emissor(t); if (!mergulho) return; }
  if (!L || ceu.hidden || ($('#artigo').matches(':modal') && t - abertoEm > 600)) return; // coberto pelo artigo, o mapa descansa
  if (medirDeNovo) medirTextos();
  if (!mergulho || !chegar()) moverCamera(Math.min(passou, 60));
  if (reuniao) conduzir(performance.now());
  else if (!mergulho && !aberto && !dedos.size && !$('#nivel').open && (falta() || (estado.juntos && leuTudo()))) reunir(estado.juntos);
  const c = fundo.getContext('2d');
  c.clearRect(0, 0, L, A);
  for (const id in botoes) {
    const p = atual[id] ||= [...ESPALHADO[(doc(id).found - 1) % ESPALHADO.length]], a = alvo[id], v = calmo.matches ? 1 : 1 - Math.exp(-passou / 220);
    p[0] += (a[0] - p[0]) * v; p[1] += (a[1] - p[1]) * v;
    botoes[id].style.transform = `translate(${telaX(p)}px, ${telaY(p)}px)`;
  }
  for (const r of rels) {
    const a = doc(r.a), b = doc(r.b);
    if (!visivel(a) || !visivel(b) || a.era > estado.era || b.era > estado.era) continue;
    const p = atual[a.id], q = atual[b.id];
    const x1 = telaX(p), y1 = telaY(p), x2 = telaX(q), y2 = telaY(q), d = Math.hypot(x2 - x1, y2 - y1) || 1, k = Math.min(19 / d, .5);
    const base = visivel(a) && visivel(b) ? .85 : .3, algum = foco || grifo, aceso = foco ? foco === a.id || foco === b.id : !!grifo && grifo.has(a.id) && grifo.has(b.id), ritmo = 1 - Math.exp(-passou / 45); // acompanha os 150ms dos textos
    if (!reuniao || r.forca == null) r.forca = (r.forca ?? base) + ((!algum ? base : aceso ? 1 : .1) - (r.forca ?? base)) * ritmo;
    r.traco = (r.traco ?? 1.6) + ((aceso ? 2.6 : 1.6) - (r.traco ?? 1.6)) * ritmo;
    if (reuniao) { // acende na ordem das eras; na roda, as ligações viram um desenho de fundo
      const dentro = a.nivel <= nivel() && b.nivel <= nivel(), ja = performance.now() - reuniao.inicio, vez = ordemLinhas.indexOf(r) / rels.length * (ACENDER - 300);
      r.forca += ((!dentro ? 0 : ja > ACENDER ? .4 : ja > vez ? 1 : .1) - r.forca) * ritmo * .6;
      if (dentro && ja > vez && ja < ACENDER) r.traco += (2.6 - r.traco) * ritmo;
    }
    c.globalAlpha = r.forca; c.lineWidth = r.traco * tinta.fino;
    c.strokeStyle = tinta[TIPOS[r.type].cor]; c.setLineDash(TIPOS[r.type].traco);
    c.beginPath(); c.moveTo(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); c.lineTo(x2 - (x2 - x1) * k, y2 - (y2 - y1) * k); c.stroke();
  }
  c.setLineDash([]);
  abrirVaos(c, Math.min(passou, 60));
  if (reuniao) centro(c, performance.now());
  c.globalCompositeOperation = 'destination-over'; // o fundo entra por baixo, sem ser apagado pelos vãos
  c.strokeStyle = tinta.preto; c.lineWidth = 1; c.setLineDash([]);
  if (estado.ordem === 'aconteceu' && L >= 700 && !ceu.classList.contains('juntos')) {
    c.globalAlpha = .16; c.setLineDash([1, 6]);
    mapa.forEach((e, i) => { const x = telaX([(i + .5) / mapa.length, 0]); $('#eras').children[i].style.left = x + 'px'; c.beginPath(); c.moveTo(x, 40); c.lineTo(x, A); c.stroke(); });
    c.setLineDash([]);
  }
  for (const [x0, y0, r, f] of poeira.slice(0, L * A / 9000)) { // o fundo anda mais devagar e dá a volta
    const x = (((x0 * L + cam.x * .3) % L) + L) % L, y = (((y0 * A + cam.y * .3) % A) + A) % A;
    c.globalAlpha = .25 + (calmo.matches ? 0 : .14 * Math.sin(t / 1400 + f));
    c.beginPath(); c.moveTo(x - r * 2, y); c.lineTo(x + r * 2, y); c.moveTo(x, y - r * 2); c.lineTo(x, y + r * 2); c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.setLineDash([]);
  c.globalAlpha = 1;
}

// ---------- Gestos: arrastar, pinçar, toque duplo, roda do mouse e teclado ----------
const dedos = new Map();
let andou = 0, ultimoToque = null, ultimoMov = 0;
const local = (ev) => { const r = ceu.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
ceu.addEventListener('pointerdown', (ev) => {
  if (reuniao || ev.target.closest('#zoom, #legenda-mapa, #mapa-mais')) return;
  mostrarLegenda(false);
  if (ev.button || dedos.size > 1) return; // só os dois primeiros dedos contam
  if (!dedos.size) andou = 0;
  dedos.set(ev.pointerId, local(ev));
  vx = vy = 0; Object.assign(destino, cam); pegar();
});
addEventListener('pointermove', (ev) => {
  const antigo = dedos.get(ev.pointerId);
  if (!antigo) return;
  const novo = local(ev), outro = [...dedos].find(([id]) => id !== ev.pointerId)?.[1];
  const dx = novo[0] - antigo[0], dy = novo[1] - antigo[1];
  andou += Math.hypot(dx, dy);
  dedos.set(ev.pointerId, novo);
  if (outro) { // pinça: o zoom acompanha a distância e o mapa acompanha o meio dos dedos
    destino.x += dx / 2; destino.y += dy / 2;
    const d = (p) => Math.max(20, Math.hypot(p[0] - outro[0], p[1] - outro[1]));
    aproximar(d(novo) / d(antigo), (novo[0] + outro[0]) / 2, (novo[1] + outro[1]) / 2, true);
    andou += 9; pegar();
  } else if (andou > 8) {
    cru.x += dx; cru.y += dy;
    destino.x = borda(cru.x, 'x', ceder); destino.y = borda(cru.y, 'y', ceder);
    const ms = Math.max(8, ev.timeStamp - ultimoMov);
    vx = vx * .6 + dx / ms * .4; vy = vy * .6 + dy / ms * .4;
    Object.assign(cam, destino);
    ceu.classList.add('arrastando');
  }
  ultimoMov = ev.timeStamp;
});
function soltar(ev) {
  if (!dedos.delete(ev.pointerId)) return;
  if (ev.timeStamp - ultimoMov > 80 || calmo.matches || dedos.size) vx = vy = 0;
  if (dedos.size) return pegar();
  ceu.classList.remove('arrastando');
  if (ev.type !== 'pointerup' || andou > 8 || ev.target.closest('.estrela')) { ultimoToque = null; return; }
  if (aoLado()) { location.hash = vista; return; } // toque no vazio fecha o artigo ao lado
  if (!$('#grifo').hidden) return soltarGrifo();
  const p = local(ev);
  if (ultimoToque && ev.timeStamp - ultimoToque.t < 320 && Math.hypot(p[0] - ultimoToque.p[0], p[1] - ultimoToque.p[1]) < 32) {
    destino.z > 4 ? verTudo() : aproximar(2, ...p);
    ultimoToque = null;
  } else ultimoToque = { p, t: ev.timeStamp };
}
addEventListener('pointerup', soltar);
addEventListener('pointercancel', soltar);
ceu.addEventListener('click', (ev) => { if (andou > 8 && ev.detail && ev.target.closest('.estrela')) { ev.preventDefault(); ev.stopPropagation(); } }, true); // arrastar não abre artigo
ceu.addEventListener('dragstart', (ev) => ev.preventDefault());
ceu.addEventListener('gesturestart', (ev) => ev.preventDefault());
ceu.addEventListener('wheel', (ev) => { ev.preventDefault(); if (!reuniao) aproximar(Math.exp(-ev.deltaY * (ev.deltaMode ? .05 : ev.ctrlKey ? .01 : .0018)), ...local(ev)); }, { passive: false });
ceu.addEventListener('scroll', () => { ceu.scrollTop = ceu.scrollLeft = 0; }); // o foco do teclado não pode rolar o mapa
$('#zoom-mais').onclick = () => aproximar(1.8);
$('#zoom-menos').onclick = () => aproximar(1 / 1.8);
$('#zoom-tudo').onclick = verTudo;
function mostrarLegenda(sim) { $('#legenda-mapa').classList.toggle('aberta', sim); $('#ver-legenda').setAttribute('aria-expanded', sim); }
$('#rever').onclick = reunir;
$('#ver-legenda').onclick = () => mostrarLegenda(!$('#legenda-mapa').classList.contains('aberta'));
addEventListener('keydown', (ev) => { document.documentElement.classList.add('teclado'); if (ev.key === 'Escape' && !document.querySelector('dialog:modal')) {
  if ($('#legenda-mapa').classList.contains('aberta')) mostrarLegenda(false);
  else if ($('#artigo').open) location.hash = vista;
  else if (grifo) soltarGrifo();
} }, true);
addEventListener('pointerdown', () => document.documentElement.classList.remove('teclado'), true);

// ---------- Abertura: polígonos encaixados em círculos e o pulso do sinal ----------
function emissor(t) {
  const cv = $('#emissor'), w = cv.clientWidth, h = cv.clientHeight, r = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d');
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const celular = w < 761, estreito = w < 1180, tempo = calmo.matches ? 2600 : t;
  const fundoDo = mergulho ? suave(passo(0, MERGULHO)) : 0, rumo = mergulho ? suave(passo(0, MERGULHO * .6)) : 0; // quanto já desceu e quanto já centralizou
  const R = (celular ? Math.min(w * .34, h * .2) : estreito ? Math.min(w * .27, 300) : Math.min(w * .2, h * .4)) * 30 ** fundoDo;
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  const x0 = celular ? w / 2 : estreito ? w : w * .76, y0 = celular ? h - R * 1.3 - 24 : estreito ? h : h / 2, // no celular: inteiro, centralizado embaixo do texto
    m = mergulho ? ceu.getBoundingClientRect() : null;
  c.translate(m ? x0 + (m.left + m.width / 2 - x0) * rumo : x0, m ? y0 + (m.top + m.height / 2 - y0) * rumo : y0);
  const some = mergulho ? 1 - passo(MERGULHO * .75, MERGULHO) : 1, forca = (celular ? .7 + .3 * rumo : estreito ? .35 + .65 * rumo : 1) * some;
  const circulo = (raio) => { c.beginPath(); c.arc(0, 0, raio, 0, 7); c.stroke(); };
  const anelCinza = (raio) => { // tracejado com número inteiro de traços: fecha sem emenda e cresce junto no mergulho
    const volta = 2 * Math.PI * raio, traco = volta / Math.round(volta / 30 ** fundoDo / 10);
    c.setLineDash([traco * .55, traco * .45]); c.strokeStyle = tinta.linha; c.globalAlpha = some; circulo(raio); c.setLineDash([]); c.strokeStyle = tinta.preto; c.globalAlpha = forca; };
  c.strokeStyle = tinta.preto; c.lineWidth = 1;
  poeira.slice(0, 16).forEach(([a, b, r, f]) => { // as mesmas estrelas do Céu; no mergulho, passam por você
    const d = Math.sqrt(b) * R * .92, x = Math.cos(a * 6.283) * d, y = Math.sin(a * 6.283) * d, s = r + 1;
    c.globalAlpha = some * (.32 + .14 * Math.sin(tempo / 1400 + f));
    c.beginPath(); c.moveTo(x - s * 2, y); c.lineTo(x + s * 2, y); c.moveTo(x, y - s * 2); c.lineTo(x, y + s * 2); c.stroke();
  });
  c.strokeStyle = tinta.preto; c.lineWidth = 1.25 * tinta.fino; c.globalAlpha = forca;
  for (let i = 0, raio = R; i < 6; i++) { // de fora para dentro: 8, 7, 6, 5, 4 e 3 lados
    const n = 8 - i, p = pontos(n, raio, tempo / 26000 * (i % 2 ? -1 : 1) * (1 + i * .35));
    anelCinza(raio);
    c.beginPath(); p.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
    raio *= Math.cos(Math.PI / n); // o próximo círculo cabe exato dentro do polígono
    if (i === 5) anelCinza(raio);
  }
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36, fim = R * (i % 6 ? 1.07 : 1.12);
    c.beginPath(); c.moveTo(Math.cos(a) * R * 1.04, Math.sin(a) * R * 1.04); c.lineTo(Math.cos(a) * fim, Math.sin(a) * fim); c.stroke();
  }
  c.strokeStyle = tinta.laranja; c.lineWidth = 2.5 * tinta.fino;
  for (const atraso of [0, .5]) {
    const u = (tempo / 5200 + atraso) % 1;
    c.globalAlpha = forca * Math.sin(u * Math.PI); circulo(R * 1.12 * u);
  }
  c.globalAlpha = forca * (1 - rumo); c.fillStyle = tinta.laranja;
  c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill();
}

// ---------- Interface ----------
let vista = 'ceu';
const ligados = (id) => rels.filter((r) => r.a === id || r.b === id);
const ico = (t) => `<svg width="30" height="4" aria-hidden="true"><path d="M0 2H30" style="stroke: var(--${t.cor}); stroke-width: calc(2.5px * var(--fino))" stroke-dasharray="${t.traco}"/></svg>`;

function destacar(id) {
  medirDeNovo = true; // o nome do artigo aberto fica em negrito e muda de largura
  sobre = id; foco = sobre || aberto;
  const perto = foco ? new Set([foco, ...ligados(foco).flatMap((r) => [r.a, r.b])]) : grifo;
  for (const k in botoes) { botoes[k].classList.toggle('longe', !!perto && !perto.has(k)); botoes[k].classList.toggle('aberta', k === aberto); }
}
function criar() {
  for (const d of docs) {
    const b = el('a', { className: 'estrela', href: '#' + d.id }, el('i', { innerHTML: forma(d.era) }), el('span'), el('small'));
    b.onmouseenter = () => destacar(d.id);
    b.onfocus = () => { destacar(d.id); if (b.matches(':focus-visible') && (destino.z > 1 || alto > 1)) irAte(d.id); };
    b.onmouseleave = b.onblur = () => destacar(null);
    botoes[d.id] = b;
    $('#estrelas').append(b);
  }
  NIVEIS.forEach(([nome, texto], i) => {
    const b = el('button', { innerHTML: barras(i) }, el('strong', { textContent: nome }), el('small', { textContent: texto }));
    b.onclick = () => (estado.nivel != null && i > estado.nivel ? confirmarNivel(i) : usarNivel(i)); // só pergunta quando vai abrir mais spoiler
    $('#niveis').append(b);
  });
  for (const t of Object.values(TIPOS)) {
    const li = el('li', { innerHTML: ico(t) });
    li.append(t.nome);
    $('#legenda-linhas').append(li);
  }
  for (const [classe, nome] of [['', t('Não lido')], ['lida', t('Lido')]]) $('#legenda-estados').append(el('li', {}, el('i', { className: classe, innerHTML: forma(1) }), nomear(el('span'), nome, classe !== 'lacrada')));
}
const abertas = new Set(); // eras com o passo a passo aberto
function pintar() { // tudo o que depende do nível de spoiler
  medirDeNovo = true;
  for (const d of docs) {
    const b = botoes[d.id], ve = visivel(d);
    b.classList.toggle('lacrada', !ve); b.hidden = !ve;
    nomear(b.children[1], titulo(d), ve);
    b.children[2].textContent = ve ? ARTIGOS[d.id]?.frase || d.summary : t('Nível: {0}', NIVEIS[d.nivel][0]);
  }
  mapa = eras.filter((e) => eraVisivel(e) && docs.some((d) => d.era === e.n && visivel(d)));
  $('#eras').replaceChildren(...mapa.map((e) => el('span', { textContent: e.name })));
  montarRegua();
  const tudo = docs.every(visivel);
  $('#mapa-mais').replaceChildren(...(tudo ? [] : [haMais()]));
  $('#capitulos').replaceChildren(...eras.filter(eraVisivel).map((e) => {
    const abertos = docs.filter((d) => d.era === e.n && visivel(d));
    const li = el('li', {}, el('i', { innerHTML: forma(e.n) }), el('h3', { textContent: e.name }), el('small', { textContent: e.when }), paragrafo(ERAS_TEXTO[e.n] || ''));
    if (ERAS_EXTRA[e.n]?.[0] <= nivel()) li.append(Object.assign(paragrafo(ERAS_EXTRA[e.n][1]), { className: 'extra' }));
    const passos = (ERAS_PASSOS[e.n] || []).filter(([n]) => n <= Math.max(nivel(), e.nivel));
    const mais = el('details', { className: 'mais', open: abertas.has(e.n) }, el('summary', { textContent: t('Passo a passo') }), el('div', { className: 'passos' }, ...passos.map(([, t]) => paragrafo(t))));
    mais.ontoggle = () => abertas[mais.open ? 'add' : 'delete'](e.n);
    li.append(mais, el('ul', {}, ...abertos.map((d) => el('li', {}, el('a', { href: '#' + d.id, textContent: d.title })))));
    return li;
  }));
  $('#resumo-mais').replaceChildren(...(tudo ? [] : [haMais()]));
  $('#legenda-eras').replaceChildren(...mapa.map((e) => el('li', {}, el('i', { innerHTML: forma(e.n) }), e.name)));
  $('#ver-nivel i').innerHTML = barras(nivel());
  $('#ver-nivel span').replaceChildren(...NIVEIS.map(([n], i) => el('span', { textContent: n, className: i === nivel() ? 'atual' : '' }))); // os quatro nomes ocupam o mesmo lugar: a largura é a do maior
  $('#ver-nivel').setAttribute('aria-label', t('Nível de spoiler: ') + NIVEIS[nivel()][0]);
  pintarGuia();
  [...$('#niveis').children].forEach((b, i) => b.setAttribute('aria-pressed', i === estado.nivel));
}
function emoldurar(grupo, desliza) {
  const ativa = grupo.querySelector('[aria-pressed="true"], [aria-current]'), m = grupo.querySelector('.moldura');
  if (!ativa?.offsetWidth) return;
  m.classList.toggle('desliza', desliza && !!m.style.width);
  m.style.width = ativa.offsetWidth + 'px'; m.style.transform = `translateX(${ativa.offsetLeft}px)`;
}
pintarRoda();
// Roda completa: cada lugar pinga na sua vez e o fogo aviva no fim. Acontece uma vez, quando o logo está à vista; depois, só ao passar o mouse
const rodaCheia = () => RODA.every((id) => estado.visitas.includes(id));
let pingando = 0;
function pingar() {
  if (performance.now() < pingando) return;
  const VEZ = 90, pares = [...document.querySelectorAll('#lugares .aceso')], fim = pares.length * VEZ, sai = 'cubic-bezier(.23, 1, .32, 1)';
  pingando = performance.now() + fim + 700;
  pares.forEach((c, i) => {
    if (calmo.matches) return c.animate([{ opacity: 1 }, { opacity: .3 }, { opacity: 1 }], { duration: 300, delay: i * VEZ, easing: 'ease' });
    c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)', offset: .35 }, { transform: 'scale(1)' }], { duration: 320, delay: i * VEZ, easing: 'ease-in-out' });
    c.previousElementSibling.animate([{ stroke: tinta.laranja, opacity: .9, transform: 'scale(1)' }, { stroke: tinta.laranja, opacity: 0, transform: 'scale(2.8)' }], { duration: 600, delay: i * VEZ, easing: sai }); // o contorno vira a onda
  });
  if (!calmo.matches) $('.logo-lugares .chama').animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: .35 }, { transform: 'none' }], { duration: 420, delay: fim, easing: 'ease-in-out' });
}
function festejar() {
  if (estado.completou || !rodaCheia() || $('#app').hidden || $('#artigo').matches(':modal')) return; // no celular a ficha cobre o topo: espera fechar
  estado.completou = true; salvar();
  pingar(); dispatchEvent(new Event('roda-completa'));
}
$('#artigo').addEventListener('close', () => setTimeout(festejar, 350));
$('header .marca').addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse' && rodaCheia()) pingar(); });
const grupos = document.querySelectorAll('nav, .ordem');
let vistaAntes = null;
// Troca de aba: os blocos entram em sequência, de cima para baixo. Só os que estão na tela, e a fila toda começa em até 200ms, seja qual for o tamanho.
let entrando = [];
function entrarVista() {
  entrando.forEach((a) => a.cancel()); entrando = []; // trocou de novo no meio: nada fica pendurado
  const anima = (e, quadro, duration, delay = 0) => entrando.push(e.animate([quadro, {}], { duration, delay, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' }));
  const caixa = $('#' + vista);
  if (calmo.matches) return anima(caixa, { opacity: 0 }, 150);
  const r = caixa.getBoundingClientRect(), naTela = (e) => { const q = e.getBoundingClientRect(); return q.height && q.bottom > r.top && q.top < r.bottom; };
  if (vista === 'ceu') { // quem move as estrelas é a câmera: aqui elas só acendem, da esquerda para a direita
    const x = (d) => alvo[d.id]?.[0] ?? 0, lista = docs.filter((d) => visivel(d)).sort((a, b) => x(a) - x(b));
    anima(fundo, { opacity: 0 }, 260); anima($('#eras'), { opacity: 0 }, 200);
    return lista.forEach((d, i) => anima(botoes[d.id], { opacity: 0 }, 200, i * Math.min(30, 200 / lista.length)));
  }
  const blocos = [...caixa.querySelectorAll(vista === 'guia' ? '.guia-topo, #grupos h3, #grupos li' : '#resumo > h2, #capitulos > li')].filter(naTela);
  blocos.forEach((e, i) => anima(e, { opacity: 0, transform: 'translateY(8px)' }, 240, i * Math.min(40, 200 / blocos.length)));
}
function atualizar() {
  $('#progresso').textContent = t('{0} de {1} lidos', docs.filter((d) => visivel(d) && lido(d.id)).length, docs.filter(visivel).length);
  $('#rever').hidden = !leuTudo();
  for (const d of docs) {
    const futura = d.era > estado.era;
    botoes[d.id].classList.toggle('lida', lido(d.id) && visivel(d));
    botoes[d.id].classList.toggle('futura', futura);
    botoes[d.id].inert = futura;
  }
  document.querySelectorAll('[data-ordem]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ordem === estado.ordem));
  document.querySelectorAll('[data-visao]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.visao === estado.visao));
  $('#grupos').className = estado.visao;
  document.querySelectorAll('[data-vista]').forEach((a) => (a.dataset.vista === vista ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $('#eras').style.opacity = estado.ordem === 'aconteceu' ? 1 : 0;
  const p = passoAtual(), e = mapa[p];
  moverRegua(p);
  $('#era').setAttribute('aria-valuetext', e.name);
  $('#era-nome').textContent = e.name; $('#era-quando').textContent = e.when;
  ceu.hidden = $('#controles').hidden = vista !== 'ceu';
  $('#resumo').hidden = vista !== 'resumo'; $('#guia').hidden = vista !== 'guia';
  calcularAlvos();
  grupos.forEach((x) => emoldurar(x, true));
  if (vistaAntes && vistaAntes !== vista && !teclado()) entrarVista();
  vistaAntes = vista;
}

// ---------- Artigo ----------
let rodada = 0;
function desenharOnda(d) {
  const cv = $('#f-onda'), w = cv.width = cv.clientWidth * 2, h = cv.height = 96, c = cv.getContext('2d');
  let s = d.found * 7919 + 13; // cada artigo tem sempre a mesma forma de onda
  const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const a = 2 + sorte() * 5, b = 9 + sorte() * 14, f = sorte() * 6;
  c.strokeStyle = tinta.preto; c.lineWidth = 2 * tinta.fino; c.lineJoin = 'miter';
  c.beginPath(); c.moveTo(0, h / 2);
  for (let x = 0, lado = 1; x < w; x += 9, lado = -lado) {
    const u = x / w, v = Math.abs(Math.sin(u * a * 3.14 + f) * Math.sin(u * b * 3.14)) * .75 + sorte() * .15, t = Math.max(3, v * h * .85);
    c.lineTo(x, h / 2 + lado * t / 2);
  }
  c.lineTo(w, h / 2); c.stroke();
}
function decodificar(no, texto) { // só título e frase; o texto do artigo já aparece legível
  const minha = rodada, inicio = performance.now(), glifos = '/\\|-=+:.<>';
  const passo = (t) => {
    if (minha !== rodada) return;
    const n = Math.floor(Math.max(0, t - inicio) / 280 * texto.length);
    no.textContent = texto.slice(0, n) + texto.slice(n).replace(/\S/g, () => glifos[Math.floor(Math.random() * glifos.length)]);
    if (n < texto.length) requestAnimationFrame(passo);
  };
  passo(inicio);
}
function comLinks(p, texto) { // [[d3]] ou [[d3|texto]] viram links
  texto.split(/(\[\[.+?\]\])/).forEach((t) => {
    const m = t.match(/^\[\[([\w-]+)(?:\|(.+))?\]\]$/), alvo = m && (doc(m[1]) || ficha(m[1]));
    p.append(alvo ? nomear(el('a', { href: '#' + alvo.id, className: alvo.tipo ? 'para-ficha' : '' }), m[2] || (alvo.tipo ? alvo.nome : titulo(alvo)), visivel(alvo)) : m ? m[2] || m[1] : t);
  });
  return p;
}
function paragrafo(texto) { // ((por quê)) vira um número, que abre a explicação no fim do parágrafo
  const p = el('p');
  texto.split(/(\(\(.+?\)\))/).forEach((x) => {
    if (!x.startsWith('((')) return comLinks(p, x);
    const nota = comLinks(el('span', { className: 'porque', hidden: true }), x.slice(2, -2)), b = el('button', { className: 'chamada', title: t('Por quê?') });
    b.setAttribute('aria-label', t('Por quê?')); b.setAttribute('aria-expanded', false);
    b.onclick = () => {
      const abre = nota.hidden;
      nota.hidden = !abre; b.setAttribute('aria-expanded', abre);
      p.append(nota);
      if (abre && !teclado()) surgir(nota);
    };
    p.append(b);
  });
  return p;
}
const textos = (lista, id, ate) => lista.map((t, i) => {
  const [n, limpo] = separar(t), chave = id + ':' + i;
  if (n <= ate || rompidos.has(chave)) return paragrafo(limpo);
  const b = tarja(n, () => { rompidos.add(chave); const p = paragrafo(limpo); b.replaceWith(p); surgir(p); });
  return b;
});
const cartaoArtigo = (o, rotulo) => {
  const link = el('a', { href: '#' + o.id }, el('small'), nomear(el('strong'), titulo(o), visivel(o)), el('i', { innerHTML: '<svg viewBox="0 0 16 16"><path d="M3 8H13M9 4L13 8L9 12"/></svg>' }), el('span', { textContent: visivel(o) ? ARTIGOS[o.id]?.frase || o.summary + '.' : t('Nível: {0}', NIVEIS[o.nivel][0]) }));
  rotulo(link.firstChild);
  return el('li', {}, link);
};
function listarFichas(nome, todas) { // as teorias vão para um bloco só delas, longe dos fatos
  const lista = todas.filter((f) => f.tipo !== 'teoria'), teorias = todas.filter((f) => f.tipo === 'teoria');
  $('#f-teorias').parentElement.hidden = !teorias.length;
  $('#f-teorias').replaceChildren(...teorias.map((f) => el('li', {}, el('a', { href: '#' + f.id }, f.nome))));
  $('.etiquetas').hidden = !lista.length;
  $('#f-fichas-titulo').textContent = nome;
  $('#f-fichas').replaceChildren(...lista.map((f) => el('li', {}, el('a', { href: '#' + f.id }, f.nome)))); // pílula só com texto: o ícone pequeno perde o detalhe
}
function lacrar(item, nome, romper) { // folha lacrada, igual para artigo e ficha
  rodada++; // um título ainda decodificando não escreve por cima do cadeado
  nomear($('#f-titulo'), nome, false);
  $('#f-frase').textContent = t('{0} conta coisas que você ainda pode descobrir jogando.', t(item.tipo ? 'Esta ficha' : 'Este artigo'));
  $('#f-lacre p').textContent = t('É para quem está em “{0}”. O seu nível é “{1}”.', NIVEIS[item.nivel][0], NIVEIS[nivel()][0]);
  $('#f-romper').onclick = () => destrancar($('#f-titulo'), () => { if (location.hash !== '#' + item.id) return; rompidos.add(item.id); pintar(); romper(item.id); }); // saiu no meio: continua lacrado
  $('#f-texto').replaceChildren(); $('#f-detalhes').hidden = true; $('#f-detalhes dl').replaceChildren();
}
// No computador, o artigo abre ao lado e o mapa continua vivo. No celular, sobe por cima dele.
const largo = matchMedia('(min-width: 761px)');
const aoLado = () => $('#artigo').open && !$('#artigo').matches(':modal');
// Com a gaveta, o guia e a história perdem largura. Em vez de saltar, cada item desliza até o lugar novo.
function reacomodar(mudar) {
  const app = $('#app'), antes = app.classList.contains('com-gaveta');
  const itens = [...document.querySelectorAll(vista === 'guia' ? '#grupos a, .guia-topo > *, #grupos h3' : vista === 'resumo' ? '#resumo > h2, #capitulos > li' : '.nada')].map((e) => [e, e.getBoundingClientRect()]);
  const topo = $('#resumo').getBoundingClientRect().top, ancora = vista === 'resumo' && itens.find(([, r]) => r.bottom > topo + 60);
  itens.forEach(([e]) => e.getAnimations().forEach((x) => { if (x.id === 'reacomodar') x.cancel(); })); // interrompido no meio, segue de onde está
  mudar();
  if (antes === app.classList.contains('com-gaveta')) return;
  if (ancora) $('#resumo').scrollTop += ancora[0].getBoundingClientRect().top - ancora[1].top; // o que a pessoa lia fica na mesma altura
  if (calmo.matches || teclado()) return;
  const fim = itens.map(([e]) => e.getBoundingClientRect()); // lê tudo antes de animar
  itens.forEach(([e, a], i) => {
    const d = fim[i], x = a.left - d.left, y = a.top - d.top;
    if ((x || y) && d.top < innerHeight && d.bottom > 0) e.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { id: 'reacomodar', duration: 300, easing: 'cubic-bezier(.32, .72, 0, 1)' });
  });
}
// Trilha: o caminho de links seguidos dentro da gaveta. Guarda onde cada um estava, para voltar ao mesmo ponto.
let trilha = [], veio = null; const paradas = {}; // veio: 'ramo' (link no meio do artigo) ou 'proximo' (troca o último passo)
function guardarPonto() { const u = trilha.at(-1); if (u && $('#artigo').open) paradas[u] = { y: $('#artigo').scrollTop, detalhes: $('#f-detalhes').open }; }
$('#artigo').addEventListener('click', (ev) => {
  const a = ev.target.closest('a');
  if (!a || a.id === 'f-fechar' || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  veio = a.id === 'f-proximo' || a.id === 'f-anterior' ? 'proximo' : 'ramo'; // andar na sequência troca o último passo da trilha
});
function andar(id) { // devolve o ponto guardado quando a pessoa está voltando
  const salva = !veio && history.state?.trilha, i = trilha.indexOf(id);
  const voltando = salva || (i >= 0 && veio !== 'proximo');
  if (salva) trilha = [...salva];
  else if (voltando) trilha = trilha.slice(0, i + 1);
  else {
    if (veio === 'proximo') trilha.pop(); else if (veio !== 'ramo') trilha = [];
    trilha = [...trilha.filter((p) => p !== id), id];
  }
  veio = null;
  history.replaceState({ trilha }, '');
  return (voltando && paradas[id]) || { y: 0 };
}
let trilhaInteira = false;
function pintarTrilha() {
  const nome = (id) => (doc(id) ? titulo(doc(id)) : visivel(ficha(id)) ? ficha(id).nome : t('Lacrado'));
  const vistas = { ceu: t('Céu'), resumo: t('História'), guia: t('Guia') };
  const passos = trilha.map((p, i) => {
    const a = nomear(el('a', { href: '#' + p }), nome(p), visivel(doc(p) || ficha(p)));
    a.title = a.textContent; // o nome pode ser cortado com reticências: o inteiro fica na dica
    if (i === trilha.length - 1) a.setAttribute('aria-current', 'page');
    return el('li', {}, a);
  });
  // Caminho longo: mostra o começo e os dois últimos passos; o meio vira um botão que abre o resto
  if (passos.length > 3 && !trilhaInteira) {
    const meio = passos.splice(0, passos.length - 2), b = el('button', { className: 'trilha-mais', textContent: '…', ariaLabel: t('Mostrar {0} passos escondidos', meio.length) });
    b.onclick = () => { trilhaInteira = true; pintarTrilha(); $('#trilha a[href]:not([href^="#ceu"],[href^="#resumo"],[href^="#guia"])')?.focus(); };
    passos.unshift(el('li', {}, b));
  }
  $('#trilha ol').replaceChildren(el('li', {}, el('a', { href: '#' + vista, textContent: vistas[vista] })), ...passos);
  trilhaInteira = false;
  $('#trilha').scrollLeft = 1e5; // o passo atual fica sempre à vista
}
function marcarAberta(id) { document.querySelectorAll('#grupos a, #capitulos a').forEach((a) => { a.classList.toggle('aberta', a.hash === '#' + id); }); } // o link de onde o painel saiu
function mostrar(classe, id) {
  const g = $('#artigo'), ponto = andar(id);
  g.className = classe; g.classList.toggle('amplo', !!estado.amplo); // a tela cheia continua ao seguir um link
  if (!g.open) { largo.matches ? g.show() : g.showModal(); abertoEm = performance.now(); }
  else if (!teclado()) document.querySelectorAll('.papel > *, .cartao > *, .folha > *, .ligados, .etiquetas').forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' })); // de um a outro, só o conteúdo troca
  pintarTrilha();
  if (ponto.detalhes) $('#f-detalhes').open = true;
  g.scrollTop = ponto.y;
  gaveta = aoLado() ? g.offsetWidth : 0;
  $('#grifo').hidden = true;
  aberto = doc(id) ? id : null;
  destacar(null);
  if (aberto && gaveta && vista === 'ceu') irAte(id, teclado());
  marcarAberta(id);
  reacomodar(() => { $('#app').classList.toggle('com-gaveta', aoLado()); if (gaveta) document.querySelector('#grupos a.aberta')?.scrollIntoView({ block: 'nearest' }); });
}
function linhas(pontos = [], id, ate) { // nome e texto, com lacre por linha. Serve para fichas e para os detalhes dos artigos
  return pontos.map(([n, nome, texto], i) => {
    const chave = id + ':p' + i, linha = () => { const p = paragrafo(texto); return el('div', {}, el('dt', { textContent: nome }), el('dd', {}, ...p.childNodes)); };
    if (n <= ate || rompidos.has(chave)) return linha();
    const b = tarja(n, () => { rompidos.add(chave); const l = linha(); b.replaceWith(l); surgir(l); });
    return b;
  });
}
function botoesDoFim(px, fim, ax) {
  const a = $('#f-anterior'); a.hidden = !ax;
  if (ax) { a.href = '#' + ax.id; a.dataset.dica = t('Anterior: ') + (ax.title || ax.nome); a.setAttribute('aria-label', a.dataset.dica); }
  $('#f-fechar').href = '#' + vista;
  $('#f-proximo').href = px ? '#' + px.id : fim[0];
  if (!px && $('#f-lacre').hidden === false) fim = [fim[0], fim[1].slice(5)]; // folha lacrada: não houve leitura para dar por terminada
  $('#f-proximo').firstChild.textContent = px ? px.title || px.nome : fim[1]; // a seta já diz próximo
  if (px) $('#f-proximo').setAttribute('aria-label', t('Próximo: ') + (px.title || px.nome)); else $('#f-proximo').removeAttribute('aria-label');
}
function abrir(id) {
  const d = doc(id), ve = visivel(d), novo = ve && !lido(id);
  if (novo) dispatchEvent(new Event('descoberta')); // o som marca a primeira leitura
  const a = ARTIGOS[id] || { frase: d.summary + '.', texto: [], palpite: d.note, margem: [] };
  rodada++;
  if (novo) { estado.lidos.push(id); salvar(); }
  atualizar();
  document.title = (ve ? d.title : t('Sinal lacrado')) + ' | ' + t('A Última Fogueira');
  grifo = null;
  $('#f-num').textContent = t('Sinal {0}', d.found);
  $('#f-forma').innerHTML = forma(d.era);
  nomear($('#f-era'), ve ? `${era(d).name}, ${era(d).when}` : nomeEra(era(d)), ve || eraVisivel(era(d)));
  $('#f-lacre').hidden = ve; $('#f-texto').hidden = !ve; $('#f-detalhes').hidden = !ve || !a.detalhes;
  diagrama(id, ve ? Math.max(nivel(), d.nivel) : -1);
  if (ve) {
    $('#f-titulo').textContent = d.title; $('#f-frase').textContent = a.frase;
    $('#f-texto').replaceChildren(...textos(a.texto, id, Math.max(nivel(), d.nivel))); // quem abriu o lacre do artigo lê tudo o que é do nível dele
    $('#f-detalhes').open = false; $('#f-detalhes dl').replaceChildren(...linhas(a.detalhes, id, Math.max(nivel(), d.nivel)));
    $('#f-palpite').textContent = a.palpite;
    $('#f-margem').replaceChildren(...a.margem.map(([x, t]) => el('div', { className: x === 'i' ? 'iris' : 'teo' }, el('dt', { textContent: x === 'i' ? 'Íris' : 'Téo' }), el('dd', { textContent: t }))));
    $('#f-rel-titulo').textContent = t('Continue por aqui');
    const lig = ligados(id), abertas = lig.filter((r) => visivel(doc(r.a === id ? r.b : r.a)));
    $('#f-fechados').replaceChildren(...(abertas.length < lig.length ? [haMais()] : []));
    $('#f-relacoes').replaceChildren(...abertas.map((r) => {
      const saida = r.a === id, tp = TIPOS[r.type];
      return cartaoArtigo(doc(saida ? r.b : r.a), (s) => { s.innerHTML = ico(tp); s.append(r.type === 'causa' ? t(saida ? 'Levou a' : 'Veio de') : tp.nome); });
    }));
    $('.ligados').hidden = false;
    listarFichas(t('Quem e onde'), GUIA.filter((f) => f.em.includes(id) && visivel(f)));
  } else lacrar(d, t('Sinal lacrado'), abrir);
  const s = sequencia(), px = s.slice(s.indexOf(d) + 1).find(visivel), ax = s.slice(0, s.indexOf(d)).findLast(visivel); // nenhum dos dois cai em um lacrado
  if (ve && falta()) botoesDoFim(null, ['#ceu', t('Fim. Ver o céu')], ax); // terminou o nível: o mapa tem algo para mostrar
  else botoesDoFim(px, vista === 'ceu' ? ['#resumo', t('Fim. Ver a história')] : ['#ceu', t('Fim. Ver o céu')], ax);
  mostrar(ve ? '' : 'lacrado', id);
  if (ve) desenharOnda(d);
  if (novo && !calmo.matches && !teclado()) { decodificar($('#f-titulo'), d.title); decodificar($('#f-frase'), a.frase); }
  $('#f-titulo').focus({ preventScroll: true });
}

// Diagramas dos artigos. No d7, o anel são os 22 minutos, com o sol no alto
const DIAGRAMAS = {
  d14: [ // no centro, o olho de quem observa; em volta, os cinco planetas e a lua em laranja
    '<circle cx="0" cy="-25" r="5"/><circle cx="23.8" cy="-7.7" r="5"/><circle cx="14.7" cy="20.2" r="5"/><circle cx="-14.7" cy="20.2" r="5"/><circle cx="-23.8" cy="-7.7" r="5"/><circle class="fantasma" cx="0" cy="-40" r="5"/><circle class="fantasma" cx="38" cy="-12.4" r="5"/><circle class="fantasma" cx="23.5" cy="32.4" r="5"/><circle class="fantasma" cx="-23.5" cy="32.4" r="5"/><circle class="fantasma" cx="-38" cy="-12.4" r="5"/><path d="M-9 -1Q0 7 9 -1M-5.5 3.5L-7.5 6.5M0 4.5V8M5.5 3.5L7.5 6.5"/>',
    '<circle cx="0" cy="-25" r="5"/><circle cx="23.8" cy="-7.7" r="5"/><circle cx="14.7" cy="20.2" r="5"/><circle cx="-14.7" cy="20.2" r="5"/><circle cx="-23.8" cy="-7.7" r="5"/><circle class="sol" cx="38" cy="-12.4" r="5"/><path d="M-10 0Q0 -10 10 0Q0 10 -10 0Z"/><circle class="sol" r="3.2"/>',
    '<circle cx="0" cy="-25" r="5"/><circle cx="23.8" cy="-7.7" r="5"/><circle cx="14.7" cy="20.2" r="5"/><circle cx="-14.7" cy="20.2" r="5"/><circle cx="-23.8" cy="-7.7" r="5"/><circle class="fantasma" cx="38" cy="-12.4" r="5"/><circle class="sol" cx="-23.5" cy="32.4" r="5"/><path d="M-9 -1Q0 7 9 -1M-5.5 3.5L-7.5 6.5M0 4.5V8M5.5 3.5L7.5 6.5"/><path class="futuro" d="M39.0 -3.4000000000000004Q44 46 -14.5 38.4"/><path d="M-7.5 34.9L-14.5 38.4L-8.5 43.4"/>',
    '<g transform="translate(-14 16) scale(.8)"><circle cx="0" cy="-25" r="5"/><circle cx="23.8" cy="-7.7" r="5"/><circle cx="14.7" cy="20.2" r="5"/><circle cx="-14.7" cy="20.2" r="5"/><circle cx="-23.8" cy="-7.7" r="5"/><circle class="fantasma" cx="0" cy="-40" r="5"/><circle class="fantasma" cx="38" cy="-12.4" r="5"/><circle class="fantasma" cx="23.5" cy="32.4" r="5"/><circle class="fantasma" cx="-23.5" cy="32.4" r="5"/><circle class="fantasma" cx="-38" cy="-12.4" r="5"/></g><path class="futuro" d="M-14 16L17 -18"/><circle class="cheio" cx="-14" cy="16" r="2.5"/><path d="M18 -32Q32 -46 46 -32Q32 -18 18 -32Z"/><circle class="cheio" cx="32" cy="-32" r="3.5"/><circle class="sol" cx="40" cy="-14" r="5"/>',
  ],
  d7: [
    '<path d="M-21.2 -21.2A30 30 0 1 0 21.2 -21.2" class="futuro"/><path d="M28.1 -20L21.2 -21.2L22.4 -14.3"/><circle class="sol" cy="-30" r="9"/><path class="laranja" d="M0 -44V-48M10 -40L13 -43M-10 -40L-13 -43M14 -30H18M-14 -30H-18"/><path d="M0 -11L10.5 -3.4L6.5 8.9H-6.5L-10.5 -3.4Z"/>',
    '<path class="vazias" d="M10.8 2.1L22.6 4.5M9.1 6.1L19.1 12.8M6.1 9.1L12.8 19.1M2.1 10.8L4.5 22.6M-2.1 10.8L-4.5 22.6M-6.1 9.1L-12.8 19.1M-9.1 6.1L-19.1 12.8M-10.8 2.1L-22.6 4.5M-10.8 -2.1L-22.6 -4.5M-9.1 -6.1L-19.1 -12.8M-6.1 -9.1L-12.8 -19.1M-2.1 -10.8L-4.5 -22.6M2.1 -10.8L4.5 -22.6M6.1 -9.1L12.8 -19.1M9.1 -6.1L19.1 -12.8M10.8 -2.1L22.6 -4.5"/><circle r="30"/><circle class="sol" cy="-30" r="7"/><circle r="5.5" class="cheio"/><g class="volta"><circle class="conta" cy="30" r="3.5"/></g>',
    '<circle r="30"/><circle class="sol" cy="-30" r="7"/><path class="laranja" d="M4 4L30.5 30.5"/><path class="olho-longe" d="M27 38Q38 26 49 38Q38 50 27 38Z"/><circle class="sol" cx="38" cy="38" r="3"/><path d="M-13 0Q0 -12 13 0Q0 12 -13 0Z" class="papel-fundo"/><circle class="sol" r="4"/>',
  ],
};
function diagrama(id, ate) {
  const g = ARTIGOS[id]?.diagrama, ve = !!g && g.nivel <= ate;
  $('#f-diagrama').hidden = !ve;
  $('#f-diagrama-titulo').textContent = ve ? g.titulo : '';
  $('#f-diagrama ol').replaceChildren(...(ve ? g.passos.map(([nome, texto, n = 0], i) => n > ate ? '' : el('li', {}, el('i', { innerHTML: `<svg viewBox="-50 -50 100 100" aria-hidden="true">${DIAGRAMAS[id][i]}</svg>` }), el('div', {}, el('h4', { textContent: nome }), paragrafo(texto)))).filter(Boolean) : []));
}

// ---------- Guia: lugares, povos e personagens ----------
const TIPO = { lugar: [t('Lugares'), t('Lugar')], povo: [t('Povos'), t('Povo')], pessoa: [t('Personagens'), t('Personagem')], teoria: [t('Teorias de fãs'), t('Teoria')] };
const ficha = (id) => GUIA.find((f) => f.id === id);
const olhos = (...p) => p.map(([x, y, r]) => `<g class="olho"><circle cx="${x}" cy="${y}" r="${r}"/><circle class="ponto" cx="${x}" cy="${y}" r="${r * .4}"/></g>`).join('');
const espelho = (d) => `<path class="vazio" d="${d}"/><path class="vazio" transform="scale(-1 1)" d="${d}"/>`;
// class="move": a parte que se mexe no hover e no toque. --m diz para onde ela vai.
// "olho" pisca, "corda" vibra, "tecla" afunda: acontecem uma vez e voltam.
const ICONES = {
  'estacao-solar': '<path class="traco" d="M-12-20A23 23 0 0 1-12 20"/><g class="move" style="--m:rotate(-16deg);transform-origin:-23.4px 0"><path d="M4 0H22M13-9V9"/><circle cx="13" r="4.5"/></g>',
  'gemeos-da-ampulheta': '<g class="move" style="--m:rotate(-32deg)"><circle cx="-12.5" r="10"/><circle cx="12.5" r="10"/><path d="M-21.5 3Q-12.5 6-3.5 3"/><path class="traco" d="M-2.8-4Q0-1 2.8-4M-2.8 4Q0 1 2.8 4M3.6 6.5Q12.5 3 21.4 6.5"/></g>',
  'recanto-lenhoso': '<circle r="18"/><path d="M-16.9 6H16.9M-12 6L-8-3L-4 6M4 6L8-3L12 6"/><path class="traco move" style="--m:scaleY(1.35);transform-origin:0 6px" d="M-5.5 6L0-9L5.5 6"/>',
  'vale-incerto': '<circle class="traco move" style="--m:rotate(30deg) scale(1.18)" r="18" stroke-dasharray="15 3.85"/><circle class="cheio" r="5.5"/>',
  'profundezas-do-gigante': '<circle cy="4" r="17"/><path d="M-15.5 5Q-10.5 2-5.5 5T4.5 5T14.5 5M-11 12.5Q-6 9.5-1 12.5T9 12.5"/><g class="move" style="--m:skewX(-14deg);transform-origin:0 0"><path class="traco" d="M-2.5 0H2.5M-5-5H5.5M-7.5-10H8.5M-10-15H11.5M-12.5-20H14.5"/></g>',
  'abrolho-sombrio': `<polygon points="${pontos(18, 1).map(([x, y], i) => [x, y].map((v) => (v * (i % 2 ? 9 : 21)).toFixed(1))).join(' ')}"/><circle class="ponto move" style="--m:scale(2)" r="2.5"/>`,
  'lua-quantica': '<circle class="traco move" style="--m:translateX(-16px)" cx="9" r="11" stroke-dasharray="3 3"/><circle class="move" style="--m:translateX(16px)" cx="-7" r="11"/>',
  'o-xereta': '<g class="move" style="--m:translate(3px,3px)"><path d="M8-3Q-3-12-14-22M1 13Q-10 0-23-11"/><path class="traco" d="M3 4Q-8-7-21-19" stroke-dasharray="3.5 3.5"/></g><path d="M1 2L9-3L19 3L18 13L9 19L1 13Z"/><circle class="ponto" cx="10" cy="8" r="3.2"/>',
  'olho-do-universo': '<path d="M-21 0Q0-21 21 0Q0 21-21 0Z"/><g class="move" style="--m:translateX(6px)"><circle r="7.5"/><circle class="ponto" r="3"/></g>',
  'o-estranho': '<g class="move" style="--m:rotate(18deg)"><g transform="rotate(-18)"><path d="M-6-19H7A11 19 0 0 1 7 19H-6Z"/><ellipse cx="-6" rx="11" ry="19"/><path class="vazio" d="M.5-15.3A11 19 0 0 0 .5 15.3"/><path class="traco" d="M-2.7-18.1A11 19 0 0 0-2.7 18.1"/></g></g>',
  nomai: espelho('M-8-13C-9-23-23-23-22-10C-21-3-14-4-15-9') + '<path d="M-8-13Q0-17 8-13L13-1L6 15Q0 22-6 15L-13-1Z"/><path class="traco" d="M-3.5 12.5H3.5"/>' + olhos([-5.8, 1, 3], [5.8, 1, 3], [0, -7.5, 3]),
  hearthianos: espelho('M-12-5L-24-10L-19 1L-10 5') + '<path d="M0-21C9-21 13-13 12.5-4C12 7 7 19 0 19C-7 19-12 7-12.5-4C-13-13-9-21 0-21Z"/><path class="traco" d="M-3.5 12Q0 14.5 3.5 12"/>' + olhos([-5.5, -3, 3.6], [5.5, -3, 3.6], [-4.3, 5.5, 2.3], [4.3, 5.5, 2.3]),
  'povo-coruja': espelho('M-7-9C-7-15-14-15-13-23M-11.5-15.5C-15-14-19-15-21-19') + '<path d="M0-10C5-12.5 14.5-12 14.5-2C14.5 8 8 14 0 20C-8 14-14.5 8-14.5-2C-14.5-12-5-12.5 0-10Z"/><path class="traco" d="M-3 7L0 13L3 7"/>' + olhos([-6.3, 0, 4.3], [6.3, 0, 4.3]),
  voce: '<circle r="18"/><path d="M-3-21.5H3V-18H-3Z"/><path d="M-12.5-6Q0-11 12.5-6V4Q0 10-12.5 4Z"/><path class="traco move" style="--m:translateX(-14px)" d="M5-5L8.5 3"/>',
  esker: '<path d="M-21-7H0V1H-21Z"/><circle cx="6" cy="4" r="9.5"/><path class="vazio" d="M0-7H9"/><circle class="ponto" cx="6" cy="5" r="2.5"/><g class="move" style="--m:translate(3px,-3px)"><path class="traco" d="M12-12Q15-15 18-12M14-18Q19-22 24-17"/></g>',
  chert: '<path class="move" style="--m:rotate(-14deg);transform-origin:-3px -10px" d="M-3-10L-15-24"/><path class="move" style="--m:rotate(14deg);transform-origin:3px -10px" d="M3-10L15-24"/><path d="M-16-4V12A16 6 0 0 0 16 12V-4"/><path class="traco" d="M-16-4L-8 16L0 0L8 16L16-4"/><ellipse class="tecla" cy="-4" rx="16" ry="6"/>',
  riebeck: '<g transform="rotate(45)"><circle cy="10" r="11"/><path d="M-2.5 0V-22H2.5V0Z"/><path d="M-5-19H5M-4 15H4"/><path class="traco corda" d="M0-17V15"/></g>',
  gabbro: '<path d="M-22-12L-19 0M22-12L19 0"/><path class="move" style="--m:translateY(3px)" d="M-19 0Q0 22 19 0"/><g transform="rotate(-12)"><path d="M-17-11H17V-5H-17Z"/><circle class="traco tecla" style="animation-delay:0ms" cx="-10" cy="-8" r="1.3"/><circle class="traco tecla" style="animation-delay:45ms" cx="2" cy="-8" r="1.3"/><circle class="traco tecla" style="animation-delay:90ms" cx="7" cy="-8" r="1.3"/><circle class="traco tecla" style="animation-delay:135ms" cx="12" cy="-8" r="1.3"/></g>',
  feldspar: '<g class="corda"><path d="M-21-8L-16-13H23L18-8Z"/><path d="M-21-8H18V8H-21Z"/><path d="M18 8L23 3V-13"/><path class="traco" d="M-15-2H-11V2H-15ZM-7-2H-3V2H-7ZM1-2H5V2H1ZM9-2H13V2H9Z"/></g>',
  escall: '<g class="move" style="--m:rotate(-30deg)"><path class="vazio" d="M18 16Q22-18-2-18Q-19-17-18-1Q-16 13-2 12"/><path class="traco" d="M-2 12Q9 10 8-1Q6-9-2-8Q-8-6-6 0"/></g>',
  'pye-e-poke': '<g class="move" style="--m:rotate(-10deg);transform-origin:-4px 20px"><path d="M-4-21L4-12V12L-4 20L-12 12V-12Z"/><path class="vazio" d="M-4-21V20"/></g><g class="move" style="--m:rotate(12deg);transform-origin:12px 20px"><path d="M12-6L18 0V15L12 20L6 15V0Z"/></g><path class="ponto" d="M-4-3L0 2L-4 7L-8 2Z"/>',
  solanum: '<circle class="traco vazio move" style="--m:rotate(45deg)" r="21.5" stroke-dasharray="3 3.6"/>' + espelho('M-6.4-10.4C-7.2-18-18.4-18-17.6-8C-16.8-2.4-11.2-3.2-12-7.2') + '<path d="M-6.4-10.4Q0-13.6 6.4-10.4L10.4-.8L4.8 12Q0 17.6-4.8 12L-10.4-.8Z"/>' + olhos([-4.6, 1, 2.4], [4.6, 1, 2.4], [0, -6, 2.4]), // uma Nomai dentro da órbita tracejada da lua que foge
  prisioneiro: '<path d="M-7-9A7 9 0 0 1 7-9"/><path d="M-9-9H9L13 17H-13Z"/><circle class="ponto move" style="--m:scale(1.6);transform-origin:0 5px" cy="5" r="4"/>',
};
// Toda teoria usa o mesmo desenho: um contorno incompleto, de algo que ninguém confirmou
const TEORIA = '<circle class="vazio move" style="--m:rotate(40deg)" r="19" stroke-dasharray="7.5 4.44"/><path class="traco" d="M-6-4.5C-6-12 6-12 6-4.5C6 0 0 0 0 5"/><circle class="ponto" cy="11" r="2"/>';
const icone = (id) => `<svg class="icone" viewBox="-25 -25 50 50" aria-hidden="true">${ficha(id)?.tipo === 'teoria' ? TEORIA : ICONES[id] || '<path class="move" style="--m:rotate(24deg);transform-origin:7px -3px" d="M-7-3V-9a7 7 0 0 1 14 0V-3"/><path d="M-12-3H12V15H-12Z"/><path class="traco" d="M0 3V9"/>'}</svg>`;
// Retratos desenhados (originais editáveis, em img/retratos-svg: nomai.svg, hearthiano.svg, povo-coruja.svg, solanum.svg e prisioneiro.svg). Metade esquerda, que é espelhada; o que não se repete; enquadramento; espessura do traço.
const RETRATOS = {
  prisioneiro: ['<path d="M440 460C475 468 497 488 512 508"/><path d="M411 476C385 530 390 600 425 650C440 670 458 685 476 697"/><path d="M420 517C460 514 485 535 485 575C487 610 497 640 512 655"/><path d="M472 662C477 705 492 735 512 763"/><path d="M423 436C426 415 436 418 448 424C462 424 470 418 476 412C484 398 496 402 512 408"/><g class="olho"><path class="iris" d="M436 530C420 550 428 581 456 581C475 581 486 568 484 552C478 535 455 522 436 530Z"/></g>', '<path d="M398 490C360 468 325 468 292 464C270 460 262 420 215 375C180 340 140 328 108 326C85 330 76 345 78 365C78 385 70 402 63 416C62 390 48 365 58 340C75 315 80 288 100 289C120 290 140 297 158 303C157 288 163 275 168 262C140 262 122 255 112 232C100 208 96 202 108 185C120 170 118 155 115 141C135 165 122 180 126 198C135 225 160 232 182 228C215 215 228 160 226 120C225 90 212 60 197 35C235 60 255 100 252 150C248 200 205 250 202 290C204 320 240 335 263 354C285 332 312 322 322 285C328 262 328 240 327 219C350 245 352 280 344 320C335 350 300 365 298 385C305 410 345 428 377 429C362 408 355 395 375 364C373 400 400 418 423 436"/><path d="M601 436C640 420 660 400 655 380C640 350 612 335 620 300C625 280 640 268 650 256C635 290 645 325 670 348C695 368 712 360 722 335C735 305 742 285 757 265L719 251C760 240 780 243 807 252C805 205 760 165 712 144C750 146 790 160 812 176C825 140 812 120 815 100C825 75 850 75 827 31C850 45 870 60 864 82C850 100 842 110 852 135C865 165 895 182 927 184C915 215 890 200 865 198C850 200 842 210 836 220C842 245 850 265 870 275C895 285 905 285 903 300C895 330 870 370 850 392C835 410 810 400 775 400C745 402 720 418 699 433C735 445 735 475 705 501C712 480 710 465 695 460C665 455 640 470 626 490"/><path d="M757 265C800 275 832 291 862 311"/><path d="M421 655C428 740 450 800 486 844"/><path d="M428 730C385 760 390 830 440 885C490 930 550 935 620 895C700 850 720 790 695 745C680 715 640 700 627 680C615 662 612 650 610 637"/><path d="M420 648C340 690 305 760 298 820C290 860 288 905 275 940M345 705C325 750 328 790 345 830C370 880 405 930 418 985M426 714C380 725 350 760 335 790M298 820C310 880 360 920 378 978"/><path d="M622 626C720 648 830 690 850 750C860 800 790 860 720 900C660 930 610 955 585 990M650 703C720 715 790 755 823 825M735 742C775 800 740 850 635 948M850 750C862 790 855 820 871 845"/>', '-40 -36 1090 1090', 15],
  solanum: ['<path d="M477 170V191L436 231L468 262L471 317"/><path d="M455 209C345 190 244 265 238 352L317 364L322 336L283 328C300 275 360 235 421 240"/><path d="M304 419L243 415C222 480 236 555 265 615H302L364 546M258 593L288 591L345 530"/><path d="M233 444H204C192 520 208 590 245 641L249 670L239 685"/><path d="M424 605L330 508L380 458M390 470L372 454L456 370"/><path d="M503 351L459 307L426 340L454 368L477 347L459 330L446 342L455 346"/><path d="M489 330L501 319H512"/><path d="M402 590L342 662L338 694C370 728 410 750 455 762L465 736L490 744L472 803C410 795 350 762 310 711H286L274 720"/><path d="M317 656L390 575"/><path d="M456 591L477 717H512M498 529V668L512 682V717"/><g class="olho"><path class="iris" d="M444 458L494 508L444 558L394 508Z"/><path class="cheio" d="M444 489L463 508L444 527L425 508Z"/></g>', '<g class="olho"><path class="iris" d="M512 390L562 440L512 490L462 440Z"/><path class="cheio" d="M512 421L531 440L512 459L493 440Z"/></g>', '127 101 770 770', 11],
  'povo-coruja': ['<path d="M390 262C386 292 357 300 357 342C360 385 400 410 440 425C465 437 479 465 486 490"/><path d="M286 300C298 322 304 338 325 342C340 344 348 345 358 351"/><path d="M444 338C440 366 392 358 391 399"/><path d="M291 389C305 398 312 415 332 420C355 424 370 422 385 438C398 450 412 460 427 465H381C387 477 397 486 412 492C440 503 470 512 482 542C492 572 501 605 512 631"/><path d="M457 437C482 433 484 416 512 416"/><path d="M405 490C390 520 392 555 412 580C412 600 414 617 424 632C440 650 465 662 480 690C492 712 500 730 512 741"/><path d="M412 580C425 592 441 599 454 614"/><path d="M411 618C380 625 345 645 345 670C345 710 400 770 450 802"/><path d="M422 632C410 650 390 655 374 668C390 720 440 750 490 770C500 775 508 780 512 787"/><path d="M345 673C316 680 296 698 286 722"/><g class="olho"><path class="iris" d="M436 504C428 530 441 551 458 551C472 551 482 543 482 532C474 516 455 510 436 504Z"/></g>', '', '192 212 640 640', 10],
  nomai: ['<path d="M480 343C462 340 455 312 440 292C427 275 412 267 396 267C352 267 333 305 331 340C329 365 337 378 326 397C313 417 285 402 282 378C277 405 290 434 321 434C348 434 360 405 366 380C371 355 374 333 390 316"/><path d="M335 341C340 320 355 308 373 308C398 308 414 330 416 357C417 375 400 380 401 397C402 408 407 415 401 425C390 445 370 456 347 456C358 477 375 491 400 490C427 489 443 502 445 527"/><path d="M369 372C380 360 395 354 414 354"/><path d="M460 311L482 305C488 285 500 272 512 272"/><path d="M422 411C465 403 490 425 490 455V479C500 481 507 486 512 492"/><path d="M473 527C485 516 499 512 512 512"/><path d="M389 493C380 510 362 514 350 510C355 528 372 535 388 531C403 526 411 512 410 492"/><path d="M389 531C378 560 385 590 398 602C402 595 404 588 410 583M429 544C412 565 408 580 410 600C414 620 430 635 448 641"/><path d="M411 600C415 620 406 632 392 636"/><path d="M392 636L366 651C385 705 430 745 490 750V770M392 638C410 690 455 723 512 723"/><path d="M366 655C330 663 302 685 298 714"/><path d="M474 766H462V788H512V723"/><g class="olho"><path class="iris" d="M427 438C440 430 457 433 463 457C452 464 434 463 429 449Z"/><path d="M422 439L427 438M463 457L468 457"/></g>', '<path d="M459 564C440 585 437 605 446 625C453 645 453 660 445 674C470 676 483 660 486 640M491 568C475 595 475 620 490 640C503 660 505 680 497 699C530 690 552 665 551 630C551 612 545 600 539 589M565 564C580 582 590 605 582 625C573 645 572 660 581 674C562 677 550 668 545 655"/><g class="olho"><path class="iris" d="M489 391C496 377 504 371 512 371C520 371 528 377 535 391C529 403 521 410 512 410C503 410 495 403 489 391Z"/><path d="M477 393L489 390M547 393L535 390"/></g>', '192 208 640 640', 9],
  hearthianos: ['<path d="M512 180C412 180 351 255 351 355C351 395 354 420 357 445C360 500 374 550 390 590C405 630 425 650 452 672C475 690 492 697 512 697"/><path d="M355 463C300 425 215 415 135 394C127 392 124 400 130 406C165 440 197 472 228 482L246 472L238 492C258 508 278 519 298 526L311 510L310 530C328 541 350 546 370 542"/><path d="M428 655C380 662 339 690 339 718C339 760 385 815 422 844"/><path d="M408 711C425 740 470 765 512 776"/><path d="M431 655C433 680 430 700 420 714"/><path d="M335 719C300 727 270 750 259 779"/><path stroke-width="7" d="M190 432C262 443 310 455 328 475C345 495 345 515 364 524"/><path stroke-width="6" d="M377 353C386 395 376 405 362 437"/><path stroke-width="6" d="M392 459C412 440 455 440 466 484"/><path stroke-width="7" d="M486 552C494 555 499 560 500 567"/><path stroke-width="8" d="M449 616C444 616 443 622 447 624C465 632 480 629 494 626C502 625 506 629 512 629"/><path stroke-width="8" d="M497 649Q504 652 512 652"/><g class="olho"><path class="cheio" d="M386 494C400 470 412 464 427 464C448 464 458 482 465 507C450 518 440 522 425 522C405 522 393 512 386 494Z"/><path class="ponto" d="M393 494C399 482 406 476 414 473C404 487 404 502 414 515C404 511 397 504 393 494ZM446 481C452 488 455 496 457 503C452 506 448 508 443 510C450 500 450 490 446 481Z"/></g><g class="olho"><path class="cheio" d="M419 559C427 545 435 541 444 541C456 541 463 550 468 561C460 572 452 576 443 576C431 576 424 569 419 559Z"/><path class="ponto" d="M425 559C428 554 431 552 435 550C431 557 431 563 435 569C430 567 427 564 425 559ZM456 551C459 554 461 558 462 561C460 564 458 566 454 568C458 562 458 557 456 551Z"/></g>', '<path d="M428 676C395 682 378 698 378 716C378 760 450 818 550 834"/><path d="M596 676C629 682 646 698 646 716C646 745 600 790 541 813"/>', '77 82 870 870', 12],
};
const desenho = (id) => { const [m, resto, caixa, traco] = RETRATOS[id]; return (`<svg class="desenho" viewBox="${caixa}" stroke-width="${traco}" aria-hidden="true"><g>${m}</g><g transform="matrix(-1 0 0 1 1024 0)">${m}</g>${resto}</svg>`).replace(/stroke-width="([\d.]+)"/g, 'style="stroke-width: calc($1px * var(--fino))"'); };
// Povos e personagens têm espaço para imagem; lugares ficam só com o desenho.
// No guia, quem tem foto usa a foto (quadrada); os outros, o ícone. Dentro da ficha (grande) entra a imagem ou o retrato desenhado, se houver.
function retrato(f, grande = false) {
  const i = el('i', { className: f.tipo === 'lugar' || f.tipo === 'teoria' ? '' : 'retrato' });
  if (f.imagem) { i.classList.add('foto'); i.append(el('img', { src: 'img/fotos/' + f.imagem, alt: '', loading: 'lazy', style: f.foco ? 'object-position:' + f.foco : '' })); }
  else i.innerHTML = grande && RETRATOS[f.id] ? desenho(f.id) : icone(f.id);
  return i;
}
function pintarGuia() {
  $('#grupos').replaceChildren(...Object.entries(TIPO).map(([tipo, [nome]]) => {
    const todas = GUIA.filter((f) => f.tipo === tipo), ve = todas.filter(visivel);
    const s = el('section', { className: 'grupo-' + tipo }, el('h3', { textContent: nome }), tipo === 'teoria' ? el('p', { className: 'aviso', textContent: t('Ideias de quem joga, com o que pesa a favor e contra. Nada aqui é fato do jogo.') }) : '', el('ul', {}, ...ve.map((f) => el('li', {}, el('a', { href: '#' + f.id }, retrato(f), el('strong', { textContent: f.nome }), el('small', { textContent: tipo === 'pessoa' ? f.original : f.frase }))))));
    if (ve.length < todas.length) s.append(haMais());
    s.hidden = tipo === 'teoria' && !ve.length; // quem está no começo ainda não tem teoria para ler
    return s;
  }));
  vigiar();
}
// Uma ficha com "foge" troca de lugar com outra quando sai da vista. Nunca na frente de quem olha, e só para quem já pode vê-la.
let vigia = null;
function vigiar() {
  vigia?.disconnect(); vigia = null;
  const f = GUIA.find((x) => x.foge);
  if (!f || !visivel(f) || calmo.matches) return;
  const li = $(`#grupos a[href="#${f.id}"]`).parentElement;
  let visto = false;
  vigia = new IntersectionObserver(([e]) => { if (e.isIntersecting) visto = true; else if (visto && fugir(li)) visto = false; });
  vigia.observe(li);
}
function fugir(li) {
  if (estado.visao !== 'cards' || li.contains(document.activeElement) || li.querySelector('.aberta')) return false;
  const g = $('#guia').getBoundingClientRect(), longe = (e) => { const r = e.getBoundingClientRect(); return !r.height || r.bottom < g.top || r.top > g.bottom; };
  if (!longe(li)) return false;
  const outros = [...li.parentElement.children].filter((o) => o !== li && longe(o) && !o.contains(document.activeElement));
  if (!outros.length) return false;
  const par = outros[Math.floor(Math.random() * outros.length)], marca = el('li');
  li.replaceWith(marca); par.replaceWith(li); marca.replaceWith(par); // só os dois trocam: nada mais sai do lugar
  return true;
}
function abrirFicha(id) {
  const f = ficha(id), ve = visivel(f);
  rodada++;
  atualizar();
  document.title = (ve ? f.nome : t('Ficha lacrada')) + ' | ' + t('A Última Fogueira');
  const artigos = docs.filter((d) => f.em.includes(d.id)), vistos = artigos.filter(visivel), fechados = artigos.length - vistos.length;
  grifo = ve && vistos.length ? new Set(vistos.map((d) => d.id)) : null;
  $('#f-lacre').hidden = ve; $('#f-texto').hidden = !ve;
  if (ve) {
    if (RODA.includes(id) && !estado.visitas.includes(id)) { estado.visitas.push(id); salvar(); pintarRoda(); setTimeout(festejar, 600); }
    const ate = Math.max(nivel(), f.nivel);
    $('#c-tipo').textContent = TIPO[f.tipo][1];
    $('#c-icone').replaceChildren(retrato(f, true));
    $('#c-foto').hidden = !f.foto; if (f.foto) $('#c-foto img').src = 'img/fotos/' + f.foto; // foto colada: só nos lugares, só aqui dentro
    $('#c-nome').textContent = f.nome; $('#c-original').textContent = f.original; $('#c-frase').textContent = f.frase;
    $('#c-texto').replaceChildren(...textos(f.texto, id, ate));
    $('#c-pontos').replaceChildren(...linhas(f.pontos, id, ate));
    const [n, onde, url] = f.fonte || [];
    $('#c-fonte').hidden = !f.fonte;
    if (f.fonte) $('#c-fonte').replaceChildren(t('Fonte: '), ...(n <= ate ? [el('a', { href: url, target: '_blank', rel: 'noopener', textContent: onde }), t('. Texto resumido por nós.')] : [t('a conversa original conta mais do que o seu nível. O link aparece em “{0}”.', NIVEIS[n][0])]));
    $('#f-rel-titulo').textContent = f.tipo === 'teoria' ? t('Fala sobre') : t('Aparece em');
    $('#f-relacoes').replaceChildren(...vistos.map((d) => cartaoArtigo(d, (s) => s.append(nomear(el('span'), nomeEra(era(d)), eraVisivel(era(d)))))));
    $('#f-fechados').replaceChildren(...(fechados ? [haMais()] : []));
    $('.ligados').hidden = false;
    listarFichas('Ligado a', GUIA.filter((o) => visivel(o) && (f.com?.includes(o.id) || o.com?.includes(id))));
    $('#c-ceu').hidden = !grifo || (vista === 'ceu' && largo.matches); // o mapa já está aceso ao lado
    $('#c-ceu').onclick = () => { escolhida = id; location.hash = 'ceu'; };
  } else {
    diagrama(id, -1);
    $('#f-num').textContent = t('Guia'); $('#f-forma').innerHTML = ''; $('#f-era').textContent = '';
    lacrar(f, t('Ficha lacrada'), abrirFicha);
  }
  botoesDoFim(GUIA.slice(GUIA.indexOf(f) + 1).find(visivel), ['#guia', t('Fim. Ver o guia')], GUIA.slice(0, GUIA.indexOf(f)).findLast(visivel));
  mostrar(ve ? (f.tipo === 'teoria' ? 'ficha teoria' : 'ficha') : 'lacrado', id);
  $(ve ? '#c-nome' : '#f-titulo').focus({ preventScroll: true });
}
let escolhida = null; // ficha que pediu "Ver no céu"
function grifar(id) {
  const f = ficha(id), ids = docs.filter((d) => f.em.includes(d.id) && visivel(d)).map((d) => d.id);
  grifo = new Set(ids); estado.era = eras.length; verTudo();
  $('#grifo').hidden = false;
  $('#grifo').textContent = `${f.nome}: ${ids.length} ${t(ids.length === 1 ? 'artigo' : 'artigos')} ×`;
  $('#grifo').setAttribute('aria-label', t('Mostrando {0}. Voltar ao mapa completo', f.nome));
}
function soltarGrifo() { grifo = null; $('#grifo').hidden = true; destacar(null); }
$('#grifo').onclick = soltarGrifo;

// Celular: puxar a folha para baixo fecha. Vale a distância ou o impulso do fim do gesto.
function puxarParaFechar(folha, fechar) {
  let p = null;
  folha.querySelectorAll('.puxador, .gaveta-topo').forEach((alca) => {
    alca.onpointerdown = (ev) => { if (!p && !ev.button && !largo.matches) p = { id: ev.pointerId, y: ev.clientY, ultimo: ev.clientY, t: ev.timeStamp, v: 0, puxou: false }; };
    alca.onpointermove = (ev) => {
      if (p?.id !== ev.pointerId) return;
      const d = ev.clientY - p.y;
      if (!p.puxou) { // até aqui pode ser só um toque num link da barra
        if (Math.abs(d) < 6) return;
        p.puxou = true; alca.setPointerCapture(ev.pointerId); folha.style.transition = 'none';
      }
      p.v = p.v * .5 + (ev.clientY - p.ultimo) / Math.max(1, ev.timeStamp - p.t) * .5;
      p.ultimo = ev.clientY; p.t = ev.timeStamp;
      folha.style.translate = `0 ${d > 0 ? d : d * .15}px`;
    };
    alca.onpointerup = alca.onpointercancel = (ev) => {
      if (p?.id !== ev.pointerId) return;
      const { puxou, v, t, y } = p, d = ev.clientY - y;
      p = null;
      if (!puxou) return;
      folha.style.transition = ''; folha.offsetWidth; folha.style.translate = ''; // daqui, a transição leva para dentro ou para fora
      const impulso = ev.timeStamp - t > 80 ? 0 : v; // parou o dedo antes de soltar: não há impulso
      if (ev.type === 'pointerup' && impulso > -.1 && (d > 120 || (d > 12 && impulso > .3))) fechar(); // voltando para cima: desistiu
    };
  });
}
puxarParaFechar($('#artigo'), () => { location.hash = vista; });
puxarParaFechar($('#nivel'), fecharNivel);
const rolagens = new WeakMap(); // toda barra de rolagem aparece ao rolar e some logo depois
document.addEventListener('scroll', ({ target: t }) => {
  const e = t === document ? document.documentElement : t;
  e.classList.add('rolando'); clearTimeout(rolagens.get(e));
  rolagens.set(e, setTimeout(() => e.classList.remove('rolando'), 800));
}, { capture: true, passive: true });
// Dicas: depois que uma abre, as vizinhas não esperam nem animam
let dica = {};
document.addEventListener('pointerover', ({ target: t }) => {
  const raiz = document.documentElement, em = t.closest?.('[data-dica]');
  if (em == dica.em) return;
  clearTimeout(dica.vez);
  dica = { em, vez: setTimeout(() => raiz.classList.toggle('dica-quente', !!em), em ? 600 : 250) };
});
// Sobre e fontes
const fecharFontes = () => $('#fontes').close();
function abrirFontes() {
  const lista = (itens, url) => itens.filter(([n]) => n <= nivel()).map(([, nome, p]) => el('li', {}, el('a', { href: url + p, target: '_blank', rel: 'noopener', textContent: nome })));
  $('#fontes-wiki').replaceChildren(...lista(FONTES.wiki, 'https://outerwilds.fandom.com/wiki/'));
  const r = lista(FONTES.reddit, '');
  $('#fontes-reddit').replaceChildren(...r); const ate = FONTES.reddit.filter(([n]) => n > nivel()).map(([n]) => n);
  $('#fontes-reddit-bloco').hidden = !FONTES.reddit.length; $('#fontes-conversas').hidden = !ate.length; // quem ainda não chegou lá sabe que existem, mas não recebe o link
  if (ate.length) $('#fontes-conversas').textContent = t(r.length ? 'Outros links aparecem no nível “{0}”.' : 'Eles contam o final, então os links só aparecem no nível “{0}”.', NIVEIS[Math.min(...ate)][0]);
  $('#fontes-data').textContent = FONTES.atualizado;
  $('#fontes').showModal(); $('#fontes').scrollTop = 0; $('#fontes-titulo').focus();
}
document.querySelectorAll('[data-fontes]').forEach((b) => { b.onclick = abrirFontes; });
$('#fontes-fechar').onclick = fecharFontes;
$('#fontes').addEventListener('click', (ev) => { const r = $('#fontes').getBoundingClientRect(); if (ev.target === ev.currentTarget && (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right)) fecharFontes(); });
puxarParaFechar($('#fontes'), fecharFontes);
$('#nivel-fechar').onclick = fecharNivel;

// ---------- Endereços: #inicio, #ceu, #resumo, #guia, #d1, #d2... e #vale-incerto... Todo artigo e ficha tem link próprio. ----------
function pintarInicio() { // quem já leu algo continua do próximo artigo não lido; o arquivo vira a segunda opção
  const s = sequencia().filter(visivel), ultimo = s.findIndex((d) => d.id === estado.lidos.at(-1));
  const px = estado.nivel != null && estado.lidos.length ? s.slice(ultimo + 1).find((d) => !lido(d.id)) || s.find((d) => !lido(d.id)) : null;
  $('#continuar').hidden = !px; $('.abrir').classList.toggle('principal', !px);
  if (px) { $('#continuar').href = '#' + px.id; $('#continuar span').textContent = t('Continuar: {0}', px.title); }
}
function rota() {
  const h = location.hash.slice(1);
  guardarPonto();
  $('#novos').classList.remove('aberto');
  const inicio = !doc(h) && !ficha(h) && !['ceu', 'resumo', 'guia'].includes(h);
  if (mergulho && h !== 'ceu') emergir();
  $('#app').classList.toggle('chegando', !!mergulho);
  $('#abertura').hidden = !inicio && !mergulho; $('#app').hidden = inicio;
  if (doc(h)) return abrir(h);
  if (ficha(h)) return abrirFicha(h);
  rodada++;
  aberto = null; soltarGrifo(); gaveta = 0; trilha = []; veio = null;
  if ($('#artigo').open) $('#artigo').close();
  reacomodar(() => $('#app').classList.remove('com-gaveta'));
  marcarAberta(null);
  if (h === 'ceu' && escolhida) { dispersar(); grifar(escolhida); destacar(null); }
  escolhida = null;
  document.title = t('A Última Fogueira');
  if (inicio) return pintarInicio();
  vista = h;
  atualizar();
  if (vista === 'ceu') medir();
  if (estado.nivel == null && !mergulho) perguntarNivel();
}
addEventListener('hashchange', rota);
$('.abrir').addEventListener('click', (ev) => { if (ev.detail && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !teclado() && !calmo.matches) mergulhar(); }); // teclado e movimento reduzido entram direto
function trocarTema() {
  const raiz = document.documentElement;
  raiz.classList.add('trocando'); aplicarTema(); raiz.offsetWidth; // aplica as cores antes de religar as transições
  raiz.classList.remove('trocando');
}
const alternarTema = () => {
  estado.tema = document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'; salvar();
  if (document.startViewTransition && !teclado() && !calmo.matches) document.startViewTransition(trocarTema); else trocarTema();
};
document.querySelectorAll('[data-troca=tema]').forEach((b) => { b.onclick = alternarTema; });
noturno.addEventListener('change', () => { if (!estado.tema) trocarTema(); });
$('#ver-nivel').onclick = $('#f-mudar').onclick = perguntarNivel;
$('#nivel').addEventListener('click', (ev) => { // só o fundo fecha: tocar na margem da folha não
  const r = $('#nivel').getBoundingClientRect();
  if (ev.target === ev.currentTarget && (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right)) fecharNivel();
});
$('#nivel').addEventListener('close', nivelPadrao); // Esc e o voltar do celular
$('#artigo').addEventListener('cancel', (ev) => { ev.preventDefault(); location.hash = vista; });
$('#artigo').addEventListener('click', (ev) => { if (ev.target === ev.currentTarget && ev.currentTarget.matches(':modal') && ev.clientY < ev.currentTarget.getBoundingClientRect().top) location.hash = vista; });
largo.addEventListener('change', () => { if ($('#artigo').open) { $('#artigo').close(); rota(); } }); // girou a tela: troca entre lateral e folha de baixo
document.querySelectorAll('[data-ordem]').forEach((b) => { b.onclick = () => { if (estado.ordem === b.dataset.ordem) return; dispersar(); estado.ordem = b.dataset.ordem; verTudo(); salvar(); atualizar(); }; });
document.querySelectorAll('[data-visao]').forEach((b) => { b.onclick = () => {
  if (estado.visao === b.dataset.visao) return;
  estado.visao = b.dataset.visao; salvar(); atualizar();
  if (estado.visao === 'lista') $('#grupos .grupo-lugar ul').append(...GUIA.filter((f) => f.tipo === 'lugar' && visivel(f)).map((f) => $(`#grupos a[href="#${f.id}"]`).parentElement)); // a lista é para achar: ordem fixa
  if (!teclado()) $('#grupos').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease' });
}; });
// A régua: os riscos crescem perto do cursor, em onda. Arrastar é contínuo; ao soltar, encaixa na era.
const FINO = 100; // subdivisões entre duas eras
let riscos = [], arrastando = false;
function montarRegua() {
  const vaos = Math.max(1, mapa.length - 1), total = vaos * Math.round(72 / vaos);
  riscos = Array.from({ length: total + 1 }, (_, i) => { const s = el('s'); s.style.left = i / total * 100 + '%'; return s; });
  $('#paradas').replaceChildren(...riscos, el('u', { innerHTML: '<svg viewBox="-15 -15 30 30"><circle r="14"/><path d="M-4-4L-8 0L-4 4M4-4L8 0L4 4"/></svg>' }), ...mapa.map((e, i) => {
    const p = el('i', { innerHTML: forma(e.n) }), ys = pontos(LADOS[e.n], 10).map(([, y]) => y);
    p.style.setProperty('--q', i / vaos);
    if (LADOS[e.n] % 2) p.firstChild.style.translate = `0 ${-(Math.min(...ys) + Math.max(...ys)) / 2 * 14 / 24}px`; // triângulo e pentágono: centro pela altura, não pelos vértices
    return p;
  }));
  $('#era').max = vaos * FINO;
}
function moverRegua(p) { // p: posição em eras, com fração enquanto arrasta
  const vaos = Math.max(1, mapa.length - 1), u = p / vaos, perto = Math.round(p);
  if (!arrastando) $('#era').value = p * FINO;
  $('#paradas').style.setProperty('--p', u);
  riscos.forEach((s, i) => {
    const v = i / (riscos.length - 1), d = (v - u) / .075;
    s.style.transform = `scaleY(${(1 + (arrastando ? 1.7 : .7) * Math.exp(-d * d)).toFixed(3)})`;
    s.classList.toggle('passou', v <= u);
  });
  document.querySelectorAll('#paradas i').forEach((x, i) => { x.classList.toggle('passou', i <= perto); x.classList.toggle('agora', i === perto); });
}
function irEra(i) {
  dispersar();
  estado.era = i >= mapa.length - 1 ? eras.length : mapa[Math.max(0, i)].n; // a última parada vale "até o fim": subir o nível mostra o resto
  salvar(); atualizar();
}
$('#era').oninput = (ev) => {
  const p = ev.target.value / FINO, i = Math.round(p);
  arrastando = true; $('.trilho').classList.add('arrasta');
  if (i !== passoAtual()) irEra(i);
  moverRegua(p);
};
$('#era').onchange = () => { arrastando = false; $('.trilho').classList.remove('arrasta'); moverRegua(passoAtual()); };
$('#era').addEventListener('keydown', (ev) => { // no teclado, cada seta anda uma era
  const i = { ArrowLeft: passoAtual() - 1, ArrowDown: passoAtual() - 1, ArrowRight: passoAtual() + 1, ArrowUp: passoAtual() + 1, Home: 0, End: mapa.length - 1 }[ev.key];
  if (i == null) return;
  ev.preventDefault(); irEra(Math.min(mapa.length - 1, Math.max(0, i)));
});
new ResizeObserver(medir).observe(ceu);

const medida = new ResizeObserver((x) => x.forEach((e) => emoldurar(e.target.closest('nav, .ordem'), false))); // tela girou ou a fonte carregou
document.querySelectorAll('nav a, .ordem button').forEach((b) => medida.observe(b));
if (ficha(location.hash.slice(1))) vista = 'guia';
aplicarTema(); criar(); pintar(); atualizar(); rota(); requestAnimationFrame(quadro);

// Tela cheia da ficha (só no computador; no celular a gaveta já ocupa a tela). Fica lembrada entre visitas.
function pintarAmplo() { const b = $('#f-amplo'), sim = !!estado.amplo; $('#artigo').classList.toggle('amplo', sim); b.setAttribute('aria-pressed', sim); b.setAttribute('aria-label', sim ? t('Voltar ao painel') : t('Ver em tela cheia')); b.dataset.dica = sim ? t('Painel') : t('Tela cheia'); }
$('#f-amplo').onclick = () => { estado.amplo = !estado.amplo; salvar(); pintarAmplo(); };
pintarAmplo();

// Compartilhar: no toque, a folha do próprio sistema; no computador, copia o link. O link leva ao artigo, e quem abre vê o que couber no próprio nível
let enviado = 0;
$('#f-enviar').onclick = async () => {
  const b = $('#f-enviar'), url = location.origin + location.pathname + location.hash;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: document.title, url }).catch(() => {}); return; } // fechar sem enviar também cai no catch
  let deu = true;
  try { await navigator.clipboard.writeText(url); } catch { deu = false; }
  const dizer = (texto) => { b.dataset.dica = texto; b.setAttribute('aria-label', texto); };
  clearTimeout(enviado);
  b.classList.toggle('enviado', deu); b.classList.add('avisa'); dizer(deu ? t('Link copiado') : t('Não deu para copiar'));
  $('#f-aviso').textContent = b.dataset.dica;
  enviado = setTimeout(() => { b.classList.remove('enviado', 'avisa'); $('#f-aviso').textContent = ''; dizer(t('Compartilhar')); }, 2000);
};

// Ajustes: o menu abre embaixo do botão, alinhado pela direita, e cresce a partir dele
$('#ajustes').addEventListener('beforetoggle', (ev) => {
  if (ev.newState !== 'open') return;
  const r = $('#ver-ajustes').getBoundingClientRect(), m = $('#ajustes');
  m.style.top = r.bottom + 8 + 'px';
  m.style.right = Math.max(8, innerWidth - r.right) + 'px';
});
