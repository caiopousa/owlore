// Som ambiente: fogueira, vento e, na reunião, um acorde lento. Tudo é gerado aqui, na hora: nenhum arquivo e nada da trilha do jogo.
// Começa ligado, com o ambiente em 30%, e toca a partir do primeiro toque (os navegadores exigem). Quem desliga encontra desligado na próxima visita.
const som = { ctx: null, estalo: 0, para: 0, acordeT: 0, dedilha: 0 };
const CENAS = { // volume de cada camada em cada tela
  inicio: { fogo: .8, vento: .12, acorde: 0, banjo: .8, ceu: .25 },
  ceu: { fogo: .22, vento: .35, acorde: 0, banjo: .55, ceu: 1 }, // o mapa é o céu aberto: o vazio fica na frente
  leitura: { fogo: .55, vento: .12, acorde: 0, banjo: .45, ceu: .2 },
  sinal: { fogo: 0, vento: .3, acorde: .8, banjo: 0, ceu: .5 }, // reunião antes do final: ainda sem fogueira, como no desenho
  reuniao: { fogo: 1, vento: .1, acorde: .8, banjo: .7, ceu: .3 },
};
const ACORDES = [[146.8, 220, 293.7, 440], [130.8, 196, 293.7, 392], [116.5, 174.6, 293.7, 349.2], [130.8, 196, 261.6, 392]];

function chiado(ctx, grave) { // ruído em laço, com as pontas emendadas para não estalar
  const n = ctx.sampleRate * 7, emenda = ctx.sampleRate, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = b.getChannelData(canal), x = new Float32Array(n + emenda);
    let v = 0;
    for (let i = 0; i < x.length; i++) { v = v * grave + (Math.random() * 2 - 1) * (1 - grave); x[i] = v; }
    let soma = 0; for (const a of x) soma += a * a;
    const ganho = .2 / Math.sqrt(soma / x.length);
    for (let i = 0; i < n; i++) { const k = i / emenda; d[i] = ganho * (k < 1 ? x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k) : x[i]); }
  }
  return b;
}
function montarSom() {
  const ctx = som.ctx = new AudioContext(), no = (tipo, props = {}, ...destino) => {
    const x = ctx['create' + tipo]();
    for (const [k, v] of Object.entries(props)) x[k] instanceof AudioParam ? x[k].value = v : x[k] = v;
    destino.forEach((d) => x.connect(d));
    return x;
  };
  const limite = no('DynamicsCompressor', { threshold: -14, ratio: 6 }, ctx.destination);
  som.mestre = no('Gain', { gain: 0 }, limite);
  for (const camada of ['fogo', 'vento', 'acorde', 'banjo', 'ceu']) som[camada] = no('Gain', { gain: 0 }, som.mestre);
  const balanco = (alvo, hz, quanto) => no('Oscillator', { frequency: hz }, no('Gain', { gain: quanto }, alvo)).start(); // sobe e desce devagar
  const laco = (buffer, saida) => no('BufferSource', { buffer, loop: true }, saida).start();
  // Fogo: um sopro grave que tremula; os estalos entram em estalar()
  const brasa = no('Gain', { gain: .5 }, som.fogo);
  laco(chiado(ctx, .97), no('BiquadFilter', { type: 'lowpass', frequency: 420 }, brasa));
  balanco(brasa.gain, .7, .08); balanco(brasa.gain, 2.3, .05);
  // Vento: passa por um filtro que anda, em rajadas longas e que não se repetem juntas
  const rajada = no('Gain', { gain: .4 }, som.vento), filtro = no('BiquadFilter', { type: 'bandpass', frequency: 460, Q: 1.1 }, rajada);
  laco(chiado(ctx, .8), filtro);
  balanco(filtro.frequency, .053, 190); balanco(filtro.frequency, .13, 70); balanco(rajada.gain, .071, .2);
  // Acorde: quatro vozes suaves, cada uma respirando no seu tempo
  const coro = no('BiquadFilter', { type: 'lowpass', frequency: 900 }, som.acorde);
  som.vozes = ACORDES[0].map((hz, i) => {
    const sopro = no('Gain', { gain: .045 }, coro), v = no('Oscillator', { type: 'triangle', frequency: hz, detune: [-4, 3, -2, 5][i] }, sopro);
    balanco(sopro.gain, .09 + i * .031, .025); v.start();
    return v;
  });
  som.ruido = chiado(ctx, 0);
  // Céu: a imensidão. Um grave fundo que respira muito devagar, e lá em cima um brilho fino que vai de um lado ao outro
  const fundo = no('BiquadFilter', { type: 'lowpass', frequency: 320 }, som.ceu);
  [[73.4, -3], [110, 4], [146.8, -6]].forEach(([hz, desvio], i) => {
    const g = no('Gain', { gain: [.09, .05, .03][i] }, fundo);
    no('Oscillator', { type: 'sine', frequency: hz, detune: desvio }, g).start();
    balanco(g.gain, .021 + i * .013, [.05, .03, .02][i]); // ondas de 30 a 50 segundos
  });
  const alto = no('BiquadFilter', { type: 'bandpass', frequency: 1760, Q: .7 }, som.ceu);
  [[880, -.8, .031], [1318.5, .8, .023], [1760, 0, .017]].forEach(([hz, lado, ritmo]) => {
    const p = no('StereoPanner', { pan: lado }, alto), g = no('Gain', { gain: 0 }, p);
    no('Oscillator', { type: 'sine', frequency: hz }, g).start();
    balanco(g.gain, ritmo, .006); balanco(p.pan, ritmo * .7, .6); // brilha e some, passeando no estéreo
  });
  // Banjo: cordas dedilhadas de leve, com um eco longo e escuro, como um acampamento ao longe
  som.cordas = no('BiquadFilter', { type: 'lowpass', frequency: 2600 }, som.banjo);
  const eco = no('Delay', { delayTime: .43 }), volta = no('Gain', { gain: .38 }, eco), escuro = no('BiquadFilter', { type: 'lowpass', frequency: 1400 }, volta);
  som.cordas.connect(eco); eco.connect(escuro); eco.connect(no('Gain', { gain: .5 }, som.banjo));
  som.ui = no('Gain', { gain: .5 }, limite); // sons da interface: fora do mestre, que sobe e desce com as cenas
}
function estalar() { // um estalo curto, de altura e lugar sorteados; às vezes vêm em grupo
  const { ctx } = som, quantos = Math.random() < .18 ? 3 : 1;
  for (let k = 0; k < quantos; k++) {
    const t = ctx.currentTime + .02 + k * (.03 + Math.random() * .06), dura = .008 + Math.random() * .035, f = ctx.createBufferSource(), banda = ctx.createBiquadFilter(), g = ctx.createGain(), lado = ctx.createStereoPanner();
    f.buffer = som.ruido; banda.type = 'bandpass'; banda.frequency.value = 900 + Math.random() ** 2 * 4200; banda.Q.value = 1.5;
    g.gain.setValueAtTime(.25 + Math.random() ** 3 * 1.5, t); g.gain.exponentialRampToValueAtTime(.001, t + dura);
    lado.pan.value = Math.random() * 1.2 - .6;
    f.connect(banda).connect(g).connect(lado).connect(som.fogo);
    f.start(t, Math.random() * 6, dura + .02);
  }
  som.estalo = setTimeout(estalar, 60 + Math.random() ** 2 * 900);
}
// Sons da interface: corda curta dedilhada, no mesmo tom da trilha (ré). Só tocam com o som ligado e nunca nos atalhos de teclado.
const TONS = { // [notas em Hz, espaço entre elas em s, volume]
  abrir: [[293.7], 0, .5], fechar: [[220], 0, .38], avancar: [[293.7, 440], .07, .42], voltar: [[440, 293.7], .07, .36],
  lacre: [[293.7, 370, 440, 587.3], .045, .45], descoberta: [[440, 587.3, 880], .06, .4],
};
function soar(nome, sempre = false) { // sempre: toca mesmo com os sons da interface desligados (só a abertura usa)
  if (!sempre && !estado.somUi) return;
  if ( !som.ctx || som.ctx.state !== 'running' || (!sempre && teclado()) || document.hidden) return;
  const [notas, passo, vol] = TONS[nome], { ctx } = som;
  notas.forEach((hz, i) => {
    const t = ctx.currentTime + .005 + i * passo, g = ctx.createGain(), filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass'; filtro.frequency.setValueAtTime(hz * 6, t); filtro.frequency.exponentialRampToValueAtTime(hz * 1.5, t + .12); // o brilho apaga primeiro, como numa corda
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .2, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + (sempre ? .9 : .14));
    filtro.connect(g).connect(som.ui);
    for (const [tipo, mult, quanto] of [['triangle', 1, 1], ['sine', 2, .35]]) {
      const o = ctx.createOscillator(), m = ctx.createGain(); o.type = tipo; o.frequency.value = hz * mult; m.gain.value = quanto;
      o.connect(m).connect(filtro); o.start(t); o.stop(t + (sempre ? .95 : .16));
    }
  });
}
function tec(era) { // risco da régua passando: um clique seco de catraca; numa era, mais encorpado e um pouco mais grave
  if (!estado.somUi || !som.ctx || som.ctx.state !== 'running' || document.hidden) return;
  const { ctx } = som, t = ctx.currentTime + .002, f = ctx.createBufferSource(), banda = ctx.createBiquadFilter(), g = ctx.createGain();
  f.buffer = som.ruido; banda.type = 'bandpass'; banda.frequency.value = era ? 1800 : 3400; banda.Q.value = era ? 4 : 6;
  g.gain.setValueAtTime(era ? .5 : .28, t); g.gain.exponentialRampToValueAtTime(.001, t + (era ? .03 : .012));
  f.connect(banda).connect(g).connect(som.ui); f.start(t, Math.random() * 6, .04);
}
// Banjo em ré menor, sem pressa: às vezes uma nota, às vezes uma rolada de três, com silêncio no meio
const BANJO = [146.8, 174.6, 220, 261.6, 293.7, 349.2, 440, 523.3];
function notaDeBanjo(ctx, hz) { // Karplus-Strong feito uma vez: um sopro de ruído dando voltas num laço curto vira corda
  const taxa = ctx.sampleRate, n = Math.round(taxa * 2.4), buf = ctx.createBuffer(1, n, taxa), d = buf.getChannelData(0), laco = new Float32Array(Math.max(2, Math.round(taxa / hz - .5))); // o filtro de média atrasa meio passo: desconta aqui para afinar
  for (let i = 0; i < laco.length; i++) laco[i] = Math.random() * 2 - 1;
  let pos = 0, pico = 0;
  for (let i = 0; i < n; i++) {
    const j = pos % laco.length, k = (pos + 1) % laco.length, v = laco[j];
    laco[j] = (v + laco[k]) * .5 * .994; // a média apaga o brilho; o .994 encurta, como o couro do banjo
    d[i] = v; pico = Math.max(pico, Math.abs(v)); pos++;
  }
  for (let i = 0; i < n; i++) d[i] /= pico;
  buf.afina = hz * (laco.length + .5) / taxa; // o laço tem tamanho inteiro: o resto da afinação vem na velocidade de leitura
  return buf;
}
function corda(hz, t, forca) {
  const { ctx } = som, f = ctx.createBufferSource(), g = ctx.createGain();
  som.notas ||= {}; f.buffer = som.notas[hz] ||= notaDeBanjo(ctx, hz); f.playbackRate.value = f.buffer.afina;
  g.gain.value = forca * .22; f.connect(g).connect(som.cordas); f.start(t);
}
function dedilhar() {
  const { ctx } = som, t = ctx.currentTime + .05, base = Math.floor(Math.random() * 5), rolada = Math.random() < .4;
  if (rolada) [0, 2, 4].forEach((k, i) => corda(BANJO[Math.min(BANJO.length - 1, base + k)], t + i * .14, .5 - i * .08));
  else corda(BANJO[base + Math.floor(Math.random() * 3)], t, .45);
  som.dedilha = setTimeout(dedilhar, 2200 + Math.random() * 4200);
}
function cena() { // cada tela tem a sua mistura; a troca é lenta
  if (!som.ctx) return;
  const nome = reuniao ? (reuniao.fogo ? 'reuniao' : 'sinal') : !$('#abertura').hidden ? 'inicio' : vista === 'ceu' && !$('#artigo').open ? 'ceu' : 'leitura';
  if (nome === som.cena) return;
  som.cena = nome;
  for (const [camada, v] of Object.entries(CENAS[nome])) som[camada].gain.setTargetAtTime(v, som.ctx.currentTime, .9);
  clearInterval(som.acordeT);
  if (CENAS[nome].acorde) { let i = 0; som.acordeT = setInterval(() => { i = (i + 1) % ACORDES.length; som.vozes.forEach((v, k) => v.frequency.setTargetAtTime(ACORDES[i][k], som.ctx.currentTime, .5)); }, 8000); }
}
function acordar() { // o contexto de áudio vive enquanto um dos dois sons estiver ligado
  if ((estado.som || estado.somUi) && !som.ctx) montarSom();
  if (!som.ctx) return;
  clearTimeout(som.dorme);
  if (estado.som || estado.somUi) som.ctx.resume(); else som.dorme = setTimeout(() => som.ctx.suspend(), 700);
}
function tocar(sim) { // liga e desliga sem corte seco
  if (sim && !som.ctx) montarSom();
  if (!som.ctx) return;
  clearTimeout(som.estalo); clearTimeout(som.para); clearTimeout(som.dedilha);
  const t = som.ctx.currentTime, g = som.mestre.gain;
  g.cancelScheduledValues(t); g.setTargetAtTime(sim ? volume() : 0, t, sim ? .5 : .12);
  if (sim) { som.ctx.resume(); cena(); estalar(); som.dedilha = setTimeout(dedilhar, 1500); } else if (!estado.somUi) som.para = setTimeout(() => som.ctx.suspend(), 700);
}
function pintarSom() {
  document.querySelectorAll('[data-troca=som]').forEach((b) => b.setAttribute('aria-checked', !!estado.som));
  document.querySelectorAll('[data-troca=sons-ui]').forEach((b) => b.setAttribute('aria-checked', !!estado.somUi));
  document.querySelectorAll('.volume').forEach((v) => { v.value = estado.volume; v.style.setProperty('--v', v.value + '%'); v.hidden = !estado.som; });
  // o botão de som da reunião saiu: o som fica só no topo
}
const volume = () => estado.volume / 100; // o ambiente fica atrás da leitura
const alternarSom = () => { estado.som = !estado.som; salvar(); pintarSom(); tocar(estado.som); };
const alternarUi = () => { estado.somUi = !estado.somUi; salvar(); pintarSom(); acordar(); if (estado.somUi) setTimeout(() => soar('abrir'), 60); }; // ao ligar, uma amostra
if (window.AudioContext) {
  document.querySelectorAll('[data-troca=som], #som-reuniao').forEach((b) => { b.onclick = alternarSom; });
  document.querySelectorAll('[data-troca=sons-ui]').forEach((b) => { b.onclick = alternarUi; });
  document.querySelectorAll('.volume').forEach((v) => { v.oninput = () => {
    estado.volume = +v.value; salvar();
    document.querySelectorAll('.volume').forEach((o) => { o.value = v.value; o.style.setProperty('--v', v.value + '%'); });
    if (estado.som && som.ctx) som.mestre.gain.setTargetAtTime(volume(), som.ctx.currentTime, .08);
  }; });
  addEventListener('roda-completa', () => soar('descoberta'));
  addEventListener('hashchange', cena);
  new MutationObserver(cena).observe(ceu, { attributeFilter: ['class'] }); // começo e fim da reunião
  new MutationObserver(cena).observe($('#abertura'), { attributeFilter: ['hidden'] }); // a abertura só some no fim do mergulho, depois do hashchange
  document.addEventListener('visibilitychange', () => { if (estado.som && som.ctx) tocar(!document.hidden); else if (estado.somUi && som.ctx && !document.hidden) acordar(); }); // aba escondida fica em silêncio
  const primeiro = (ev) => { // começa no primeiro toque
    if (ev.target.closest?.('[data-troca=som], [data-troca=sons-ui], #som-reuniao')) return;
    if (navigator.userActivation && !navigator.userActivation.isActive) return; // Esc, por exemplo, não libera o áudio: espera o próximo gesto
    if (estado.som && !som.ctx) tocar(true); else if (estado.somUi) acordar();
    removeEventListener('pointerup', primeiro); removeEventListener('keydown', primeiro);
  };
  addEventListener('pointerup', primeiro); addEventListener('keydown', primeiro);
  pintarSom();
  // Quando cada som toca
  let proximo = null; // a primeira leitura troca o som de abrir pelo de descoberta
  addEventListener('descoberta', () => { proximo = 'descoberta'; setTimeout(() => { proximo = null; }, 400); }); // só vale se a gaveta abrir agora
  const janelas = ['#nivel', '#fontes', '#busca', '#artigo'].map((s) => $(s));
  janelas.forEach((j) => new MutationObserver(() => { soar(j.open ? (j.id === 'artigo' && proximo) || 'abrir' : 'fechar'); if (j.open) proximo = null; }).observe(j, { attributeFilter: ['open'] }));
  $('#ajustes')?.addEventListener('toggle', (ev) => soar(ev.newState === 'open' ? 'abrir' : 'fechar'));
  $('#f-proximo').addEventListener('click', () => { proximo = null; if ($('#artigo').open) soar('avancar'); });
  $('#f-anterior').addEventListener('click', () => { if ($('#artigo').open) soar('voltar'); });
  let risco = null, ultimoTec = 0; // a régua faz tec-tec a cada risco que o cursor cruza
  $('#era').addEventListener('input', (ev) => {
    const n = riscos.length - 1, k = Math.round(ev.target.value / ev.target.max * n), agora = performance.now();
    if (risco !== null && k !== risco && agora - ultimoTec > 18) { const porEra = n / Math.max(1, mapa.length - 1); tec(Math.abs(k % porEra) < .5); ultimoTec = agora; }
    risco = k;
  });
  $('#era').addEventListener('change', () => { risco = null; });
  const romperOriginal = rompidos.add.bind(rompidos);
  rompidos.add = (k) => { if (!rompidos.has(k)) soar('lacre'); return romperOriginal(k); };
} else $('#aj-som').parentElement.hidden = true; // sem áudio no navegador, a seção some

// Abertura: ao clicar em "Abrir o arquivo", o espaço se abre. Um grave fundo que incha, um sopro que sobe como uma decolagem
// e estrelas piscando lá em cima, com eco longo. Uns 4 segundos. Toca uma vez, mesmo com os sons desligados
function decolar() {
  const { ctx } = som, t = ctx.currentTime + .02, saida = ctx.createGain();
  saida.gain.value = .9; saida.connect(som.ui);
  const eco = ctx.createDelay(1), volta = ctx.createGain(), escuro = ctx.createBiquadFilter();
  eco.delayTime.value = .38; volta.gain.value = .45; escuro.type = 'lowpass'; escuro.frequency.value = 2400;
  eco.connect(escuro).connect(volta).connect(eco); eco.connect(saida);
  // o grave: duas senoides quase iguais, batendo devagar
  [[55, 0], [55.6, 0], [110, .25]].forEach(([hz, mais]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 - mais * .3, t + 1.2); g.gain.exponentialRampToValueAtTime(.0005, t + 4);
    o.connect(g).connect(saida); o.start(t); o.stop(t + 4.1);
  });
  // o sopro: ruído num filtro que sobe
  const n = ctx.createBufferSource(), banda = ctx.createBiquadFilter(), gs = ctx.createGain();
  n.buffer = som.ruido; banda.type = 'bandpass'; banda.Q.value = 1.4;
  banda.frequency.setValueAtTime(160, t); banda.frequency.exponentialRampToValueAtTime(2600, t + 1.6);
  gs.gain.setValueAtTime(0, t); gs.gain.linearRampToValueAtTime(.22, t + 1.1); gs.gain.exponentialRampToValueAtTime(.0005, t + 2.4);
  n.connect(banda).connect(gs).connect(saida); n.start(t, Math.random() * 4, 2.6);
  // as estrelas: notas finas e agudas, em lugares diferentes do estéreo, indo para o eco
  [[1760, -.5, 1.2], [2349.3, .5, 1.75]].forEach(([hz, lado, quando]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), at = t + quando;
    o.frequency.value = hz; p.pan.value = lado;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.06, at + .01); g.gain.exponentialRampToValueAtTime(.0005, at + 1.1);
    o.connect(g).connect(p); p.connect(saida); p.connect(eco); o.start(at); o.stop(at + 1.2);
  });
  setTimeout(() => saida.disconnect(), 7000);
}
document.querySelector('.abrir')?.addEventListener('click', () => {
  if (!window.AudioContext || document.hidden) return;
  if (!som.ctx) montarSom();
  som.ctx.resume().then(() => { decolar(); if (!estado.som && !estado.somUi) setTimeout(acordar, 7000); });
});
