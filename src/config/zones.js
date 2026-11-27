// CONFIG · as 8 zonas, da mais fácil à mais difícil.
// minSpeed: velocidade recomendada. Não há portões: qualquer zona pode ser visitada,
//           mas o guardião corre como um jogador com esta velocidade (× chaseFactor),
//           por isso quem tem menos é apanhado depressa.
// chaseFactor: afinado com tools/balance/chase-test.js (DT-21) para que, com a velocidade
//           recomendada, ovos P/M dos ninhos perto da entrada escapem e G seja arriscado.
// incomeMult: multiplicador de rendimento dos animais desta zona (×1,8 de zona para zona).
// minSpeed e incomeMult afinados com tools/balance/ (DT-21): fim do jogo em ~5 h.
// animals: por raridade, vários animais cada (o ovo dessa raridade dá um deles ao calhas);
//          secret: o animal secreto da zona (só em eventos).
// eggColors: [base, padrão] dos ovos da zona.
// implemented: false -> zona aparece no mapa mas com placa "Em breve".

export const zones = [
  {
    id: 'tobias', name: 'O Ninho do Tobias', short: 'Tobias', icon: '🐱',
    minSpeed: 0, chaseFactor: 1.0, incomeMult: 1, floor: '#c79a6b', wall: '#f3e6cf', floorPattern: 'planks',
    eggColors: ['#f7ecd9', '#7a5235'], guardian: 'tobias',
    phrases: ['Miaaau! 😾', 'Miau?!', 'Ffff! 😼'],
    animals: {
      comum: ['gatinhoRonrom', 'ratinhoQueijeiro', 'coelhoCenoura', 'pintainhoPiuPiu', 'peixeCubinho'],
      raro: ['hamsterBochechas', 'peixinhoDourado', 'periquitoTagarela', 'beagleFarejador', 'peixeDouradoAzul'],
      epico: ['corgiRabicho', 'bettaVaidoso', 'tetraNeon', 'grammaReal', 'peixeMandarim'],
      lendario: ['shibaSorridente', 'koiDaSorte', 'palhacoZebra'],
      mitico: ['huskyNeve'],
    },
    secret: 'tobiasCosmico',
    implemented: true,
  },
  {
    id: 'bisavo', name: 'A Sala de Costura da Bisavó', short: 'Bisavó', icon: '🧵',
    minSpeed: 18, chaseFactor: 1.1, incomeMult: 1.8, floor: '#8c6a56', wall: '#e9d8e4', floorPattern: 'planks',
    eggColors: ['#f3d6e4', '#9b4f7a'], guardian: 'bisavo',
    phrases: ['Ai, menino, isso não é teu!'],
    animals: {
      comum: ['bichoDaSeda', 'formigaCostureira', 'libelinhaLinhas', 'melroCantor'],
      raro: ['borboletaBordada', 'aranhaTecedeira', 'tartarugaNovelo'],
      epico: ['ovelhaLanzuda', 'ouricoAlfineteiro'],
      lendario: ['alpacaFofinha'],
      mitico: ['reiAlpaca'],
    },
    secret: 'corujaDosDiarios',
    implemented: true,
  },
  {
    id: 'avo', name: 'A Cozinha da Avó', short: 'Avó', icon: '🍰',
    minSpeed: 32, chaseFactor: 1.1, incomeMult: 3.2, floor: '#d9d2c5', wall: '#fff2cc', floorPattern: 'checker',
    eggColors: ['#fff1c1', '#e07a5f'], guardian: 'avo',
    phrases: ['Queres comer mais qualquer coisa?', 'Anda cá dar um beijinho à avó!'],
    animals: {
      comum: ['galinhaPedres', 'patoQuaQua', 'abelhaDocinha'],
      raro: ['porquinhoGuloso', 'cabraCabrita', 'vespaZumbidora'],
      epico: ['vacaLeiteira', 'cavaloGalopante'],
      lendario: ['touroValente'],
      mitico: ['abelhaRainha'],
    },
    secret: 'galinhaOvosOuro',
    implemented: true,
  },
  {
    id: 'avoTorrinha', name: 'A Sala da Televisão do Avô Torrinha', short: 'Avô Torrinha', icon: '📺',
    minSpeed: 65, chaseFactor: 0.8, incomeMult: 5.8, floor: '#6d5843', wall: '#d6e4f0', floorPattern: 'carpet',
    eggColors: ['#cfe3ff', '#2b4c7e'], guardian: 'avoTorrinha',
    phrases: ['Despacha-te que vamos chegar atrasados!', 'Não te esqueças do equipamento!', 'Sai da frente da televisão!'],
    animals: {
      comum: ['pinguimPatinador', 'zebraRiscas', 'avestruzPernalta', 'emuEsticado'],
      raro: ['girafaPescocuda', 'babuinoRabeta', 'antilopeVeloz', 'macacoBananas'],
      epico: ['leaoJuba', 'rinoceronteCorneta', 'crocodiloSorriso', 'araraColorida'],
      lendario: ['elefanteTrombinhas', 'ursoPolarGelado', 'triceratopsTres'],
      mitico: ['estegossauroPlacas', 'apatossauroPescocao'],
    },
    secret: 'pandaDoComando',
    implemented: true,
  },
  {
    id: 'avoBatista', name: 'A Obra e a Horta do Avô Batista', short: 'Avô Batista', icon: '🧱',
    minSpeed: 125, chaseFactor: 0.9, incomeMult: 10.5, floor: '#8a6b4a', wall: '#c9b79c', floorPattern: 'dirt',
    eggColors: ['#d7e8c0', '#c0602b'], guardian: 'avoBatista',
    phrases: ['Pisaste-me as couves!'],
    animals: {
      comum: ['minhocaMinhocas', 'sapoSaltao', 'cobraMangueira'],
      raro: ['tamanduaCavaCava', 'escorpiaoTesoura', 'salamandraMolhada', 'cactoroPicante'],
      epico: ['castorTrolha', 'capivaraCalmeirona', 'burroTeimoso'],
      lendario: ['bisonteBetoneira', 'velociraptorRapido'],
      mitico: ['parassaurolofoTrombeta'],
    },
    secret: 'tRexEscavador',
    implemented: true,
  },
  {
    id: 'mae', name: 'A Casa da Mãe', short: 'Mãe', icon: '🧺',
    minSpeed: 240, chaseFactor: 0.8, incomeMult: 18.9, floor: '#b9c7d6', wall: '#fde2e4', floorPattern: 'tiles',
    eggColors: ['#fde2e4', '#5e81ac'], guardian: 'mae',
    phrases: ['Estás de castigo!', 'Já fizeste os trabalhos de casa?', 'Vai tomar banho!'],
    animals: {
      comum: ['patinhoBanheira', 'caranguejoPinca', 'peixePalhaco', 'estrelaDoMar', 'peixeCardeal', 'cirurgiaoAmarelo', 'peixeBorboleta'],
      raro: ['canguruBolsinhas', 'coalaAbracinhos', 'focaBigodes', 'cirurgiaoAzul', 'peixeAnjo', 'cirurgiaoCastanho', 'peixeVaca'],
      epico: ['golfinhoSaltitao', 'medusaBrilhante', 'morsaDentuca', 'baiacuInchado', 'peixePapagaio', 'linguado', 'pregado', 'pargoVermelho'],
      lendario: ['peixeBoiDorminhoco', 'baleiaEsguicho', 'tubaraoSorriso', 'peixeEspada', 'peixeLeao', 'garoupaCoral', 'atumVeloz'],
      mitico: ['narvalCorneta', 'peixeLua', 'napoleaoGigante', 'peixeLeaoNegro'],
    },
    secret: 'unicornioEstrelado',
    implemented: true,
  },
  {
    id: 'pai', name: 'O Dia do Pai', short: 'Pai', icon: '🎮',
    minSpeed: 450, chaseFactor: 0.8, incomeMult: 34, floor: '#4b4f5c', wall: '#cfd8dc', floorPattern: 'carpetGrid',
    eggColors: ['#c3f0ca', '#3d405b'], guardian: 'pai',
    phrases: ['Estás de castigo!', 'Está na hora de cortar esse cabelo!', 'Shhh, estou numa reunião!', 'Pergunta à tua mãe!'],
    animals: {
      comum: ['canicheCabeleireiro', 'polvoGamer', 'bolhaVerde', 'bolhaRosa'],
      raro: ['preguicaDoSofa', 'morcegoWifi', 'fantasmaPixel', 'bolhaEspetada'],
      epico: ['cogumeloMushnub', 'glubBorbulhas', 'hywirlRodopio', 'pedrinhaGoleling', 'peixeDiabo', 'flowerhornCabecudo'],
      lendario: ['alienVisitante', 'yetiBarbudo', 'caveiraFantasma', 'monstroAzul', 'tubaraoDuende'],
      mitico: ['reiCogumelo', 'monkrooseNinja'],
    },
    secret: 'fenixPixelada',
    implemented: true,
  },
  {
    id: 'tio', name: 'O Mato do Tio', short: 'Tio', icon: '🌲',
    minSpeed: 850, chaseFactor: 0.75, incomeMult: 61.2, floor: '#3f5a36', wall: '#2e4a2b', floorPattern: 'grass',
    eggColors: ['#94c973', '#2d2d2d'], guardian: 'tio',
    phrases: ['Ó {nome}, anda cá já!', 'Se não fizeste os TPC não podes jogar!', 'Vou apagar a tua conta!', 'Seu rabinossauro!', 'És um javardolix!'],
    animals: {
      comum: ['javaliResmungao', 'raposaMatreira', 'doninhaFedorenta', 'corvoGrasnador', 'peixeGato'],
      raro: ['loboUivador', 'coioteCoio', 'texugoTraquinas', 'mochoInsone', 'piranhaDentuca'],
      epico: ['tigreRabugento', 'gatoBravo', 'ursoPardo', 'abutreCareca'],
      lendario: ['veadoSaltador', 'veadoReal', 'alceGalhudo', 'camaleaoDisfarcado'],
      mitico: ['dragaoAnciao'],
    },
    secret: 'dragaoDoMato',
    implemented: true,
  },
];

// Disposição do mapa (metros). A estrada segue +Z a partir da base.
export const mapLayout = {
  baseHalf: 22,          // a base é um quadrado de 44 x 44 centrado na origem
  baseOpenHalf: 6,       // abertura da vedação da base para o corredor (+Z)
  corridorHalf: 25,      // o corredor tem 50 m de largura (x de -25 a 25)
  zoneLength: 50,        // cada zona é um troço de 50 m do corredor
  firstZoneZ: 26,        // onde começa a Zona 1 (logo à frente da base)
  dividerOpenHalf: 9,    // abertura entre zonas (18 m)
  wallHeight: 4,
};
