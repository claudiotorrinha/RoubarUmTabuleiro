// CONFIG · aspeto dos familiares (guardiões).
// PLACEHOLDERS: ainda falta o aspeto real (ver "A preencher" no prompt-jogo-sobrinhos.md).
// Cores em hex; hair: 'curto' | 'comprido' | 'apanhado' | 'careca' | 'grisalho'.

// Modelos: pack CUTES (Poly Pizza). `recolor` troca células da textura-paleta (8 colunas × 4 linhas):
//   cabelo/pele/roupa de cada modelo estão anotados abaixo; `top` = só a parte de cima da cabeça (careca).
//   Paleta útil: [0,0] preto · [2,0] cinzento-escuro · [3,0] cinzento-claro · [4,0] branco · [5,1] pele
//   [7,1] castanho-escuro · [0,2] verde · [1,2] azul-petróleo · [4,2] laranja · [5,2] rosa · [6,2] vermelho · [7,2] magenta
// heightMult < 1 = mais baixo. Os campos antigos (hair, shirt…) servem de recurso se o modelo não carregar.
const F = 'people/generic-female.glb';   // cabelo [7,0], camisola [1,2], sapatos [1,0]

export const family = {
  bisavo: { name: 'Bisavó', heightMult: 0.86, skin: '#f1c9a5', hair: 'apanhado', hairColor: '#7a7a7a', shirt: '#9b2c5e', pants: '#3b3b4f',
    model: { file: F, recolor: [{ from: [3, 1], to: [5, 1] }, { from: [7, 0], to: [3, 0] }, { from: [1, 2], to: [7, 2] }] } },
  avo: { name: 'Avó', skin: '#f0c19c', hair: 'curto', hairColor: '#1e1e1e', shirt: '#d9534f', pants: '#4a4a6a', glasses: true, apron: '#ffffff',
    model: { file: F, glasses: true, apron: '#ffffff', recolor: [{ from: [3, 1], to: [5, 1] }, { from: [7, 0], to: [0, 0] }, { from: [1, 2], to: [6, 2] }] } },
  avoTorrinha: { name: 'Avô Torrinha', skin: '#e8b48e', hair: 'grisalho', hairColor: '#bdbdbd', shirt: '#4f7cac', pants: '#5a4632',
    // Retail Worker: cabelo [6,0], camisa [0,2], colete [6,1]
    model: { file: 'people/retail-worker.glb', recolor: [{ from: [3, 1], to: [5, 1] }, { from: [6, 0], to: [5, 1], top: true }, { from: [6, 0], to: [3, 0] }, { from: [0, 2], to: [1, 2] }] } },
  avoBatista: { name: 'Avô Batista', heightMult: 0.88, skin: '#d9a07a', hair: 'curto', hairColor: '#9e9e9e', shirt: '#e0a030', pants: '#3d5a80', helmet: '#ffcc00',
    // Food Worker: cabelo [0,1], roupa e boné [0,0] (os olhos também são [0,0], mas noutra malha, "Cube001").
    // O boné (malha "Cube003", osso Head) fica amarelo [2,3] = boné de obra. Sem capacete de caixas: o
    // boné já ocupa a cabeça e o capacete ficava enorme a flutuar por cima ("placa na cabeça").
    model: { file: 'people/food-worker.glb', recolor: [{ from: [3, 1], to: [5, 1] }, { from: [0, 1], to: [3, 0] }, { from: [0, 0], to: [4, 2], bone: 'Body' }, { from: [0, 0], to: [2, 3], bone: 'Head', mesh: 'Cube003' }] } },
  mae: { name: 'Mãe', skin: '#f2c6a0', hair: 'comprido', hairColor: '#5a3825', shirt: '#e86fa0', pants: '#2f4858',
    model: { file: F, recolor: [{ from: [3, 1], to: [5, 1] }, { from: [7, 0], to: [7, 1] }, { from: [1, 2], to: [5, 2] }] } },
  pai: { name: 'Pai', skin: '#e3b088', hair: 'curto', hairColor: '#3a2a1e', shirt: '#2f9e6e', pants: '#2b2d42', beard: true,
    // Citizen 1: pele e cabelo partilham [6,0] (o cabelo é a parte de cima), camisola [4,2]
    model: { file: 'people/citizen-1.glb', beard: '#3a2a1e', recolor: [{ from: [6, 0], to: [7, 1], top: true }, { from: [6, 0], to: [5, 1] }, { from: [4, 2], to: [0, 2] }] } },
  tio: { name: 'Tio', skin: '#e6ae86', hair: 'careca', hairColor: '#1e1e1e', shirt: '#222831', pants: '#393e46', beard: true, glasses: true,
    // Crypto Bro (já tem óculos): cabelo [6,0]; careca em cima
    model: { file: 'people/crypto-bro.glb', beard: '#1e1e1e', recolor: [{ from: [3, 1], to: [5, 1] }, { from: [6, 0], to: [5, 1], top: true }, { from: [6, 0], to: [0, 0] }] } },
};

/** Ficheiros dos modelos dos familiares (carregam no arranque). */
export const familyModelFiles = [...new Set(Object.values(family).map((f) => f.model?.file).filter(Boolean))];
