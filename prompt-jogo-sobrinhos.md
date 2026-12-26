# Roubar um Tabuleiro — Prompt de desenvolvimento (v4)

> **Antes de enviar:** substituir todos os `[PREENCHER]` (lista no fim do ficheiro).

## 1. Contexto

Quero um jogo 3D de browser chamado **Roubar um Tabuleiro** para os meus dois sobrinhos, o **Pedro (11 anos)** e o **João (7 anos)**. Eles adoram jogos do Roblox do género "Steal an Egg": roubar ovos, levá-los para a base, chocar animais que dão dinheiro e ficar mais rápido para chegar a zonas melhores.

Este jogo segue esse ciclo, mas é personalizado para a nossa família: cada nível é a zona de um familiar, que guarda os ovos. Tudo tem de ser **original**: nada de nomes, imagens, modelos ou personagens do Roblox ou de outros jogos.

Não é multiplayer. Joga uma pessoa de cada vez, no mesmo PC, e cada sobrinho tem o seu progresso.

## 2. Requisitos técnicos

- **Site estático publicado no GitHub Pages**: `index.html` + CSS + **módulos ES separados** em `src/`, sem servidor (nada server-side) e sem bundler/npm. Para testar localmente usa-se um servidor estático simples (ex.: `python -m http.server`), porque os módulos não carregam em `file://`. Decisões de arquitetura em [`docs/decisoes-tecnicas.md`](docs/decisoes-tecnicas.md).
- **3D com Three.js**, carregado por CDN com import map e **versão fixa** (`three@0.160.0`). Sem outras bibliotecas.
- **Modelos 3D gratuitos para os animais e guardiões**, em `.glb`, de sites como Poly Pizza, Quaternius e Kenney (licenças CC0 ou CC BY). Os que pedem crédito ficam listados em `assets/CREDITS.md`. Tudo o resto (cenário, avatar, placas) continua procedural, com primitivas do Three.js em estilo low-poly colorido; animais sem modelo usam a receita procedural. Sem sons externos.
- **Alvo: PC com teclado e rato**, 60 fps num portátil médio:
  - só uma luz direcional com sombras;
  - pixel ratio máximo de 2;
  - `InstancedMesh` para elementos repetidos (relva, tijolos, couves, arbustos);
  - lógica dos guardiões pausada nas zonas longe do jogador.
- **Controlos:**
  - WASD/setas: andar;
  - Espaço: saltar;
  - Shift: andar devagar/furtivo;
  - E: apanhar/largar/interagir;
  - botão direito do rato + arrastar: rodar a câmara;
  - roda do rato: zoom.
  
  Câmara em 3.ª pessoa atrás do jogador, sem atravessar paredes.
- **Interface (HUD e menus) em HTML/CSS por cima do canvas**, em português de Portugal. Como o João tem 7 anos: ícones grandes, texto curto e simples, e uma opção "Ler em voz alta" (`speechSynthesis`) para os avisos importantes. **A voz tem de ser de Portugal:** se o browser não tiver nenhuma voz pt-PT, não lê (nunca cai para uma voz do Brasil sozinho). Não há escolha de voz: é sempre pt-PT. Se não houver voz de Portugal, ao ligar a opção aparece um aviso (o Microsoft Edge já traz vozes de Portugal).
- **Todos os valores de equilíbrio no `CONFIG`** (pasta `src/config/`, um ficheiro por domínio, reunidos em `src/config/index.js`): animais, raridades, probabilidades, preços, zonas, velocidades, eventos, fusões e rebirths. Quero poder afinar sem mexer na lógica.
- **Modo de teste escondido (tecla F9):** dar moedas, dar velocidade, chocar ovos na hora, disparar qualquer evento, saltar para qualquer zona.
- **Código organizado em módulos/pastas:** `config` (CONFIG), `state` (ESTADO e GRAVAÇÃO), `world` (MUNDO), `player` (JOGADOR), `guardians` (GUARDIÕES), `zones`, `eggs` + `animals` (OVOS/ANIMAIS), `pool` (PISCINA), `fusion`, `events`, `thieves` (LADRÕES), `rebirth`, `ui`, e `core` para a infraestrutura comum (ciclo de jogo, input, som, voz).
- Sem anúncios, sem compras com dinheiro real, sem links externos.

## 3. Perfis e gravação

- **Ecrã inicial com dois botões grandes, Pedro e João,** cada um com o seu avatar e um resumo: rebirths, zona mais longe e nº de animais. Cada um tem progresso totalmente separado.
- **Gravação em `localStorage` (não cookies),** com uma chave por perfil. Gravação automática a cada 10 s e nos momentos-chave: chocar, fundir, rebirth e sair.
- Botão "Trocar de jogador" no menu.
- **Exportar/Importar progresso** (ficheiro `.json`), como cópia de segurança caso alguém limpe os dados do browser.
- **Apagar progresso:** só nas Definições, a carregar 3 s no botão e com confirmação, para não haver acidentes.
- **Ganhos offline:** quando voltam, recebem o que os animais geraram enquanto estiveram fora (máximo de 2 h, configurável), num ecrã "Enquanto estiveste fora…".
- **Avatar personalizável no primeiro arranque:** cor da camisola, cabelo e chapéu. Desbloqueiam-se mais chapéus e rastos com os rebirths, e penteados novos na barbearia do Pai (zona 7).
- **Aspeto de início parecido com cada um** (a partir de fotos): **Pedro** — cabelo castanho-claro despenteado, óculos redondos azul-escuros, camisola vermelha; **João** — cabelo castanho-escuro com franja, camisola castanha com gola amarela. No Aspeto podem mudar cabelo (inclui "Franja" e "Despenteado"), cor do cabelo, óculos (sem óculos ou 4 cores), camisola e chapéu.
- **Dificuldade por perfil nas Definições, Fácil ou Normal:** afeta a velocidade e a atenção dos guardiões.
- **Os guardiões tratam o jogador pelo nome** ("Ó Pedro!", "Ó João!").

## 4. Ciclo principal

1. O jogador começa na base, com poucas moedas e velocidade baixa.
2. Vai a uma zona, apanha um ovo de um ninho e tem de o levar até à base sem ser apanhado pelo guardião. A carregar um ovo anda mais devagar: quanto maior e mais raro o ovo, mais lento.
   - **Quando se rouba um ovo, o guardião dessa zona vai atrás do jogador para o recuperar**, pelo corredor fora, até o apanhar ou até o jogador entrar na base (a base é segura). Reage com um pequeno atraso: quem se aproximou devagar (barra de sono baixa) ganha mais avanço.
   - Se o jogador largar o ovo, o guardião vai buscá-lo e devolve-o ao ninho.
3. **Ninguém se magoa.** Quando um guardião apanha o jogador, há uma animação engraçada com a frase do guardião e o jogador reaparece **à entrada da zona onde foi apanhado** (não na base), para poder tentar outra vez logo. **O ovo cai no chão onde ele foi apanhado e fica lá 30 s** (com contagem por cima): dá para voltar a buscá-lo, mas **o guardião vai logo buscá-lo** para o devolver ao ninho (é uma corrida); se ninguém o apanhar, volta ao ninho. (Com a Avó, que não tira o jogador do sítio, o ovo volta logo ao ninho.)
4. Na base há um **cercado com vedação**. O jogador entra com o ovo e carrega em E para o pousar **onde quiser**: o ovo fica parado nesse sítio e choca ao fim de alguns segundos (quanto mais raro, mais tempo, com contagem visível). Os animais que nascem **passeiam de um lado para o outro dentro da vedação**. O cercado tem um número de lugares (começa com 8, compram-se mais na loja); se estiver cheio, aparece um aviso e o jogador continua com o ovo. O choque usa o relógio real, por isso os ovos também chocam com o jogo fechado.
5. Cada animal gera moedas por segundo, que entram **automaticamente** nas moedas do jogador (não há placa nem botão de recolher). Por cima de cada animal aparece sempre quanto dá por segundo (ex.: "1,5/s") e, **quando o jogador está perto** (6 m), o **nome**, com a cor da raridade (ou da mutação, se tiver: dourado, diamante, arco-íris a mudar de cor…) e o ícone da mutação.
6. As moedas servem para: mais espaços no cercado, equipamento da piscina, ovos da loja, fusões e rebirth.
7. A velocidade ganha-se na piscina e permite roubar ovos das zonas mais longe sem ser apanhado.

**Ritmo desejado:**
- primeiro animal nos primeiros 30 s;
- segunda zona por volta dos 10 min;
- chegar ao Tio deve levar 4 a 6 horas de jogo, com rebirths pelo meio (ver §14.1).

### Postos da base (estruturas, sem placas)
- **Loja:** banca de mercado com toldo às riscas, balcão com cesto de ovos, prateleira de ovos e uma lojista.
- **Altar de Rebirth:** degraus de pedra, 4 colunas com orbes e um cristal roxo a flutuar com anel e faíscas; brilha e roda mais quando o rebirth está pronto.
- **Cadeado:** cadeado gigante dourado num plinto, com chave a flutuar e um segurança ao lado; a argola fecha quando o cadeado está ativo e a luz muda (verde = pronto, azul = ativo, laranja = a recarregar).
- **Máquina de Fusão:** a máquina com funis e cúpula.
- O nome de cada posto aparece a flutuar quando o jogador se aproxima (7 m).

### Sem placas no mundo
Tudo o que era placa passou a estrutura, e o nome aparece a flutuar só quando o jogador está perto:
- **Entrada da base:** dois mastros com bandeiras na cor da camisola do jogador ("🏠 Base do Pedro" ao chegar).
- **Portão do cercado:** dois postes com um ovo gigante em cima de cada um.
- **Piscina:** cadeira de nadador-salvador com guarda-sol e boias ("🏊 Piscina · entra na água!" ao chegar).
- **Entradas das zonas:** um semáforo no cimo de cada pilar — **verde** se o jogador já tem a velocidade recomendada, **vermelho** se ainda não; o nome da zona e a velocidade (⚡) aparecem a flutuar ao chegar, a verde ou a vermelho.
- **Barbearia do Pai:** poste de barbeiro às riscas a rodar.

## 5. Mapa

- **Mapa em linha, estilo "biomas":** a base do jogador e a piscina ficam no início, e as 8 zonas vêm em sequência, cada vez mais longe. Quanto mais longe, melhores os ovos e mais longo o regresso.
  - **É tudo um único corredor** que sai da base: Zona 1, depois Zona 2, e assim por diante. Para chegar a uma zona atravessa-se as anteriores. Entre zonas há uma parede com uma abertura larga ao meio.
- **Não há portões.** Cada zona tem à entrada uma placa com a **velocidade recomendada** escrita em grande. O jogador pode ir a qualquer zona buscar ovos, mas o guardião corre como um jogador com essa velocidade (× 0,8, configurável), por isso quem tiver menos é apanhado depressa. Ao entrar numa zona abaixo da velocidade recomendada aparece um aviso.
- **A base tem:**
  - cercado com vedação e portão, para ovos e animais (começa com 8 lugares);
  - máquina de fusão;
  - cadeado;
  - loja;
  - altar de rebirth;
  - piscina ao lado.
- Os animais na base estão vivos: animação idle com saltinhos, rodopios e piscar de olhos.
- Quando o jogador carrega um ovo, aparece uma seta/indicador a apontar para a base.

## 6. As 8 zonas (da mais fácil à mais difícil)

Cada zona tem um cenário próprio, um guardião com uma **mecânica diferente** (para cada nível parecer um jogo novo), obstáculos, uma lista de frases e **10 a 33 animais normais**, arrumados por raridade (Comum → Mítico), + 1 secreto (só em eventos). No total são **151 animais**, cada um com um modelo 3D diferente (sem repetir modelos); a lista foi adaptada aos modelos disponíveis (ver `assets/CREDITS.md`).

Frases: cada guardião diz uma frase da sua lista, ao acaso, quando apanha o jogador e em momentos da sua mecânica. Aparece num balão de fala por cima da cabeça e é lida em voz alta se essa opção estiver ligada. As frases são só piadas: nunca têm efeito real no jogo nem no progresso.

**Tamanho:** os guardiões são gigantes — pelo menos o dobro da altura do jogador (familiares ~4,8–5,6 m, Tobias ~4,8 m acordado).

**Regresso a casa:** depois de uma perseguição, os guardiões voltam ao seu lugar depressa (~9,6 m/s); se encravarem num móvel mais de 2,5 s sem se aproximar, aparecem logo no seu lugar.

### Zona 1 — O Ninho do Tobias (gato) · velocidade recomendada 0 (início: 10)
- **Cenário:** sala acolhedora com mantas, almofadas, cestos, novelos de lã, caixas de cartão e arranhador.
- **Guardião:** Tobias, gato siamês (corpo creme claro; focinho, orelhas, patas e cauda castanho-escuros; olhos azuis). Está quase sempre a dormir enrolado numa manta, com "Zzz" por cima.
- **Mecânica: furtividade.**
  - Tem uma barra de sono: correr perto dele enche a barra, andar devagar (Shift) não.
  - Se acordar com barulho, persegue o jogador dentro da zona durante uns segundos, boceja e volta a dormir.
  - Se lhe roubarem um ovo, acorda e persegue o ladrão até à base (ver §4). Esconder numa caixa faz com que te perca; se te voltar a ver por perto, recomeça.
- **Obstáculos:** novelos de lã a rolar; caixas de cartão onde o jogador se pode esconder.
- **Frase:** "Miaaau! 😾"
 - **Animais** (19 + secreto): Comum: Gatinho Ronrom, Ratinho Queijeiro, Coelho Cenoura, Pintainho Piu-Piu, Peixe Cubinho; Raro: Hamster Bochechas, Peixinho Dourado, Periquito Tagarela, Beagle Farejador, Peixe-Dourado Azul; Épico: Corgi Rabicho, Betta Vaidoso, Tetra Néon, Gramma Real, Peixe-Mandarim; Lendário: Shiba Sorridente, Koi da Sorte, Palhaço-Zebra; Mítico: Husky da Neve. **Secreto:** Tobias Cósmico.

### Zona 2 — A Sala de Costura da Bisavó · 18
- **Cenário:** sala antiga com máquina de costura, cesto de costura, carrinhos de linhas, alfineteiros gigantes, retalhos de tecido, secretária com o diário e candeeiro.
- **Guardiã:** Bisavó (cabelo preto e branco, baixinha), sentada a escrever no diário a meio da sala (os melhores ninhos ficam nos cantos do fundo, atrás dela).
- **Mecânica: "A Bisavó está a olhar!"** (tipo jogo da estátua).
  - Escreve de cabeça baixa e, de vez em quando, levanta os olhos. Há um aviso 1 s antes: a caneta para.
  - Se o jogador se mexer enquanto ela olha, é apanhado (mesmo longe dela; ficar quieto ou escondido é seguro).
  - Como todos os familiares, se lhe roubarem um ovo levanta-se e persegue o ladrão até à base (ver §4).
- **Obstáculos:** linhas esticadas no chão (curtas: contornam-se ou saltam-se) que prendem e abrandam; carrinhos de linhas a rolar.
- **Frase:** "Ai, menino, isso não é teu!" `[ajustar]`
 - **Animais** (11 + secreto): Comum: Bicho-da-Seda, Formiga Costureira, Libelinha Linhas, Melro Cantor; Raro: Borboleta Bordada, Aranha Tecedeira, Tartaruga Novelo; Épico: Ovelha Lanzuda, Ouriço Alfineteiro; Lendário: Alpaca Fofinha; Mítico: Rei Alpaca. **Secreto:** Coruja dos Diários.

### Zona 3 — A Cozinha da Avó · 32
- **Cenário:** cozinha com forno, bolos a arrefecer, tabuleiros, sacos de farinha, frigorífico e mesa com toalha aos quadrados.
- **Guardiã:** Avó (cabelo preto, óculos, avental), carinhosa. Não quer castigar ninguém, quer é dar beijinhos e comida.
- **Mecânica: "Come mais um bocadinho!"**
  - Se apanha o jogador, dá-lhe um abraço e um bolo. O ovo cai e o jogador fica "cheio" (mais lento durante uns segundos).
  - Há bolos espalhados pela zona que dão um boost de velocidade temporário (x1,6 durante 6 s; voltam a aparecer ao fim de 25 s), mas a Avó vai atrás de quem lhe tira os bolos.
  - É a única guardiã que **não manda o jogador para a entrada da zona**: o abraço só faz cair o ovo (volta ao ninho) e deixa-o "cheio" (x0,5 durante 5 s).
  - Em casa está a mexer a panela no fogão e de vez em quando vai à mesa e volta.
- **Obstáculos:** farinha no chão (escorrega); tabuleiros quentes (abrandam).
- **Frases:** "Queres comer mais qualquer coisa?" / "Anda cá dar um beijinho à avó!"
 - **Animais** (10 + secreto): Comum: Galinha Pedrês, Pato Quá-Quá, Abelha Docinha; Raro: Porquinho Guloso, Cabra Cabrita, Vespa Zumbidora; Épico: Vaca Leiteira, Cavalo Galopante; Lendário: Touro Valente; Mítico: Abelha-Rainha. **Secreto:** Galinha dos Ovos de Ouro.

### Zona 4 — A Sala da Televisão do Avô Torrinha · 65
- **Cenário:** sala com poltrona enorme, televisão gigante a dar documentários de animais, comando, mesinha com jornal, chinelos e o saco da natação à porta.
- **Guardião:** Avô Torrinha (cabelo grisalho, careca em cima), sentado na poltrona.
- **Mecânica: "Sai da frente da televisão!"**
  - A zona entre a poltrona e a TV é uma faixa de visão iluminada: passar por lá é ser apanhado.
  - De tempos a tempos aparece "INTERVALO!": ele levanta-se e dá uma volta pela sala à procura do neto para o levar à natação, a gritar "Despacha-te que vamos chegar atrasados!". É aí que é perigoso.
  - Os melhores ninhos estão atrás da poltrona e debaixo do sofá. Há um ninho no meio da luz da TV, que só se apanha nos intervalos.
  - Se vir o jogador durante o intervalo (a menos de 9 m), vai atrás dele uns segundos.
- **Obstáculos:** chinelos (abrandam) e jornais (escorregam) no chão. Quando ele muda de canal (a cada 8 s), a cor e a largura da luz da TV mudam.
- **Frases:** "Despacha-te que vamos chegar atrasados!" / "Não te esqueças do equipamento!" / "Sai da frente da televisão!"
 - **Animais** (17 + secreto): Comum: Pinguim Patinador, Zebra Riscas, Avestruz Pernalta, Emu Esticado; Raro: Girafa Pescoçuda, Babuíno Rabeta, Antílope Veloz, Macaco Bananas; Épico: Leão Juba, Rinoceronte Corneta, Crocodilo Sorriso, Arara Colorida; Lendário: Elefante Trombinhas, Urso Polar Gelado, Tricerátopo Três-Cornos; Mítico: Estegossauro Placas, Apatossauro Pescoção. **Secreto:** Panda do Comando.

### Zona 5 — A Obra e a Horta do Avô Batista · 125
- **Cenário:**
  - metade obra: andaimes, tijolos, betoneira, carrinho de mão, sacos de cimento;
  - metade horta: couves, alfaces, tomateiros, abóboras, regador e espantalho.
- **Guardião:** Avô Batista (cabelo grisalho, baixo), com capacete de obra.
- **Mecânica: altura e perseguição em reta.**
  - Os melhores ovos estão no cimo dos andaimes, e é preciso saltar para lá chegar.
  - Ele persegue com o carrinho de mão: muito rápido em linha reta e lento a virar, por isso foge-se em zigue-zague entre as filas da horta.
  - O espantalho "vê" o jogador (cone de visão que roda devagar) e chama o avô.
  - Os andaimes sobem em degraus de 1,2 m no máximo (tijolos → andaime → andaime alto), para dar para saltar; os ninhos lá em cima só se apanham lá em cima.
  - Em casa, o avô está a trabalhar na betoneira.
- **Obstáculos:** cimento fresco (abranda); poças do regador (escorrega); betoneira a rodar.
- **Frase:** "Pisaste-me as couves!" `[ajustar]`
 - **Animais** (13 + secreto): Comum: Minhoca Minhocas, Sapo Saltão, Cobra Mangueira; Raro: Tamanduá Cava-Cava, Escorpião Tesoura, Salamandra Molhada, Cactoro Picante; Épico: Castor Trolha, Capivara Calmeirona, Burro Teimoso; Lendário: Bisonte Betoneira, Velociraptor Rápido; Mítico: Parassaurolofo Trombeta. **Secreto:** T-Rex Escavador.

### Zona 6 — A Casa da Mãe · 240
- **Cenário:** casa com roupa estendida, cesto da roupa, máquina de lavar, aspirador robô, quarto desarrumado com brinquedos e mochila com os TPC em cima da mesa.
- **Guardiã:** Mãe (cabelo castanho comprido).
- **Mecânica: "Olhos nas costas".**
  - Deteta o jogador num raio à volta dela, mesmo de costas.
  - O aspirador robô patrulha a casa e, se tocar no jogador, avisa a mãe (ela vem a correr, esteja onde estiver).
  - Anda pela casa a fazer tarefas (máquina de lavar, roupa, mesa, quarto); a roupa estendida tapa a vista dela.
- **Obstáculos:**
  - peças de Lego no chão: pisar uma faz o jogador saltitar 1 s ("AI!");
  - chão acabado de lavar, que escorrega;
  - a roupa estendida tapa a vista, o que dá para o jogador se esconder.
- **Frases:** "Estás de castigo!" / "Já fizeste os trabalhos de casa?" / "Vai tomar banho!"
 - **Animais** (33 + secreto): Comum: Patinho Banheira, Caranguejo Pinça, Peixe-Palhaço, Estrela-do-Mar, Peixe-Cardeal, Cirurgião Amarelo, Peixe-Borboleta; Raro: Canguru Bolsinhas, Coala Abracinhos, Foca Bigodes, Cirurgião Azul, Peixe-Ídolo, Cirurgião Malhado, Peixe-Vaca; Épico: Golfinho Saltitão, Medusa Brilhante, Morsa Dentuça, Baiacu Inchado, Peixe-Papagaio, Linguado Achatado, Pregado Pintado, Pargo Vermelho; Lendário: Peixe-Boi Dorminhoco, Baleia Esguicho, Tubarão Sorriso, Peixe-Espada, Peixe-Leão, Garoupa do Coral, Atum Veloz; Mítico: Narval Corneta, Peixe-Lua, Napoleão Gigante, Peixe-Leão Negro. **Secreto:** Unicórnio Estrelado.

### Zona 7 — O Dia do Pai: Consola, Portátil e Barbearia · 450
- **Cenário:** três cantos ligados entre si:
  - **sala (ao fundo):** sofá enorme, TV e consola de jogos, com comandos, auscultadores e caixas de jogos inventados (sem marcas reais). Fica ao fundo para o Pai não estar a meio do caminho entre os melhores ninhos e a saída;
  - **escritório:** secretária com portátil, caneca de café e cadeira giratória;
  - **barbearia:** cadeira de barbeiro giratória, espelhos, tesouras e máquinas de cortar cabelo gigantes, secadores e frascos de espuma.
- **Guardião:** Pai (cabelo e barba).
- **Mecânica: o Pai muda de atividade em ciclo.** Um ícone por cima da cabeça mostra o que está a fazer (🎮 / 💻 / ✂️) e há um aviso 3 s antes de mudar.
  - **🎮 A jogar consola:**
    - está sentado no sofá, de olhos no ecrã, e só vê quem passar mesmo ao lado;
    - quando perde uma partida ("PERDI!"), atira-se para trás no sofá e olha à volta durante 3 s.
  - **💻 No portátil, em reunião:**
    - não se levanta, mas a webcam do portátil vê a zona atrás dele;
    - o ecrã do portátil mostra em tempo real o que a webcam vê (2.ª câmara renderizada para textura, em baixa resolução). Se o jogador aparecer na imagem, é apanhado;
    - correr ou saltar perto dele faz "Shhh!" e conta como aviso. Ao 3.º aviso, o jogador é apanhado.
  - **✂️ Hora de cortar o cabelo:** levanta-se com a máquina e a capa de barbeiro e persegue ativamente o jogador. É a fase mais perigosa.
- **Quando apanha o jogador** (em qualquer fase): leva-o para a cadeira de barbeiro, a cadeira roda e o jogador sai com um **corte maluco aleatório** (moicano, tigela, careca brilhante, crista colorida…).
  - O corte fica no avatar durante alguns minutos (5, configurável) e é só visual. Cortes: moicano, tigela, careca brilhante, crista colorida, algodão-doce.
  - Cada corte que o jogador apanha fica desbloqueado na personalização do avatar.
- **Obstáculos:**
  - cabelos no chão (escorregam);
  - secadores que sopram e empurram o jogador;
  - cabos do portátil e da consola (tropeçar = parar 1 s);
  - cadeira giratória a rodar.
- **Frases:** "Estás de castigo!" / "Está na hora de cortar esse cabelo!" / "Shhh, estou numa reunião!" / "Pergunta à tua mãe!"
 - **Animais** (21 + secreto): Comum: Caniche Cabeleireiro, Polvo Gamer, Bolha Verde, Bolha Rosa; Raro: Preguiça do Sofá, Morcego Wi-Fi, Fantasma Pixel, Bolha Espetada; Épico: Cogumelo Saltitão, Glub Borbulhas, Rodopio Hywirl, Pedrinha Goleling, Peixe-Diabo, Flowerhorn Cabeçudo; Lendário: Alien Visitante, Yeti Barbudo, Caveira Fantasma, Monstrinho Bolha, Tubarão-Duende; Mítico: Rei Cogumelo, Mangusto Ninja. **Secreto:** Fénix Pixelada.

### Zona 8 — O Mato do Tio (boss final) · 850
- **Cenário:** mato cerrado e selvagem ao anoitecer, com arbustos altos, troncos caídos, lama e, no meio, o covil do Tio, com uma secretária cheia de computadores e ecrãs a piscar. Os melhores ninhos da zona estão dentro do covil.
- **Guardião:** Tio (óculos, barba, pouco cabelo), o mais rápido e o mais atento de todos.
- **Mecânica: boss final.**
  - **Ralhete:** grita, com um balão de fala enorme ("Ó PEDRO!!"), e a onda de som empurra o jogador para trás.
  - **Partidas:** espalha armadilhas pelo mato: cascas de banana, baldes de água em cima de passagens, almofadas de pum, buzinas que assustam.
  - **Atazanar:** aparece de surpresa atrás de um arbusto ("BUH!").
  - **Sai do covil para pregar partidas:** quando está calmo, vai a pé pôr as armadilhas pelo mato e volta. É essa a altura de roubar os melhores ovos (os do covil); com ele lá dentro é impossível.
  - **Paciência:** tem uma barra que desce a cada ovo roubado. Quanto mais irritado está, mais rápido fica e mais partidas faz. A barra volta a encher com o tempo.
  - O ralhete só acontece quando ele está no covil (afasta quem se aproxima); nas perseguições não empurra.
  - É o mais atento: vê num cone largo à frente (rodando a cabeça) e ouve quem corre perto. Dentro de um arbusto ninguém o vê, a não ser que esteja mesmo ao lado.
- **Obstáculos:** lama (abranda); arbustos (escondem); troncos (saltar).
- **Frases:** "Ó [nome do jogador], anda cá já!" / "Se não fizeste os TPC não podes jogar!" / "Vou apagar a tua conta!" (é só piada, nunca apaga nada) / "Seu rabinossauro!" / "És um javardolix!"
 - **Animais** (19 + secreto): Comum: Javali Resmungão, Raposa Matreira, Doninha Fedorenta, Corvo Grasnador, Peixe-Gato do Rio; Raro: Lobo Uivador, Coiote Coió, Texugo Traquinas, Mocho Insone, Piranha Dentuça; Épico: Tigre Rabugento, Gato-Bravo, Urso Pardo, Abutre Careca; Lendário: Veado Saltador, Veado Real, Alce Galhudo, Camaleão Disfarçado; Mítico: Dragão Ancião. **Secreto:** Dragão do Mato.

## 7. Ovos

- **Cada ninho tem um ovo com raridade e tamanho** (P, M, G, XL, sorteado). Maior = mais rendimento e mais lento a carregar.
  - Os ninhos mais perto do guardião têm "sorte" (ovos raros mais prováveis), para valer a pena arriscar.
  - Depois de um ovo chegar à base, o ninho volta a ter ovo passado um bocado (25 s, configurável).
  - Fora do cercado, para largar o ovo no chão é preciso **manter o E carregado 1 s** (aparece uma barrinha); um toque não faz nada, para não se perder o ovo sem querer. Um ovo largado volta sozinho ao ninho ao fim de 20 s.
- Os ovos têm o aspeto da zona (cores e padrões), e quanto mais raros mais brilham.
- **"Reset dos Ovos!":** a cada 10 min todos os ninhos são sorteados de novo, com aviso 30 s antes.
- **Loja na base** (posto 🛒 ou botão Loja), por secções:
  - **Ovos:** comuns das zonas 1–2; os das zonas seguintes aparecem quando se tem a velocidade recomendada da zona; ovos raros com os rebirths. Vão direto para o cercado.
  - **Boosts** (contam só com o jogo aberto; **não se acumulam** — só se compra quando não está ativo — e depois de acabar há um **tempo de espera**): Poção de velocidade (anda x1,2, 2 min, espera 10 min), Duplicador de moedas (x2, 5 min, espera 10 min), Amuleto da sorte (ovos mais raros nos ninhos, 5 min, espera 10 min), Disfarce (os guardiões não te veem, 20 s, custa milhões, espera 15 min). Preço = o maior entre um mínimo e uns segundos do rendimento atual. Os ativos aparecem no HUD com o tempo que falta.
  - **Cercado e mochila:** mais um lugar no cercado, Choco rápido (todos os ovos do cercado chocam já; 5 min de espera), Mochila maior (+10 lugares, preço a subir, até +100), vender animais.
  - **Cosméticos:** chapéus (cowboy, chef, orelhas de gato, boné com hélice), cores de camisola extra e rastos (bolhas, corações, folhas). Escolhem-se depois no Aspeto.
- **Portal 🌀 na base:** paga-se para aparecer à entrada de uma zona para onde já se tem a velocidade recomendada (preço sobe com a zona: o maior entre um mínimo da zona — de 25 a 400 000 — e uns segundos do rendimento que também crescem com a zona, de 3 s a 90 s). Não funciona com um ovo nas mãos — voltar à base é sempre a pé.

## 7.1 Diário: missões e prémio por entrar

- **Prémio do dia:** a primeira vez que cada jogador entra num dia aparece um calendário de 7 dias com o prémio de hoje para receber (moedas → Poção de velocidade → moedas → Ovo Épico → Duplicador de moedas → muitas moedas → Ovo Lendário + Amuleto da sorte), e depois recomeça. Se faltar um dia não perde a sequência (é uma prenda, não um castigo).
- **Missões diárias:** 3 por dia, sorteadas para cada jogador (as mesmas o dia todo), de uma lista: roubar ovos (em geral ou numa zona), pousar ovos no cercado, chocar animais (ou Raros e melhores), nadar, ganhar moedas, fazer uma fusão (só depois de ter alguns animais) e "deixa-te apanhar pelo guardião de…" 😹. Os alvos sobem com o progresso. Cada missão dá moedas; fazer as 3 dá um bónus (moedas + Amuleto da sorte).
- Os prémios em moedas acompanham o rendimento, para valerem a pena em qualquer fase.
- Botão **📋 Diário** no HUD, com um número vermelho quando há prémios por receber; aviso no ecrã quando uma missão fica feita.

## 8. Piscina (em vez da passadeira)

- **Piscina 3D ao lado da base.** Sem minijogo: basta entrar na água a andar. Enquanto o jogador está dentro de água, o avatar nada (pose deitada e braçadas) e **ganha velocidade automaticamente**, a cada segundo. Sair da água é só andar para fora. Com um ovo nas mãos não se entra.
- Quanto maior a velocidade do jogador, um pouco mais depressa ganha (para não ficar parado nas zonas altas).
- **Loja da piscina** (menu 🏊), tudo acumulável:
  - **melhorar a piscina** por níveis (de piscina de plástico a parque aquático e oceano privado), cada nível aumenta o ganho;
  - **equipamento:** touca, óculos, braçadeiras, snorkel, barbatanas, prancha, fato de natação e motor de hélice. Cada peça multiplica a velocidade ganha.
- Valores em `CONFIG.pool`.

## 9. Animais, raridades e mutações

- **Raridades** (com cor e brilho próprios): Comum, Raro, Épico, Lendário, Mítico, Secreto. Probabilidades no `CONFIG`. Por exemplo: Comum 60%, Raro 25%, Épico 10%, Lendário 4%, Mítico 1%; os Secretos só aparecem em eventos.
- **A raridade do ovo decide o grupo do animal:** em cada zona há um grupo de animais por raridade (ver §6); o ovo dá um animal ao acaso do grupo da sua raridade. Secreto → o animal secreto da zona. Assim, cada animal da caderneta tem uma raridade fixa.
- **Nomes que mudaram** (os jogos gravados são convertidos sozinhos): Caracol Novelo → Tartaruga Novelo, Toupeira Cava-Cava → Tamanduá Cava-Cava, Joaninha Pintinhas → Libelinha Linhas, Esquilo Arrumadinho → Foca Bigodes, Toupeira Gigante Escavadora → T-Rex Escavador, Ouriço Espetado (zona 7) → Bolha Espetada.
- **Animais 3D:** de preferência um modelo `.glb` (ver §2); se não houver modelo para um animal, ou se não carregar, usa-se o construtor genérico que monta um animal a partir de uma "receita":
  - forma do corpo e da cabeça;
  - orelhas, cauda, patas;
  - cores;
  - acessório.
  
  Hoje todos os 151 animais têm modelo; o construtor fica como plano B. Cada um tem uma animação idle simples.
- **À escala:** cada animal tem o tamanho real aproximado (`src/config/animalSizes.js`), convertido com uma curva que mantém a ordem mas comprime os extremos: uma formiga continua visível (~0,45 m) e um dinossauro é muito maior do que um boi, que é maior do que um gato (gato ~0,9 m, vaca ~2,3 m, elefante ~4,6 m, T-Rex ~7,7 m, Apatossauro ~12 m; o jogador mede ~2 m). O tamanho do ovo (P/M/G/XL) multiplica por cima. Os grandes passeiam mais longe da vedação.
- **Rendimento** = base da raridade × tamanho × mutação × multiplicador de rebirth.
- **Mutações** (chance ao chocar; mudam o aspeto e multiplicam as moedas):
  - Dourado (x2): material metálico dourado;
  - Diamante (x3): cristalino e brilhante;
  - Arco-íris (x5): cor animada;
  - de evento: Bolo e Estrelado (ver Eventos).
- **Vender animais** para libertar espaço, com confirmação para Lendário ou superior (e para animais com mutação).
- **Inventário 🎒** para o excesso de animais (até 60; os do inventário **não dão moedas**, só os do cercado):
  - quando o cercado está cheio e se pousa um ovo, o animal que dá menos moedas vai sozinho para o inventário;
  - botão **"Pôr os melhores na base"**: o cercado fica com os animais que dão mais moedas (os ovos ficam onde estão);
  - pôr um animal no cercado, guardar um animal do cercado no inventário, vender um, ou **"Vender todos"** (com confirmação e aviso se houver raros);
  - abre-se no botão 🎒 do HUD ou na Loja da base ("Vender animais").
- **Caderneta** por zona (com miniaturas 3D): os animais por descobrir aparecem em silhueta "?". Completar todos os animais normais de uma zona dá +10% de moedas para sempre; completar os híbridos dá +25%. Mostra também quantos tens e as mutações já vistas de cada animal.

## 10. Fusões

- **Máquina de fusão na base:** junta 2 animais e dá um animal novo.
- Dois animais iguais dão a versão de raridade acima (um animal do grupo de raridade seguinte da mesma zona, sempre o mesmo para cada par; dois Míticos dão o secreto da zona; dois secretos dão um secreto maior). O tamanho é o maior dos dois.
- Pode usar animais do cercado e do inventário. Custa moedas (60% do valor de venda dos dois) e demora 6 s (também acaba com o jogo fechado).
- Misturas que não são iguais nem estão na tabela de híbridos **não funcionam** (a máquina explica porquê) — assim as regras ficam claras para o João.
- **Combinações específicas dão híbridos exclusivos,** definidos numa tabela no `CONFIG`. O aspeto é feito com o construtor de animais (cabeça de um + corpo do outro). Exemplos:
  - Gatinho Ronrom + Abelha Docinha = **Gatabelha**
  - Pinguim Patinador + Castor Trolha = **Pinguim Pedreiro**
  - Leão Juba + Periquito Tagarela = **Grifo**
  - Caniche Cabeleireiro + Leão Juba = **Leão Permanente**
  - Galinha Pedrês + Dragão do Mato = **Galidragão**
  - (há 18 híbridos em `CONFIG.hybrids`; a raridade do híbrido é uma acima da do pai mais raro e a zona é a mais alta dos dois)
- **A fusão demora alguns segundos,** com animação: a máquina abana e deita faíscas.
- **Pequena hipótese de "fusão perfeita"** (8%), em que o resultado sai com mutação. Alguns eventos aumentam essa sorte.
- Os híbridos só se obtêm por fusão e têm uma secção própria na caderneta.

## 11. Eventos

A cada 8–12 min de jogo (aleatório, configurável) começa um evento, com faixa no topo do ecrã e contagem decrescente (2–3 min).

- **Fornada da Avó:** chovem bolos por todo o mapa (boost de velocidade) e aparecem ovos com a mutação Bolo.
- **Noite do Tobias:** fica de noite e aparecem ninhos com animais Secretos e a mutação Estrelado.
- **Chuva de Ovos:** caem ovos do céu por todo o mapa.
- **Hora Dourada:** muito mais hipótese de mutação Dourado.
- **Intervalo da Novela:** todos os guardiões vão ver televisão e passa 1 min sem guardiões.
- **Visita Surpresa:** um familiar aparece na base com um ovo especial.

Os animais Secretos **só** aparecem durante eventos.

Pormenores (implementado, valores em `CONFIG.events`):
- o 1.º evento chega aos 4 min; a Novela dura 1 min, os outros 2–3 min;
- **Fornada da Avó:** 24 bolos pelo corredor e base (×1,5 de velocidade durante 8 s) e 40% dos ninhos com ovos da mutação Bolo (🎂);
- **Noite do Tobias:** noite em todo o mapa e 1 ninho por zona (até uma depois da mais longe visitada) com ovo Secreto, 20% deles com a mutação Estrelado;
- **Chuva de Ovos:** 16 ovos caem do céu; não têm dono, por isso **ninguém persegue** quem os apanha;
- **Hora Dourada:** a hipótese de Dourado ao chocar fica 6 vezes maior;
- **Intervalo da Novela:** os guardiões desaparecem (sem partidas, espantalhos nem aspiradores) e voltam no fim;
- Os eventos com ovos especiais (Noite do Tobias, Chuva de Ovos) dizem **em que zonas** apareceram (no aviso e na faixa do evento); na Noite do Tobias os ninhos com ovos Secretos têm uma estrela "⭐ SECRETO" a flutuar. Quando nasce um animal Secreto, o aviso diz de que zona é.
- **Visita Surpresa:** um familiar aparece na base com um ovo Épico/Lendário/Mítico (10% Secreto) da sua zona; carrega-se E ao pé dele e o ovo vai para o cercado;
- modo de teste (F9) tem botões para começar cada evento.

## 12. Ladrões (desligáveis)

- De vez em quando aparece um ladrão NPC (por exemplo, um guaxinim mascarado) que tenta levar um animal da base.
- **O jogador pode defender-se de duas formas:**
  - ativar o cadeado: uma cúpula de energia à volta da base durante 60 s, com tempo de recarga;
  - apanhar o ladrão (tocar-lhe) antes de ele fugir.
- Os rebirths aumentam a duração do cadeado.
- **"Modo calmo"** nas Definições, que desliga os ladrões.
- Para ser justo (implementado): o guaxinim só aparece se o jogador estiver perto da base (base ou zonas 1–2), se houver pelo menos 3 animais no cercado, e leva um dos animais que dão menos moedas. Entra pelo portão, demora 3 s a agarrar o animal e foge; tocar-lhe devolve o animal e dá uma recompensa. O cadeado (posto 🔒 na base) é uma cúpula de 60 s (+10 s por rebirth) com 3 min de recarga. Primeiro ladrão aos 6 min, depois a cada 6–10 min.

## 13. Rebirth

- **Tabela de 10 rebirths no `CONFIG`.** Cada um pede um valor em moedas + um animal específico (por exemplo, rebirth 1 = X moedas + 1 Lendário da zona 2).
- **Perde:** moedas, animais e ovos.
- **Mantém:** velocidade, caderneta, cosméticos e melhorias da piscina. O que se perde/mantém é configurável no `CONFIG`.
- **Ganha:**
  - multiplicador de moedas (x1,5 → x2 → x2,5 …);
  - +1 espaço no cercado;
  - +10 s de cadeado;
  - chapéu/rasto exclusivo;
  - itens novos na loja;
  - a partir do rebirth 3, um 2.º andar no cercado.
- **Ecrã de rebirth muito claro,** com ícones para o João perceber: "Vais perder isto" e "Vais ganhar isto".
- Animação de rebirth com explosão de luz e confetis.
- Implementado no Altar de Rebirth (posto ✨ na base ou botão Rebirth). O animal pedido é "da zona X com pelo menos esta raridade" (o jogo escolhe o que dá menos moedas). Os lugares comprados do cercado mantêm-se. Chapéus exclusivos: coroa, cartola, pirata, viking, mago, astronauta, auréola; rastos: estrelas, arco-íris, fogo (escolhem-se no Aspeto). Ovos novos na loja nos rebirths 1, 3, 5, 7 e 9.
- Equilíbrio (simulado): rebirths aos ~27 min, 1,1 h, 1,8 h, 3,3 h, 4 h, 5,2 h…; com eles o fim continua por volta das 5 h; os últimos rebirths são objetivos para depois do fim.

## 14. Interface e feedback

- **HUD:** jogador atual, moedas, moedas/s, velocidade, nº de rebirths e evento ativo.
- **Menus:** Loja, Mochila (inventário), Caderneta, Fusão, Piscina, Rebirth, Opções e Trocar — botões numa barra em baixo (Opções e Trocar no canto superior direito), cada um com o ícone e o **nome por baixo** (sempre visível). O rendimento no topo aparece como "💰 +54/s" a verde. Os avisos aparecem em baixo, acima da tecla E, para não taparem o estado do guardião.
- **Definições:** volume da música e volume dos sons (Não, Baixo, Médio, Alto), ler em voz alta, dificuldade, modo calmo, exportar/importar, apagar progresso.
- **Tutorial guiado no primeiro jogo** de cada perfil: um cartão com o passo (1 a 5), lido em voz alta, um farol amarelo por cima do sítio certo e uma seta por cima do jogador. Passos: apanhar um ovo na casa do Tobias → levá-lo ao cercado → carregar E para o pousar → esperar que choque → ir nadar à piscina. Avança sozinho; se o ovo cair, volta ao passo certo. Dá para saltar, e para repetir nas Definições.
- Confetis ao chocar, fundir e desbloquear zonas. **Animal novo** (nunca visto): aparece ao centro do ecrã, grande e sem fundo, a rodar 360°, com "NOVO!", o nome e a raridade na cor da raridade, durante ~2,6 s (não bloqueia o jogo). Ao chocar, a casca parte-se e o animal salta do ovo; os animais do cercado mostram de vez em quando "+moedas" a subir.
- Sons gerados com Web Audio API: passos baixinhos, "!" quando um guardião começa a perseguir, fanfarra ao desbloquear uma zona, som de fusão e de rebirth. Música ligada de origem: uma por zona, ecrã inicial, base, piscina, perseguição (acelera quando o guardião se aproxima), ladrão e uma por evento; toques curtos ao ser apanhado, ao escapar com o ovo, ao nascer um animal Épico ou melhor e no rebirth. Música e sons têm volumes separados.
- **Desempenho:** se o jogo andar abaixo de ~35 fps durante uns segundos, baixa a qualidade sozinho (resolução, depois sombras).

## 14.0.1 Presente fechado até ao Natal

- O jogo é oferecido antes do Natal mas **só abre a 25/12/2026 às 00:00 (hora de Portugal)**. Até lá aparece um presente 🎁 com "Este presente só abre no dia de Natal!" e uma contagem decrescente (dias, horas, min, seg).
- A hora vem **sempre da internet** (servidor do site; reservas timeapi.io e time.now), nunca do relógio do PC — mudar a data do computador não abre o jogo. Sem internet: "Liga à internet para ver se já é Natal".
- Quando chega a hora: "É Natal!", confetis e o jogo arranca. Depois de aberto uma vez, fica aberto nesse computador mesmo sem internet.
- No computador de desenvolvimento (localhost) abre sempre; `?testlock` mostra o bloqueio para testar.

## 14.1 Equilíbrio (afinado com testes automáticos)

- **Ritmo:** chegar ao fim (velocidade recomendada da Zona 8) deve levar **4 a 6 horas** de jogo, com a 2.ª zona por volta dos 10 min. Simulado (com os 151 animais): zonas 2–8 aos 11 min, 23 min, 46 min, 1,3 h, 2,1 h, 3,4 h e 5,3 h; 1.º animal aos ~40 s; ~15% dos roubos apanhados.
- **Preços exponenciais:** cada coisa custa vários minutos de rendimento da fase do jogo em que aparece (piscina ×4,8 por nível, equipamento ×6,5 por peça, cosméticos e ovos das zonas seguintes como objetivos de cada fase), para nunca ser fácil comprar tudo. As compras (piscina, equipamento, lugares) estão espalhadas pelo jogo, para as moedas importarem sempre; os 2 últimos níveis da piscina e as 2 últimas peças de equipamento são objetivos para depois de chegar ao Tio.
- A piscina dá velocidade a um ritmo constante (não cresce com a própria velocidade, senão dispara no fim); as melhorias multiplicam-na (até ×4 os níveis e ×2,9 o equipamento).
- **Fugas:** com a velocidade recomendada de uma zona, os ovos P/M dos ninhos perto da entrada escapam, os G são arriscados e os XL quase nunca; os melhores ninhos (perto do guardião) pedem mais velocidade. Com a velocidade da zona anterior és apanhado quase sempre.
- **Quem foge com um ovo de outra zona é ignorado** pelos outros guardiões (não dá para parar a meio de uma fuga); continuam a vigiar quem passa sem ovo.
- Ferramentas e números em `tools/balance/` e na DT-21 de `docs/decisoes-tecnicas.md`.

## 15. Entrega por fases

Entregar o ficheiro **completo e funcional** no fim de cada fase:

1. **Base técnica:** cena Three.js, personagem e câmara, ecrã de perfis + gravação, base, Zona do Tobias, roubar → chocar → moedas, piscina.
2. **Zonas 2–4** (Bisavó, Avó, Avô Torrinha), com as mecânicas dos guardiões.
3. **Zonas 5–8** (Avô Batista, Mãe, Pai, Tio), com o Tio como boss final.
4. **Caderneta, loja, mutações e fusões.**
5. **Eventos, ladrões e rebirth.**
6. **Polimento:** tutorial, sons, animações, afinação do equilíbrio e do desempenho.

No fim de cada fase diz-me como testar (incluindo os atalhos F9) e o que ficou por fazer.

---

## A preencher antes de enviar

- [x] Aspeto de cada familiar (modelos do pack CUTES, recoloridos — ver `src/config/family.js`):
  - Bisavó: cabelo preto e branco, baixa;
  - Avó: cabelo preto, óculos (e avental);
  - Avô Torrinha: cabelo grisalho, careca em cima;
  - Avô Batista: cabelo grisalho, baixo (e capacete de obra);
  - Mãe: cabelo castanho comprido;
  - Pai: cabelo e barba;
  - Tio: óculos, barba, pouco cabelo.
- [ ] Opcional: frases da Bisavó e do Avô Batista (as que lá estão são exemplos)
