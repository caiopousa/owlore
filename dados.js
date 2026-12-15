// Gerado a partir do ideas.md por: node prototipo/build.js
const DADOS = {
 "title": "A Última Fogueira",
 "eras": [
  {
   "n": 1,
   "name": "O Sinal",
   "when": "antes da chegada",
   "nivel": 0
  },
  {
   "n": 2,
   "name": "A Chegada",
   "when": "~281 mil anos atrás",
   "nivel": 0
  },
  {
   "n": 3,
   "name": "A Colonização",
   "when": "Nomai",
   "nivel": 0
  },
  {
   "n": 4,
   "name": "O Projeto Gêmeo Cinzento",
   "when": "Nomai",
   "nivel": 1
  },
  {
   "n": 5,
   "name": "O Fim dos Nomai",
   "when": "Nomai",
   "nivel": 1
  },
  {
   "n": 6,
   "name": "Os Hearthianos",
   "when": "presente",
   "nivel": 0
  },
  {
   "n": 7,
   "name": "O Último Loop",
   "when": "os últimos 22 minutos",
   "nivel": 1
  }
 ],
 "docs": [
  {
   "id": "d12",
   "era": 1,
   "title": "Quem ouviu primeiro",
   "summary": "Outro povo encontrou o Olho antes dos Nomai, teve medo e calou o sinal (expansão)",
   "found": 15,
   "nivel": 3,
   "kind": "Fotografia",
   "note": "Estavam aqui antes de todos.",
   "slot": "[VERSO DA FOTO: quem, onde, quando]"
  },
  {
   "id": "d17",
   "era": 1,
   "title": "O mundo feliz",
   "summary": "O povo do Estranho troca a vida real por um sonho com a casa que destruiu (expansão)",
   "found": 16,
   "nivel": 3,
   "kind": "Fotografia",
   "note": "Ninguém acordou.",
   "slot": "[VERSO DA FOTO: quem, onde, quando]"
  },
  {
   "id": "d18",
   "era": 1,
   "title": "Um instante de sinal",
   "summary": "O Prisioneiro desliga o bloqueio por um momento; é esse sinal que os Nomai ouvem (expansão)",
   "found": 17,
   "nivel": 3,
   "kind": "Registro de missão",
   "note": "Durou um instante. Bastou."
  },
  {
   "id": "d1",
   "era": 1,
   "title": "Um sinal mais antigo que o universo",
   "summary": "A nave Nomai detecta o sinal do Olho e decide segui-lo",
   "found": 12,
   "nivel": 1,
   "kind": "Transcrição",
   "note": "Comece por aqui. Tudo o que vem depois puxa este fio.",
   "slot": "[TRANSCRIÇÃO: falas numeradas, uma por autor]"
  },
  {
   "id": "d2",
   "era": 2,
   "title": "Pouso forçado",
   "summary": "A Vessel salta até o sistema e fica presa em Dark Bramble",
   "found": 13,
   "nivel": 0,
   "kind": "Diário de campo",
   "note": "Ninguém planejou parar aqui.",
   "slot": "[ENTRADA DO DIÁRIO: data, local e observações]"
  },
  {
   "id": "d3",
   "era": 2,
   "title": "Cápsulas de fuga",
   "summary": "As cápsulas se espalham pelo sistema; uma se perde em Dark Bramble",
   "found": 7,
   "nivel": 0,
   "kind": "Mapa",
   "note": "Contar quantas saíram e quantas chegaram.",
   "slot": "[LEGENDA DO MAPA]"
  },
  {
   "id": "d4",
   "era": 3,
   "title": "A Cidade Suspensa",
   "summary": "Vida e estudos em Brittle Hollow",
   "found": 4,
   "nivel": 0,
   "kind": "Fotografia",
   "note": "Quem constrói assim pretende ficar.",
   "slot": "[VERSO DA FOTO: quem, onde, quando]"
  },
  {
   "id": "d13",
   "era": 3,
   "title": "Portais",
   "summary": "Os portais Nomai entregam o viajante um instante antes da partida",
   "found": 6,
   "nivel": 1,
   "kind": "Diário de campo",
   "note": "Conferir os relógios dos dois lados.",
   "slot": "[ENTRADA DO DIÁRIO: data, local e observações]"
  },
  {
   "id": "d14",
   "era": 3,
   "title": "A lua que foge",
   "summary": "A Lua Quântica muda de lugar quando ninguém olha; os Nomai peregrinavam até ela",
   "found": 8,
   "nivel": 1,
   "kind": "Mapa",
   "note": "Não tirar os olhos dela.",
   "slot": "[LEGENDA DO MAPA]"
  },
  {
   "id": "d5",
   "era": 3,
   "title": "O Canhão de Sonda Orbital",
   "summary": "Sondas lançadas em direções aleatórias em busca do Olho",
   "found": 5,
   "nivel": 1,
   "kind": "Recorte de jornal",
   "note": "Aleatório de propósito? Conferir.",
   "slot": "[TEXTO DA NOTÍCIA]"
  },
  {
   "id": "d6",
   "era": 4,
   "title": "A Estação Solar falha",
   "summary": "Tentativa de provocar uma supernova; a estação dispara e o sol mal reage",
   "found": 9,
   "nivel": 1,
   "kind": "Diário de campo",
   "note": "A conta fechava. A idade, não.",
   "slot": "[ENTRADA DO DIÁRIO: data, local e observações]"
  },
  {
   "id": "d7",
   "era": 4,
   "title": "Projeto Gêmeo Cinzento",
   "summary": "Envia memórias 22 minutos para o passado; nunca foi ativado enquanto os Nomai viviam",
   "found": 10,
   "nivel": 1,
   "kind": "Transcrição",
   "note": "Se não ligaram em vida, quem ligou?",
   "slot": "[TRANSCRIÇÃO: falas numeradas, uma por autor]"
  },
  {
   "id": "d8",
   "era": 5,
   "title": "O Xereta",
   "summary": "O cometa libera matéria fantasma e os Nomai morrem",
   "found": 11,
   "nivel": 1,
   "kind": "Recorte de jornal",
   "note": "Achar a data exata. Ela muda o resto da pasta.",
   "slot": "[TEXTO DA NOTÍCIA]"
  },
  {
   "id": "d9",
   "era": 5,
   "title": "Solanum na Lua Quântica",
   "summary": "A sobrevivente no Sexto Local",
   "found": 14,
   "nivel": 2,
   "kind": "Fotografia",
   "note": "Reler antes de arquivar como encerrado.",
   "slot": "[VERSO DA FOTO: quem, onde, quando]"
  },
  {
   "id": "d10",
   "era": 6,
   "title": "Fundação da Outer Wilds Ventures",
   "summary": "Os Hearthianos, Feldspar, Hornfels e o primeiro voo",
   "found": 1,
   "nivel": 0,
   "kind": "Recorte de jornal",
   "note": "Esta parte da história é nossa.",
   "slot": "[TEXTO DA NOTÍCIA]"
  },
  {
   "id": "d15",
   "era": 6,
   "title": "Os viajantes",
   "summary": "Esker, Chert, Riebeck, Gabbro e Feldspar, cada um com seu instrumento",
   "found": 3,
   "nivel": 0,
   "kind": "Transcrição",
   "note": "Ouvir todos ao mesmo tempo.",
   "slot": "[TRANSCRIÇÃO: falas numeradas, uma por autor]"
  },
  {
   "id": "d11",
   "era": 7,
   "title": "Supernova",
   "summary": "O sol morre de velhice, a estátua se conecta com você e o loop começa",
   "found": 2,
   "nivel": 1,
   "kind": "Diário de campo",
   "note": "Se você já leu isto antes, anote a hora.",
   "slot": "[ENTRADA DO DIÁRIO: data, local e observações]"
  },
  {
   "id": "d19",
   "era": 7,
   "title": "A sombra na frente do sol",
   "summary": "O Estranho é descoberto e o Prisioneiro enfim sabe que alguém ouviu (expansão)",
   "found": 18,
   "nivel": 3,
   "kind": "Diário de campo",
   "note": "Olhar para o sol na hora certa.",
   "slot": "[ENTRADA DO DIÁRIO: data, local e observações]"
  },
  {
   "id": "d16",
   "era": 7,
   "title": "Em volta do fogo",
   "summary": "O núcleo chega à Vessel, a nave chega ao Olho e um universo novo começa",
   "found": 19,
   "nivel": 2,
   "kind": "Transcrição",
   "note": "Guardar por último.",
   "slot": "[TRANSCRIÇÃO: falas numeradas, uma por autor]"
  }
 ],
 "rels": [
  {
   "a": "d1",
   "b": "d2",
   "type": "causa"
  },
  {
   "a": "d2",
   "b": "d3",
   "type": "causa"
  },
  {
   "a": "d3",
   "b": "d4",
   "type": "causa"
  },
  {
   "a": "d3",
   "b": "d5",
   "type": "causa"
  },
  {
   "a": "d6",
   "b": "d7",
   "type": "causa"
  },
  {
   "a": "d7",
   "b": "d11",
   "type": "causa"
  },
  {
   "a": "d8",
   "b": "d9",
   "type": "causa"
  },
  {
   "a": "d8",
   "b": "d4",
   "type": "causa"
  },
  {
   "a": "d12",
   "b": "d17",
   "type": "causa"
  },
  {
   "a": "d12",
   "b": "d18",
   "type": "causa"
  },
  {
   "a": "d18",
   "b": "d1",
   "type": "causa"
  },
  {
   "a": "d13",
   "b": "d7",
   "type": "causa"
  },
  {
   "a": "d2",
   "b": "d16",
   "type": "causa"
  },
  {
   "a": "d7",
   "b": "d16",
   "type": "causa"
  },
  {
   "a": "d4",
   "b": "d5",
   "type": "lugar"
  },
  {
   "a": "d14",
   "b": "d9",
   "type": "lugar"
  },
  {
   "a": "d17",
   "b": "d19",
   "type": "lugar"
  },
  {
   "a": "d10",
   "b": "d11",
   "type": "personagem"
  },
  {
   "a": "d10",
   "b": "d15",
   "type": "personagem"
  },
  {
   "a": "d18",
   "b": "d19",
   "type": "personagem"
  },
  {
   "a": "d19",
   "b": "d16",
   "type": "personagem"
  },
  {
   "a": "d5",
   "b": "d1",
   "type": "misterio"
  },
  {
   "a": "d9",
   "b": "d1",
   "type": "misterio"
  },
  {
   "a": "d11",
   "b": "d1",
   "type": "misterio"
  },
  {
   "a": "d14",
   "b": "d1",
   "type": "misterio"
  }
 ],
 "start": [
  "d10",
  "d11"
 ]
};
