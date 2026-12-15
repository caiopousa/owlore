// Idioma: português (padrão) ou inglês. Segue o navegador até a pessoa escolher no topo.
// Textos longos ficam em textos.js / textos-en.js. Aqui ficam só os da interface: t('texto em português') devolve a versão em inglês.
// {0}, {1}... dentro do texto são trocados pelos valores passados: t('Mudar para “{0}”?', nome).
const LINGUA = (() => {
  try { const l = JSON.parse(localStorage.getItem('dossie-kiwi-wiki') || '{}').lingua; if (l) return l; } catch (e) {}
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
})();
document.documentElement.lang = LINGUA === 'en' ? 'en' : 'pt-BR';

const UI_EN = {
  // topo, abertura e rodapé
  'A Última Fogueira': 'The Last Campfire', 'A Última Fogueira, início': 'The Last Campfire, home',
  'Alguém deixou uma história acesa.': 'Someone left a story burning.',
  'Uma antena na Terra captou a história de um povo que não existe mais. Íris traduziu. Téo duvidou de cada linha. Este é o arquivo dos dois.': 'An antenna on Earth picked up the story of a people who no longer exist. Íris translated it. Téo doubted every line. This is their archive.',
  'Abrir o arquivo': 'Open the archive', 'Continuar: {0}': 'Continue: {0}',
  'Wiki de fã. Antes de abrir, você escolhe até onde quer saber. Íris, Téo e o sinal na Terra são invenção nossa.': 'A fan wiki. Before opening it, you choose how much you want to know. Íris, Téo and the signal on Earth are our invention.',
  'Sobre e fontes': 'About and sources', 'Projeto de fã, não oficial.': 'Unofficial fan project.',
  'Uma wiki de fã em artigos curtos e conectados, com nível de spoiler, contada por quem recebeu o sinal.': 'A fan wiki in short, connected articles, with spoiler levels, told by those who received the signal.',
  'Céu': 'Sky', 'História': 'Story', 'Guia': 'Guide', 'Vistas': 'Views', 'Buscar': 'Search',
  'Som': 'Sound', 'Som ambiente': 'Ambient sound', 'Sons da interface': 'Interface sounds', 'Volume do som ambiente': 'Ambient sound volume',
  'Modo escuro': 'Dark mode', 'Modo claro': 'Light mode', 'Tela e som': 'Display and sound', 'Ligar o som': 'Turn sound on', 'Desligar o som': 'Turn sound off',
  'Idioma': 'Language', 'Ajustes': 'Settings', 'Tela': 'Display', 'English': 'English', 'Português': 'Português',
  // céu
  '{0} novo artigo no céu': '{0} new article in the sky', '{0} novos artigos no céu': '{0} new articles in the sky',
  'Voltar ao mapa': 'Back to the map', 'Formas: as eras': 'Shapes: the eras', 'Artigos': 'Articles', 'Linhas': 'Lines',
  'Mapa dos artigos': 'Article map', 'Legenda': 'Legend', 'Controles do mapa': 'Map controls', 'Reunir todos': 'Gather everyone',
  'Aproximar': 'Zoom in', 'Afastar': 'Zoom out', 'Ver tudo': 'Show all', 'Mostrar até': 'Show up to',
  'Causa e efeito': 'Cause and effect', 'Mesmo lugar': 'Same place', 'Mesmo personagem': 'Same character', 'Mistério': 'Mystery',
  'Mostrando {0}. Voltar ao mapa completo': 'Showing {0}. Back to the full map',
  // história
  'A história em 1 minuto': 'The story in 1 minute', 'Passo a passo': 'Step by step', 'Era lacrada': 'Sealed era',
  'Todos em volta do fogo.': 'Everyone around the fire.', 'Você leu tudo até aqui.': 'You have read everything so far.',
  'O resto espera você jogar.': 'The rest is waiting for you to play.', 'O resto espera você chegar ao final.': 'The rest is waiting for you to reach the ending.',
  'O jogo base está inteiro aqui.': 'The whole base game is here.', 'Não sobrou nada lacrado.': 'Nothing is left sealed.',
  // guia
  'Quem é quem, e onde fica': 'Who is who, and where', 'Cards': 'Cards', 'Lista': 'List', 'Visão do guia': 'Guide view',
  'Lugares': 'Places', 'Lugar': 'Place', 'Povos': 'Peoples', 'Povo': 'People', 'Personagens': 'Characters', 'Personagem': 'Character',
  'Teorias de fãs': 'Fan theories', 'Teoria': 'Theory', 'Ideias de quem joga, com o que pesa a favor e contra. Nada aqui é fato do jogo.': 'Ideas from players, with what weighs for and against. Nothing here is fact from the game.',
  'Ainda há mais para descobrir aqui': 'There is more to discover here',
  // artigo e ficha
  'Compartilhar': 'Share', 'Link copiado': 'Link copied', 'Não deu para copiar': 'Could not copy',
  'Caminho': 'Path', 'Fechar': 'Close', 'Voltar': 'Back', 'Ver em tela cheia': 'View full screen', 'Tela cheia': 'Full screen', 'Voltar ao painel': 'Back to the panel', 'Painel': 'Panel',
  'Detalhes': 'Details', 'Abrir só este': 'Open just this one', 'Mudar meu nível': 'Change my level', 'Ver no céu': 'See in the sky',
  'Primeiro palpite': 'First guess', 'Na margem': 'In the margin', 'Anotações': 'Notes', 'Como descobrimos': 'How we found out', 'Como aconteceu': 'How it happened',
  'Por quê?': 'Why?', 'Próximo: ': 'Next: ', 'Anterior: ': 'Previous: ', 'Sinal {0}': 'Signal {0}', 'Não lido': 'Unread', 'Lido': 'Read', 'Ordem dos artigos': 'Article order',
  'Lacrado': 'Sealed', 'Sinal lacrado': 'Sealed signal', 'Ficha lacrada': 'Sealed entry', 'Continue por aqui': 'Keep going',
  'Levou a': 'Led to', 'Veio de': 'Came from', 'Quem e onde': 'Who and where', 'Fala sobre': 'About', 'Aparece em': 'Appears in', 'Ligado a': 'Linked to',
  'Fim. Ver o céu': 'The end. See the sky', 'Fim. Ver a história': 'The end. See the story', 'Fim. Ver o guia': 'The end. See the guide',
  'Lacrado. Nível: {0}. Toque para ler.': 'Sealed. Level: {0}. Tap to read.',
  '{0} conta coisas que você ainda pode descobrir jogando.': '{0} tells things you can still discover by playing.', 'Esta ficha': 'This entry', 'Este artigo': 'This article',
  'É para quem está em “{0}”. O seu nível é “{1}”.': 'It is for those at “{0}”. Your level is “{1}”.',
  'Fonte: ': 'Source: ', '. Texto resumido por nós.': '. Summary written by us.',
  'a conversa original conta mais do que o seu nível. O link aparece em “{0}”.': 'the original discussion tells more than your level allows. The link appears at “{0}”.',
  'Outros links aparecem no nível “{0}”.': 'Other links appear at the “{0}” level.', 'Eles contam o final, então os links só aparecem no nível “{0}”.': 'They tell the ending, so the links only appear at the “{0}” level.',
  'Mostrar {0} passos escondidos': 'Show {0} hidden steps',
  // nível de spoiler
  'Nível de spoiler: ': 'Spoiler level: ', 'Até onde você foi no jogo?': 'How far have you gotten in the game?',
  'O que passar daí não aparece no mapa, na história nem no guia. Dentro de um artigo, um trecho assim fica lacrado e só abre se você confirmar.': 'Anything beyond that does not appear on the map, in the story or in the guide. Inside an article, a passage like that stays sealed and only opens if you confirm.',
  'Do zero': 'From scratch', 'Nunca joguei ou acabei de decolar.': 'Never played, or just launched.',
  'No meio': 'Halfway', 'Já explorei bastante, mas não terminei.': 'I have explored a lot, but not finished.',
  'Vi o final': 'Saw the ending', 'Terminei o jogo base.': 'I finished the base game.',
  'Vi tudo': 'Saw everything', 'Terminei também a expansão.': 'I also finished the expansion.',
  'Mudar para “{0}”?': 'Switch to “{0}”?', 'Mudar e ver spoilers': 'Switch and see spoilers',
  'Isso abre {0} spoilers do que você ainda pode descobrir jogando. Dá para baixar o nível depois, mas não para desler.': 'This opens {0} spoilers of what you can still discover by playing. You can lower the level later, but you cannot unread.',
  '{0}, com': '{0}, with', ' e ': ' and ', 'artigo': 'article', 'artigos': 'articles', 'ficha': 'entry', 'fichas': 'entries',
  'Abrir este trecho?': 'Open this passage?', 'Abrir e ver spoiler': 'Open and see the spoiler', 'Deixar lacrado': 'Keep it sealed',
  'Ele é para quem está em “{0}” e pode estragar uma descoberta. Só este trecho abre. O seu nível continua o mesmo.': 'It is for those at “{0}” and may spoil a discovery. Only this passage opens. Your level stays the same.',
  // busca
  'Buscar na wiki': 'Search the wiki', 'Filtrar por tipo': 'Filter by type', 'Resultados': 'Results', 'Limpar': 'Clear', 'Relacionados': 'Related',
  'a': 'to', 'escolher': 'choose', 'abrir': 'open', 'fechar': 'close', 'Artigo': 'Article', 'Sugestões': 'Suggestions', 'Tudo': 'All',
  'A busca só mostra o que cabe no seu nível': 'Search only shows what fits your level',
  'Detalhe: ': 'Detail: ', 'resultado': 'result', 'resultados': 'results', 'teoria': 'theory',
  'Nada com “{0}”. Você quis dizer:': 'Nothing for “{0}”. Did you mean:', 'Nada com “{0}”. Tente uma palavra só, ou o nome em inglês.': 'Nothing for “{0}”. Try a single word.',
  'Nada em {0}. Há resultados em outros tipos.': 'Nothing in {0}. There are results in other types.',
  // sobre e fontes
  'Projeto de fã, sem vínculo com quem criou ou publicou Outer Wilds. O jogo, os nomes e a história pertencem aos seus donos. Tudo começou com anotações à mão, que resumiam o jogo em três palavras: curiosidade, fascínio e medo.': 'A fan project, with no ties to the creators or publishers of Outer Wilds. The game, the names and the story belong to their owners. It all started with handwritten notes that summed up the game in three words: curiosity, fascination and fear.',
  'Fatos': 'Facts', 'Vêm da': 'They come from the', ', escrita por fãs em': ', written by fans under', '. Aqui viram resumos com palavras nossas.': '. Here they become summaries in our own words.',
  'Páginas em inglês, sem filtro de spoiler.': 'English pages, with no spoiler filter.', 'Conversas no Reddit': 'Reddit discussions',
  'Resumos de fãs, para comparar e ler mais. Se discordam da wiki, vale a wiki.': 'Fan summaries, to compare and read more. If they disagree with the wiki, the wiki wins.',
  'Invenção e leitura nossa': 'Our invention and reading',
  'Íris, Téo, os palpites e o sinal na Terra foram inventados. Alguns porquês são interpretação do que o jogo mostra.': 'Íris, Téo, the guesses and the signal on Earth are invented. Some of the whys are our reading of what the game shows.',
  'Imagens: Outer Wilds, Mobius Digital. Usadas só para ilustrar as fichas.': 'Images: Outer Wilds, Mobius Digital. Used only to illustrate the entries.',
  'Atualizado em': 'Updated on', 'Nível: {0}': 'Level: {0}', '{0} de {1} lidos': '{0} of {1} read', '(abre em outra aba)': '(opens in a new tab)',
};

function t(s, ...v) {
  const r = (LINGUA === 'en' && UI_EN[s] !== undefined) ? UI_EN[s] : s;
  return v.length ? r.replace(/\{(\d)\}/g, (_, i) => v[i]) : r;
}

// Troca os textos fixos do index.html (texto e atributos) antes do app começar.
function traduzirPagina(raiz = document.body) {
  if (LINGUA !== 'en') return;
  const anda = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n; (n = anda.nextNode());) {
    const s = n.nodeValue.trim();
    if (s && UI_EN[s] !== undefined) n.nodeValue = n.nodeValue.replace(s, UI_EN[s]);
  }
  raiz.querySelectorAll('[aria-label], [data-dica], [placeholder], [title], [alt]').forEach((e) => {
    for (const a of ['aria-label', 'data-dica', 'placeholder', 'title']) { const v = e.getAttribute(a); if (v && UI_EN[v] !== undefined) e.setAttribute(a, UI_EN[v]); }
  });
  const d = document.querySelector('meta[name="description"]'); if (d && UI_EN[d.content]) d.content = UI_EN[d.content];
  document.title = t(document.title);
}

// Seletor de idioma: dois botões de rádio. Escolher salva e recarrega (os textos entram no carregamento).
addEventListener('DOMContentLoaded', () => {
  const opcoes = [...document.querySelectorAll('[data-lingua]')];
  const marcar = () => opcoes.forEach((b) => { const sim = b.dataset.lingua === LINGUA; b.setAttribute('aria-checked', sim); b.tabIndex = sim ? 0 : -1; });
  const escolher = (l) => {
    if (l === LINGUA) return;
    const s = JSON.parse(localStorage.getItem('dossie-kiwi-wiki') || '{}'); s.lingua = l;
    localStorage.setItem('dossie-kiwi-wiki', JSON.stringify(s)); location.reload();
  };
  opcoes.forEach((b, i) => {
    b.onclick = () => escolher(b.dataset.lingua);
    b.onkeydown = (ev) => { // setas trocam a opção, como em qualquer grupo de rádio
      const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!passo) return; ev.preventDefault();
      const prox = opcoes[(i + passo + opcoes.length) % opcoes.length]; prox.focus(); escolher(prox.dataset.lingua);
    };
  });
  marcar();
});
