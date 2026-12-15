// Busca: artigos e fichas, no texto todo. Só enxerga o que a pessoa já pode ver: o que está acima do nível nem entra na lista.
const TIPO_BUSCA = { artigo: [t('Artigos'), t('Artigo')], ...TIPO };
const DISPENSA = new Set(['a', 'o', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'na', 'no', 'um', 'uma', 'que', 'the', 'of']);
const cru1 = (t) => [...t].map((c) => c.normalize('NFD')[0].toLowerCase()).join(''); // sem acento e do mesmo tamanho: as posições continuam valendo no texto original
const busca = { filtro: '', itens: [], achados: [], ativo: 0, conta: 0 };

function limparTexto(t) { // tira os links e os "por quês", deixando só o que se lê
  return t.replace(/\(\((.+?)\)\)/g, ' $1').replace(/\[\[([\w-]+)(?:\|(.+?))?\]\]/g, (_, id, nome) => {
    if (nome) return nome;
    const alvo = doc(id) || ficha(id);
    return alvo && visivel(alvo) ? alvo.title || alvo.nome : '';
  });
}
function indexar() { // refeito a cada abertura: o nível e os lacres podem ter mudado
  const item = (o, tipo, nome, frase, rotulo) => {
    const ate = Math.max(nivel(), o.nivel), campos = [];
    const por = (texto, peso, extra = {}) => { if (texto) { const t = limparTexto(texto); campos.push({ t, n: cru1(t), peso, ...extra }); } };
    por(nome, 100, { nome: true });
    por(BUSCA_NOMES[o.id], 70, { apelido: true });
    por(frase, 30, { frase: true });
    return { o, tipo, nome, frase, rotulo, campos, por, ate };
  };
  const trechos = (it, lista, chave) => lista?.forEach((t, i) => { const [n, limpo] = separar(t); if (n <= it.ate || rompidos.has(chave + ':' + i)) it.por(limpo, 10); });
  const pontosDe = (it, lista) => lista?.forEach(([n, nome, texto]) => { if (n <= it.ate) { it.por(nome, 40, { detalhe: nome, resto: limparTexto(texto) }); it.por(texto, 8, { detalhe: nome }); } });
  busca.itens = [
    ...docs.filter(visivel).map((d) => {
      const a = ARTIGOS[d.id] || {}, it = item(d, 'artigo', d.title, a.frase || d.summary + '.', eraVisivel(era(d)) ? era(d).name : '');
      trechos(it, a.texto, d.id); pontosDe(it, a.detalhes);
      if (a.diagrama && a.diagrama.nivel <= it.ate) a.diagrama.passos.forEach(([nome, texto, n = 0]) => { if (n <= it.ate) it.por(`${nome}: ${texto}`, 8); });
      it.por(it.rotulo, 12, { era: true });
      return it;
    }),
    ...GUIA.filter(visivel).map((f) => {
      const it = item(f, f.tipo, f.nome, f.frase, f.tipo === 'lugar' || f.tipo === 'teoria' ? '' : f.original);
      if (f.tipo === 'teoria') it.por(t('teoria'), 60, { era: true }); else it.por(f.original, 60, { apelido: true });
      trechos(it, f.texto, f.id); pontosDe(it, f.pontos);
      return it;
    }),
  ];
}

// Onde a palavra aparece: no começo de uma palavra vale mais. No meio, só em nomes e com 3 letras ou mais.
function achar(campo, p) {
  for (let i = campo.n.indexOf(p); i >= 0; i = campo.n.indexOf(p, i + 1)) if (!i || !/[a-z0-9]/.test(campo.n[i - 1])) return [i, /[a-z0-9]/.test(campo.n[i + p.length] || '') ? 1 : 1.4];
  const i = p.length > 2 && (campo.nome || campo.apelido) ? campo.n.indexOf(p) : -1;
  return i < 0 ? null : [i, .5];
}
function distancia(a, b) { // letras de diferença entre duas palavras
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] !== b[j - 1]));
    linha = nova;
  }
  return linha[b.length];
}
function procurar(termo) {
  const todas = cru1(termo).split(/[^a-z0-9]+/).filter(Boolean), uteis = todas.filter((p) => !DISPENSA.has(p)), palavras = uteis.length ? uteis : todas, inteiro = cru1(termo.trim());
  if (!palavras.length) return { palavras, lista: [] };
  const lista = busca.itens.map((it) => {
    let nota = 0, melhor = null, valor = 0;
    for (const p of palavras) { // todas as palavras precisam aparecer em algum lugar do item
      let maior = 0;
      for (const c of it.campos) { const a = achar(c, p); if (a) maior = Math.max(maior, c.peso * a[1]); }
      if (!maior) return null;
      nota += maior;
    }
    if (it.campos[0].n === inteiro) nota += 200; else if (it.campos[0].n.startsWith(inteiro)) nota += 60;
    if (!palavras.every((p) => achar(it.campos[0], p))) for (const c of it.campos) { // o nome já diz tudo? Fica a frase. Senão, o trecho mostrado é o que reúne mais palavras buscadas
      if (c.nome || c.era) continue;
      const v = palavras.filter((p) => achar(c, p)).length * 100 + c.peso;
      if (v > 100 && v > valor) { valor = v; melhor = c; }
    }
    return { ...it, nota, trecho: melhor };
  }).filter(Boolean).sort((a, b) => b.nota - a.nota);
  return { palavras, lista };
}
function parecidos(palavras) { // ninguém acertou: talvez seja erro de digitação
  return busca.itens.map((it) => {
    const nomes = it.campos.filter((c) => c.nome || c.apelido).flatMap((c) => c.n.split(/[^a-z0-9]+/)).filter((w) => w.length > 3);
    const d = Math.min(...palavras.filter((p) => p.length > 3).flatMap((p) => nomes.map((w) => { const x = distancia(p, w); return x <= (p.length > 6 ? 2 : 1) ? x : 9; })), 9);
    return { ...it, d };
  }).filter((it) => it.d < 9).sort((a, b) => a.d - b.d).slice(0, 5);
}
function marcar(alvo, texto, palavras) { // escreve o texto com as palavras buscadas em destaque
  const n = cru1(texto), cortes = [];
  for (const p of palavras) { const a = achar({ n, nome: true }, p); if (a) cortes.push([a[0], a[0] + p.length]); }
  cortes.sort((a, b) => a[0] - b[0]);
  let i = 0; const letras = [...texto];
  for (const [de, ate] of cortes) { if (de < i) continue; alvo.append(letras.slice(i, de).join(''), el('mark', { textContent: letras.slice(de, ate).join('') })); i = ate; }
  alvo.append(letras.slice(i).join(''));
  return alvo;
}
function recortar(texto, palavras) { // um pedaço curto, começando perto da palavra achada
  const letras = [...texto], n = cru1(texto), onde = Math.min(...palavras.map((p) => achar({ n }, p)?.[0] ?? Infinity));
  if (letras.length <= 120 || onde === Infinity) return texto;
  let de = onde < 60 ? 0 : n.indexOf(' ', onde - 45) + 1, ate = Math.min(letras.length, de + 120);
  if (ate < letras.length) ate = n.lastIndexOf(' ', ate);
  return (de ? '… ' : '') + letras.slice(de, ate).join('') + (ate < letras.length ? '…' : '');
}
const desenhoBusca = (it) => (it.tipo === 'artigo' ? forma(it.o.era) : icone(it.o.id));

function resultado(it, i, palavras) {
  const a = el('a', { href: '#' + it.o.id, id: 'b-' + i, tabIndex: -1 }), texto = el('span', { className: 'b-texto' }), c = it.trecho;
  a.setAttribute('role', 'option');
  const frase = el('small');
  if (c?.detalhe) { frase.append(el('b', {}, t('Detalhe: '))); marcar(frase, c.resto ? `${c.t}. ${recortar(c.resto, palavras)}` : `${c.detalhe}. ${recortar(c.t, palavras)}`, palavras); }
  else if (c?.apelido) marcar(frase, it.frase, palavras).prepend(marcar(el('b'), c.t.split(', ').find((t) => palavras.some((p) => achar({ n: cru1(t), nome: true }, p))) || c.t, palavras), '. ');
  else marcar(frase, c && !c.frase ? recortar(c.t, palavras) : it.frase, palavras);
  texto.append(marcar(el('strong'), it.nome, palavras), frase);
  a.append(el('i', { innerHTML: desenhoBusca(it) }), texto, el('span', { className: 'b-tipo', textContent: TIPO_BUSCA[it.tipo][1] }));
  a.onclick = (ev) => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); irPara(it); };
  a.onpointermove = (ev) => { if (ev.pointerType === 'mouse' && busca.ativo !== i) escolher(i); };
  return el('li', { role: 'presentation' }, a);
}
function irPara(it) {
  const nome = it.trecho?.detalhe;
  fecharBusca();
  const depois = () => { if (nome) mostrarDetalhe(nome); };
  if (location.hash === '#' + it.o.id) return depois();
  addEventListener('hashchange', depois, { once: true }); // a rota roda antes: foi registrada primeiro
  location.hash = it.o.id;
}
function mostrarDetalhe(nome) { // achou num detalhe: a pessoa cai nele, já aberto
  const dt = [...document.querySelectorAll('#f-detalhes dt, #c-pontos dt')].find((x) => x.textContent === nome && x.closest('[hidden]') == null);
  if (!dt) return;
  const d = dt.closest('details'); if (d) d.open = true;
  dt.scrollIntoView({ block: 'center' });
}
function escolher(i, rolar) {
  busca.ativo = i;
  const it = busca.achados[i], links = document.querySelectorAll('#b-lista [role=option]');
  links.forEach((a, k) => a.setAttribute('aria-selected', k === i));
  if (it) $('#b-campo').setAttribute('aria-activedescendant', 'b-' + i); else $('#b-campo').removeAttribute('aria-activedescendant');
  if (rolar) links[i]?.scrollIntoView({ block: 'nearest' });
  $('#b-lado').hidden = !it;
  if (!it) return;
  const ligadosA = it.tipo === 'artigo'
    ? [...GUIA.filter((f) => f.em.includes(it.o.id)), ...ligados(it.o.id).map((r) => doc(r.a === it.o.id ? r.b : r.a))]
    : [...GUIA.filter((f) => it.o.com?.includes(f.id) || f.com?.includes(it.o.id)), ...docs.filter((d) => it.o.em.includes(d.id))];
  const rel = [...new Set(ligadosA)].filter(visivel).slice(0, 8);
  $('#b-lado i').innerHTML = desenhoBusca(it);
  $('#b-lado .b-rotulo').textContent = [TIPO_BUSCA[it.tipo][1], it.tipo === 'artigo' && it.rotulo].filter(Boolean).join(', ');
  $('#b-lado strong').textContent = it.nome; $('#b-lado p').textContent = it.frase;
  $('#b-rel-titulo').hidden = !rel.length; $('#b-rel-titulo span').textContent = it.nome;
  $('#b-rel').replaceChildren(...rel.map((o) => {
    const a = el('a', { href: '#' + o.id }, o.nome || o.title); // só texto: ícone a 24px perde o detalhe
    a.onclick = (ev) => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); irPara({ o }); };
    return el('li', {}, a);
  }));
}
function buscar() {
  const termo = $('#b-campo').value.trim(), { palavras, lista } = procurar(termo);
  let tudo = lista, aviso = '';
  if (!termo) { // sem nada digitado: um filtro lista tudo daquele tipo; sem filtro, sugestões
    const novos = porDescoberta.filter((d) => visivel(d) && !lido(d.id)).slice(0, 4).map((d) => busca.itens.find((it) => it.o === d));
    tudo = busca.filtro ? busca.itens : [...novos, ...busca.itens.filter((it) => ['olho-do-universo', 'nomai', 'voce'].includes(it.o.id))];
    if (!busca.filtro) aviso = t('Sugestões');
  } else if (!lista.length) {
    tudo = parecidos(palavras);
    aviso = tudo.length ? t('Nada com “{0}”. Você quis dizer:', termo) : t('Nada com “{0}”. Tente uma palavra só, ou o nome em inglês.', termo);
  }
  document.querySelectorAll('#b-filtros button').forEach((b) => {
    const f = b.dataset.tipo, n = (termo ? tudo : busca.itens).filter((it) => !f || it.tipo === f).length;
    b.setAttribute('aria-pressed', f === busca.filtro); b.querySelector('span').textContent = n;
    b.setAttribute('aria-disabled', !n && f !== busca.filtro);
  });
  busca.achados = tudo.filter((it) => !busca.filtro || it.tipo === busca.filtro);
  if (!busca.achados.length && tudo.length) aviso = t('Nada em {0}. Há resultados em outros tipos.', TIPO_BUSCA[busca.filtro][0].toLowerCase());
  $('#b-aviso').textContent = aviso; $('#b-aviso').hidden = !aviso;
  $('#b-status').textContent = termo ? `${busca.achados.length} ${t(busca.achados.length === 1 ? 'resultado' : 'resultados')}` : '';
  $('#b-lista').replaceChildren(...busca.achados.map((it, i) => resultado(it, i, palavras)));
  $('#b-rolar').scrollTop = 0;
  // O aviso não depende do que foi digitado: dizer "há algo lacrado com esse nome" já seria spoiler.
  $('#b-mais').replaceChildren(...(busca.itens.length < docs.length + GUIA.length ? [haMaisNaBusca()] : []));
  $('#b-limpar').hidden = !$('#b-campo').value;
  escolher(0);
}
const haMaisNaBusca = () => { const b = haMais(); b.lastChild.textContent = t('A busca só mostra o que cabe no seu nível'); b.onclick = () => { fecharBusca(); perguntarNivel(); }; return b; };
const fecharBusca = () => $('#busca').close();
function abrirBusca() {
  if ($('#busca').open || $('#app').hidden) return;
  indexar(); busca.filtro = '';
  $('#b-campo').value = ''; buscar();
  $('#busca').showModal(); $('#b-campo').focus();
}
$('#b-filtros').replaceChildren(...[['', t('Tudo')], ...Object.entries(TIPO_BUSCA).map(([t, [nome]]) => [t, nome])].map(([t, nome]) => {
  const b = el('button', { type: 'button' }, nome, ' ', el('span')); b.dataset.tipo = t;
  b.onclick = () => { if (b.getAttribute('aria-disabled') === 'true') return; busca.filtro = t; buscar(); if (teclado()) return; $('#b-lista').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease' }); };
  return b;
}));
$('#ver-busca').onclick = abrirBusca;
$('#b-fechar').onclick = fecharBusca;
$('#b-limpar').onclick = () => { $('#b-campo').value = ''; buscar(); $('#b-campo').focus(); };
$('#b-campo').oninput = buscar;
$('#b-campo').onkeydown = (ev) => {
  const n = busca.achados.length;
  if (ev.isComposing) return;
  if (ev.key === 'Enter') { ev.preventDefault(); if (n) irPara(busca.achados[busca.ativo]); }
  else if (n && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) { ev.preventDefault(); escolher((busca.ativo + (ev.key === 'ArrowDown' ? 1 : n - 1)) % n, true); }
};
$('#busca').addEventListener('click', (ev) => { if (ev.target === ev.currentTarget) fecharBusca(); }); // o conteúdo cobre a janela toda: tocar no próprio dialog é tocar fora
addEventListener('keydown', (ev) => {
  const atalho = (ev.key.toLowerCase() === 'k' && (ev.ctrlKey || ev.metaKey)) || (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.target.closest('input:not([type=range]), textarea'));
  if (!atalho || $('#app').hidden || $('#nivel').open || $('#fontes').open) return;
  ev.preventDefault(); abrirBusca();
});
