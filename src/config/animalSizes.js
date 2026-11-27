// CONFIG · tamanho real aproximado de cada animal (a medida maior, em metros: comprimento
// ou altura). O jogo converte para o tamanho no cercado com `gameSize` (curva que mantém a
// ordem — um T-Rex é muito maior que um boi, que é maior que um gato — mas comprime os
// extremos: os bichos minúsculos continuam visíveis e os gigantes cabem no cercado).
// O jogador mede ~2 m de altura.

export const realSizes = {
  // Zona 1 · O Ninho do Tobias
  gatinhoRonrom: 0.7, ratinhoQueijeiro: 0.25, coelhoCenoura: 0.45, pintainhoPiuPiu: 0.15, peixeCubinho: 0.1,
  hamsterBochechas: 0.15, peixinhoDourado: 0.15, periquitoTagarela: 0.3, beagleFarejador: 0.8, peixeDouradoAzul: 0.15,
  corgiRabicho: 0.8, bettaVaidoso: 0.08, tetraNeon: 0.05, grammaReal: 0.08, peixeMandarim: 0.07,
  shibaSorridente: 0.9, koiDaSorte: 0.6, palhacoZebra: 0.1, huskyNeve: 1.1, tobiasCosmico: 1.3,
  // Zona 2 · Sala de Costura da Bisavó
  bichoDaSeda: 0.08, formigaCostureira: 0.03, libelinhaLinhas: 0.1, melroCantor: 0.25,
  borboletaBordada: 0.1, aranhaTecedeira: 0.12, tartarugaNovelo: 0.4,
  ovelhaLanzuda: 1.4, ouricoAlfineteiro: 0.6, alpacaFofinha: 1.9, reiAlpaca: 2.3, corujaDosDiarios: 0.6,
  // Zona 3 · Cozinha da Avó
  galinhaPedres: 0.5, patoQuaQua: 0.55, abelhaDocinha: 0.03, porquinhoGuloso: 1.2, cabraCabrita: 1.3,
  vespaZumbidora: 0.04, vacaLeiteira: 2.4, cavaloGalopante: 2.4, touroValente: 2.7, abelhaRainha: 0.06,
  galinhaOvosOuro: 0.7,
  // Zona 4 · Sala da TV do Avô Torrinha (documentários)
  pinguimPatinador: 1.1, zebraRiscas: 2.4, avestruzPernalta: 2.6, emuEsticado: 1.8, girafaPescocuda: 5,
  babuinoRabeta: 1.0, antilopeVeloz: 1.8, macacoBananas: 0.7, leaoJuba: 2.6, rinoceronteCorneta: 3.8,
  crocodiloSorriso: 4.5, araraColorida: 0.9, elefanteTrombinhas: 6, ursoPolarGelado: 2.6,
  triceratopsTres: 8, estegossauroPlacas: 8, apatossauroPescocao: 22, pandaDoComando: 1.6,
  // Zona 5 · Obra e Horta do Avô Batista
  minhocaMinhocas: 0.2, sapoSaltao: 0.12, cobraMangueira: 1.8, tamanduaCavaCava: 2.0, escorpiaoTesoura: 0.15,
  salamandraMolhada: 0.2, cactoroPicante: 1.2, castorTrolha: 1.1, capivaraCalmeirona: 1.3, burroTeimoso: 2.0,
  bisonteBetoneira: 3.0, velociraptorRapido: 2.0, parassaurolofoTrombeta: 9, tRexEscavador: 12,
  // Zona 6 · Casa da Mãe (casa de banho, aquário e mar)
  patinhoBanheira: 0.15, caranguejoPinca: 0.3, peixePalhaco: 0.1, estrelaDoMar: 0.3, peixeCardeal: 0.08,
  cirurgiaoAmarelo: 0.18, peixeBorboleta: 0.15, canguruBolsinhas: 1.6, coalaAbracinhos: 0.8, focaBigodes: 1.7,
  cirurgiaoAzul: 0.3, peixeAnjo: 0.2, cirurgiaoCastanho: 0.25, peixeVaca: 0.4, golfinhoSaltitao: 2.5,
  medusaBrilhante: 0.5, morsaDentuca: 3.0, baiacuInchado: 0.4, peixePapagaio: 0.6, linguado: 0.5, pregado: 0.6,
  pargoVermelho: 0.8, peixeBoiDorminhoco: 3.5, baleiaEsguicho: 15, tubaraoSorriso: 4, peixeEspada: 3,
  peixeLeao: 0.35, garoupaCoral: 1.0, atumVeloz: 2.2, narvalCorneta: 5, peixeLua: 3, napoleaoGigante: 2.0,
  peixeLeaoNegro: 0.4, unicornioEstrelado: 2.6,
  // Zona 7 · O Dia do Pai (monstrinhos dos jogos)
  canicheCabeleireiro: 0.6, polvoGamer: 0.8, bolhaVerde: 0.6, bolhaRosa: 0.6, preguicaDoSofa: 0.7,
  morcegoWifi: 0.8, fantasmaPixel: 1.4, bolhaEspetada: 0.7, cogumeloMushnub: 0.7, glubBorbulhas: 0.9,
  hywirlRodopio: 1.0, pedrinhaGoleling: 1.2, peixeDiabo: 0.5, flowerhornCabecudo: 0.35, alienVisitante: 1.6,
  yetiBarbudo: 3.0, caveiraFantasma: 1.2, monstroAzul: 1.4, tubaraoDuende: 3.5, reiCogumelo: 2.4,
  monkrooseNinja: 1.6, fenixPixelada: 1.8,
  // Zona 8 · O Mato do Tio
  javaliResmungao: 1.5, raposaMatreira: 1.0, doninhaFedorenta: 0.6, corvoGrasnador: 0.5, peixeGato: 1.2,
  loboUivador: 1.6, coioteCoio: 1.3, texugoTraquinas: 0.8, mochoInsone: 0.4, piranhaDentuca: 0.3,
  tigreRabugento: 3.0, gatoBravo: 0.8, ursoPardo: 2.5, abutreCareca: 1.8, veadoSaltador: 1.8, veadoReal: 2.2,
  alceGalhudo: 3.0, camaleaoDisfarcado: 0.5, dragaoAnciao: 10, dragaoDoMato: 6,
};

/** Tamanho no jogo (medida maior, metros) a partir do tamanho real. */
export function gameSize(real) {
  return Math.min(12, Math.max(0.45, 1.2 * Math.pow(real, 0.75)));
}
