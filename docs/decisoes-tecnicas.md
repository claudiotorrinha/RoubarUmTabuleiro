# Decisões técnicas — Roubar um Tabuleiro

Registo das decisões de arquitetura (formato ADR curto: contexto → decisão → consequências).
Os requisitos do jogo estão em [`../prompt-jogo-sobrinhos.md`](../prompt-jogo-sobrinhos.md). Quando uma decisão muda o comportamento do jogo, a secção respetiva do prompt também é atualizada.

---

## DT-01 · Módulos ES nativos, sem bundler nem npm
- **Contexto:** o jogo vai ser publicado no GitHub Pages (só ficheiros estáticos). Queremos código bem organizado, mas sem ferramentas que obriguem a um passo de build.
- **Decisão:** `index.html` carrega `src/main.js` com `<script type="module">`. Cada sistema é um módulo ES em `src/`. Não há `package.json`, bundler nem transpilação.
- **Consequências:** o que está no repositório é exatamente o que é servido. Os módulos não funcionam em `file://`, por isso localmente é preciso um servidor estático (ver DT-03). Os browsers alvo (Chrome/Edge/Firefox recentes) suportam tudo o que é usado.

## DT-02 · Three.js com versão fixa por CDN e import map
- **Contexto:** precisamos de 3D sem instalar dependências.
- **Decisão:** import map em `index.html` aponta `three` para `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` e `three/addons/` para os exemplos da mesma versão (`GLTFLoader`, `SkeletonUtils`). Nenhuma outra biblioteca.
- **Consequências:** atualizar o Three.js é mudar uma linha e testar. Sem internet o jogo não arranca (aceitável para GitHub Pages).

## DT-03 · Desenvolvimento local com servidor estático
- **Decisão:** `python -m http.server 8000` (ou `npx serve`) na raiz do projeto e abrir `http://localhost:8000`. Existe uma configuração em `.claude/launch.json`.
- **Consequências:** nada de server-side; o servidor só serve ficheiros.

## DT-04 · Estrutura de pastas por domínio
```
src/
  main.js        arranque e orquestração (classe Game)
  config/        CONFIG dividido por domínio; config/index.js junta tudo
  core/          infraestrutura sem regras de jogo: loop, event bus, input, som, voz, rng, storage
  state/         modelo do perfil (versão + migrações) e gravação
  world/         cena/renderer, mapa, base, colisões, placas
  player/        avatar, jogador, câmara, interações (tecla E)
  guardians/     classe base Guardian + um ficheiro por guardião
  zones/         classe base Zone + um ficheiro por zona
  eggs/          ovos, ninhos, cercado/choque
  animals/       modelos .glb (models.js), construtor procedural por receita, animação idle, rendimento
  pool/          piscina (ganho automático de velocidade, melhorias)
  ui/            HUD, menus, perfis, editor de avatar, definições, balões, painel F9
```
- **Regra:** dados de equilíbrio só no `config/`; a lógica lê o `CONFIG` e nunca tem números "mágicos" de jogo.
- **Regra:** módulos de `core/` não importam nada de jogo.

## DT-05 · Comunicação entre sistemas por event bus
- **Contexto:** muitos sistemas reagem aos mesmos momentos (ovo chocou → som, confetis, gravar, HUD).
- **Decisão:** `core/events.js` exporta um `bus` com `on/off/emit`. Eventos principais: `egg:picked`, `egg:delivered`, `egg:hatched`, `player:caught`, `coins:collected`, `pool:length`, `profile:changed`, `toast`.
- **Consequências:** os sistemas ficam desacoplados; novos sistemas (eventos, ladrões, rebirth) só subscrevem eventos.

## DT-06 · Ciclo de jogo único
- **Decisão:** um `requestAnimationFrame` em `core/loop.js`, com `dt` limitado a 50 ms (evita saltos quando o separador volta a ficar ativo). Cada sistema expõe `update(dt)`.
- **Tempo real vs. tempo de jogo:** chocar ovos usa `Date.now()` (para continuar offline); timers de jogo (reset dos ovos, guardiões) usam `dt`.

## DT-07 · Gravação em `localStorage`, versionada
- **Chaves:** `rut:profile:pedro`, `rut:profile:joao` (um perfil cada). (`rut:records` deixou de ser usado quando a piscina perdeu o minijogo.)
- **Formato:** JSON com campo `version`; `state/profile.js` tem `migrate()` que completa campos em falta com valores por omissão, para gravações antigas nunca partirem o jogo.
- **Quando grava:** a cada 10 s (`CONFIG.game.autosaveSeconds`), ao chocar, ao trocar de jogador e quando o separador fica escondido (`visibilitychange`/`pagehide`).
- **Cópia de segurança:** exportar/importar ficheiro `.json`.

## DT-08 · Colisões simples, sem motor de física
- **Decisão:** colisões em caixas alinhadas aos eixos (AABB) no plano XZ, com altura (`top`) para poder subir/aterrar em cima de objetos. O jogador é um círculo. Gravidade e salto feitos à mão.
- **Câmara:** raycast do alvo para a câmara contra os meshes marcados como "bloqueiam câmara" (paredes) para não atravessar paredes.
- **Consequências:** leve e previsível; objetos redondos usam caixas aproximadas.

## DT-09 · Desempenho
- Uma única `DirectionalLight` com sombras, cuja câmara de sombra segue o jogador (mapa comprido).
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`.
- `InstancedMesh` para elementos repetidos (relva, vedações, etc.).
- Lógica dos guardiões só corre quando o jogador está perto da zona (`CONFIG.game.guardianActiveDistance`).
- Geometrias/materiais partilhados em cache quando repetidos.

## DT-10 · Animais e personagens procedurais
- **Atualizado por DT-16:** os animais e guardiões passam a usar modelos `.glb` quando existem; a receita fica como alternativa.
- **Decisão original:** sem modelos/texturas externas. `animals/builder.js` monta um animal a partir de uma **receita** (corpo, cabeça, orelhas, cauda, patas, asas, cores, acessório). Avatar e guardiões são montados com primitivas do Three.js.
- Placas e textos 3D usam texturas geradas em `<canvas>`.

## DT-11 · UI em HTML/CSS por cima do canvas
- HUD, menus e balões são DOM; balões de fala são posicionados projetando a posição 3D do guardião para o ecrã.
- Botões grandes com ícones (emoji) e texto curto, para o João (7 anos).
- "Ler em voz alta" usa `speechSynthesis`, só com vozes de Portugal (ver DT-19).

## DT-12 · Caminhos relativos
- Todos os caminhos são relativos (`./src/...`), para funcionar em `https://<utilizador>.github.io/<repositório>/`.

## DT-13 · Funcionalidades futuras como "Em breve"
- Na Fase 1 as zonas 2–8 existem no mapa (troço do corredor e placa) mas estão vazias, e os pontos da base de fases futuras (fusão, cadeado, loja de ovos, altar) aparecem com placa "Em breve". Assim o mapa e a gravação já têm a forma final e as fases seguintes só acrescentam módulos.

## DT-14 · Mapa num único corredor, sem portões
- **Contexto:** a ideia é que as zonas fiquem todas seguidas, como num corredor, e que se possa ir a qualquer zona; a velocidade decide se se consegue fugir do guardião, não se se pode entrar.
- **Decisão:** `WorldMap` constrói um corredor ao longo de +Z (`CONFIG.mapLayout`: largura, comprimento de cada zona, abertura entre zonas). Cada `ZoneLayout` é um troço; as coordenadas locais `(u, v)` mantêm-se (u = da entrada para o fundo), por isso o conteúdo das zonas não depende da posição no mapa. `zones[i].minSpeed` passa a ser velocidade **recomendada**.
- **Perseguição:** a classe base `Guardian` dá a todos os guardiões `isThief()`, `thiefReachable()` (a base é segura), `chaseSpeed` (velocidade de um jogador com a velocidade recomendada × `guardianChaseFactor`) e `travelTowards()`, que passa pelas aberturas do corredor com `WorldMap.waypoint()` em vez de pathfinding. O evento `egg:picked` chama `onEggStolen()` no guardião da zona. Um guardião ocupado (`busy`) continua a pensar mesmo longe da sua zona.
- **Consequências:** zonas novas só têm de implementar `onEggStolen()`/`think()`; o equilíbrio de dificuldade ajusta-se em `guardianChaseFactor`, `guardianWakeMin/Max` e `minSpeed`. O jogador apanhado volta à base (não à entrada da zona, que agora pode ficar ao lado do guardião anterior).

## DT-15 · Cercado livre, rendimento automático e piscina sem minijogo
- **Cercado:** o perfil continua a guardar `slots` (a capacidade é `slotsCount`), mas cada slot tem agora a posição `{ x, z }` dentro do retângulo `PEN` (`world/base.js`). O ovo fica onde o jogador o pousa (E dentro do cercado); os animais escolhem pontos ao acaso dentro da vedação e andam até lá (`Hatchery.#wander`), sem física. Perfis antigos sem posição recebem uma ao acaso.
- **Rendimento:** `Hatchery.update` soma o rendimento direto a `profile.coins` (em inteiros); os ganhos offline também. `pendingCoins` foi removido (migração v1 → v2 soma-o às moedas). Cada animal tem uma etiqueta 3D com o rendimento por segundo.
- **Piscina:** sem estado de jogador próprio: `player.swimming` só abranda o andar (`pool.swimSpeedFactor`) e `Pool.update` (chamado depois do `player.update`) aplica a pose de natação e soma `gainPerSecond()` à velocidade. A colisão da água só está ativa com um ovo nas mãos.
- **Rato:** o menu de contexto é bloqueado em toda a página e as teclas/arrasto são limpos em `blur`/`visibilitychange`, porque um menu de contexto aberto engolia o `keyup` e o boneco ficava a andar sozinho.

## DT-16 · Modelos 3D (.glb) para animais e guardiões
- **Contexto:** os animais feitos com primitivas não eram bonitos o suficiente.
- **Decisão:** modelos low-poly gratuitos (CC0 / CC BY) em `assets/models/`, declarados em `CONFIG.animals[id].model` (`file`, `size`, `yaw`, `idle`, `walk`). **Preferência: Kenney Cube Pets** (`assets/models/kenney/`, CC0, todos com animações idle/walk/run/…, estilo aos cubos como o avatar); Poly Pizza (`assets/models/animals/`) só para animais que a Kenney não tem (rato, hamster) e para o Tobias siamês. `animals/models.js` carrega-os todos uma vez antes de montar o mundo (`preloadModels`), e `instantiateModel` devolve cópias (com `SkeletonUtils.clone`, para modelos com esqueleto) normalizadas: maior dimensão = `size`, base em y = 0, frente em +Z. Se tiverem animações, há um `AnimationMixer` com idle/andar; `IdleAnimator.setMoving` troca entre elas. Sem animações, o saltitar procedural continua.
- **Fallback:** se um ficheiro não carregar, `buildAnimal` usa a receita; o jogo nunca deixa de arrancar por causa de um modelo.
- **Créditos:** `assets/CREDITS.md` lista autor, link e licença de cada modelo (obrigatório para CC BY).
- **Ferramenta:** `tools/model-preview.html?files=…&dir=…` mostra modelos lado a lado com uma seta para +Z, para escolher e acertar `yaw`/`size`.
- **Consequências:** ~4 MB de modelos (todos carregados no arranque, incluindo os das zonas futuras); cada modelo novo é ficheiro + linha no CONFIG + linha nos créditos.

## DT-17 · Familiares como guardiões (`PersonGuardian`)
- **Decisão:** os guardiões das zonas 2–8 estendem `guardians/person.js`: boneco de `buildPerson` com o aspeto de `CONFIG.family`, poses sentado/de pé, e a **perseguição ao ladrão comum a todos** (estados `alert → chase → fetch/lost → goHome`). Cada familiar só implementa a sua mecânica em `atHome(dt)` (com sub-modos próprios em `this.mode`) e, se precisar, `onCatch()` (a Avó emite `player:caught` com `soft`, e o `main.js` não manda o jogador para a base).
- **Movimento:** `Guardian.moveTowards` tem um desvio simples: se um móvel não o deixa avançar durante 0,25 s, contorna para o lado durante 0,8 s. Com `WorldMap.waypoint` (aberturas do corredor) chega para salas abertas, sem pathfinding. O regresso ao lugar termina a 1,6 m, porque o lugar pode estar dentro de um móvel (cadeira, poltrona).
- **Obstáculos genéricos** na classe `Zone`: `addPatch` (mancha no chão que chama `onStep` — abrandar com `addModifier`, escorregar com `player.slip`) e `addRoller` (objeto a rolar que empurra e atordoa).
- **Coordenadas:** `Zone.solid(u, v, du, dv, h)` — `du` ao longo de u (da entrada para o fundo), `dv` de lado a lado.

## DT-18 · Servidor local sem cache
- **Contexto:** com `python -m http.server` o browser guardava ficheiros em cache e, depois de mudanças, podia misturar um `index.html` antigo com módulos novos — o jogo ficava parado sem erro visível.
- **Decisão:** `tools/serve.py` (o mesmo servidor, com `Cache-Control: no-store`, HTTP/1.1 e uma fila de 128 ligações) é o servidor de desenvolvimento (`.claude/launch.json`). O `index.html` mostra no ecrã qualquer erro de arranque — incluindo ficheiros que não carregaram (listener `error` em *capture*) — e um aviso se o arranque passar de 25 s; o carregamento dos modelos tem um tempo-limite de 10 s.
- **Causa real do bloqueio:** o `http.server` do Python só aceita 5 ligações em fila; o jogo pede ~60 módulos ao mesmo tempo, algumas ligações eram recusadas (`ERR_CONNECTION_REFUSED`), um módulo não carregava e o jogo ficava em "A carregar…" sem erro visível. O GitHub Pages não tem este problema.

## DT-19 · Voz só em português de Portugal
- **Contexto:** a versão anterior aceitava qualquer voz `pt*` quando não havia `pt-PT`; no Chrome a única voz portuguesa é "Google português do Brasil", por isso lia com sotaque do Brasil.
- **Decisão:** `core/speech.js` só escolhe automaticamente vozes de Portugal (`lang` pt-PT/pt_PT ou nome com "Portugal"), ordenadas com as naturais/online primeiro (as do Microsoft Edge, ex. Raquel e Duarte). Sem voz de Portugal **não lê**. Não há escolha de voz nas Definições (é sempre pt-PT).
- **Consequências:** no Chrome sem vozes de Portugal instaladas a leitura fica desligada na prática; ao ligar a opção aparece um aviso (usar o Edge, que já traz vozes de Portugal).

## DT-20 · Zonas 5–8 e desempenho com o mapa completo
- **Familiares:** `AvoBatista` (movimento de carrinho: rumo com velocidade de viragem limitada, mais rápido em reta), `Mae` (raio à volta dela; a roupa estendida tapa a vista por interseção de segmentos), `Pai` (ciclo de atividades com ícone `idleClass`; webcam = cone atrás dele, e o ecrã do portátil é uma `WebGLRenderTarget` 160×100 renderizada a cada 3 frames só nessa fase; apanhar → `player:caught` com `haircut`), `Tio` (paciência, partidas geridas pela zona, ralhete com onda, "BUH!", arbustos que escondem).
- **Cortes malucos:** novos penteados em `CONFIG.avatar.hairStyles` com `crazy: true`; `profile.avatar.tempHaircut = { style, until }` e desbloqueio em `profile.unlocked.hair`.
- **Altura:** as interações (tecla E) ignoram coisas a mais de 1,6 m de altura do jogador (ninhos nos andaimes); `addNest(u, v, luck, y)`.
- **Anoitecer:** `world.setDusk(k)` mistura céu, nevoeiro e luzes; o `main.js` calcula `k` pela distância ao Mato do Tio.
- **Desempenho:** com as 8 zonas montadas o frame subiu para ~12 ms; as zonas, guardiões (quando não estão a perseguir) e ninhos a mais de `CONFIG.game.zoneDrawDistance` (95 m em Z) deixam de ser desenhados — volta a ~5 ms. Os ninhos longe continuam a voltar a encher.
- **Câmara:** tirou-se a viga por cima da entrada das zonas (tapava a câmara quando o jogador acabava de entrar).

## DT-21 · Equilíbrio com testes automáticos (`tools/balance/`)
- **Contexto:** os valores iniciais eram palpites. Medidos, davam o fim do jogo em 24 min, velocidades absurdas e perseguições que dependiam mais da geometria do que da velocidade.
- **Testes de fuga no jogo verdadeiro** (`chase-test.js`, corre na consola do browser): para cada zona, ninho (perto da entrada / melhor), tamanho de ovo e nível de velocidade ("fraco" = recomendada da zona anterior, "certo" = da zona, "forte" = da seguinte), rouba e foge para a base com o motor, colisões, guardiões e obstáculos reais. O fugitivo usa A* numa grelha de 1 m feita com as colisões e evita as manchas no chão e a zona do guardião (como um jogador que sabe o que faz). `tuneZone` procura o `chaseFactor` de cada zona que mais se aproxima das metas (`TARGETS`). Sem desenhar, ~1 ms por fuga.
- **Simulador de progressão** (`economy-model.mjs`, `economy-sim.mjs`, `speed-curve.mjs`; Node 22 com `--experimental-default-type=module`, importa o CONFIG real): um jogador que vai à zona mais alta para a qual tem velocidade, rouba (sucesso pela tabela medida, `escape-table.json`), choca, recebe rendimento, nada parte do tempo e compra a coisa mais barata. `tune-economy.mjs` faz procura aleatória com uma estrutura fixa (só preços, ganho base e rendimento por zona), porque a procura livre encontrava atalhos (tudo de graça ou impossível de comprar).
- **Decisões que saíram dos testes:**
  - os guardiões ignoram quem foge com um ovo de outra zona (`Guardian.playerAvailable`);
  - o Pai tem a sala ao fundo e o Tio sai do covil para pregar partidas (antes, os melhores ninhos eram impossíveis);
  - a Bisavó está a meio da sala e as linhas no chão são curtas;
  - a piscina tem ganho constante (`gainPerSpeed: 0`) e preços explícitos;
  - as velocidades recomendadas (0, 18, 32, 65, 125, 240, 450, 850) e o rendimento por zona (×1,8 de zona para zona) foram ajustados à curva de velocidade de um jogador simulado, para o fim chegar por volta das 5 h (pedido: 4–6 h).
- **Como repetir:** depois de mudar mecânicas ou mapas, correr `runChaseTests`/`tuneZone` no browser, atualizar `escape-table.json` e correr `speed-curve.mjs` em Node.
- **Correção encontrada pelos testes:** o `guardian.js` tinha métodos duplicados (o `chaseSpeed` antigo anulava o novo).

## DT-22 · Eventos, ladrões e rebirth (fase 5)
- **Eventos** (`events/events.js`, `EventManager`): um temporizador de tempo de jogo; cada evento tem `#starters`/`#updaters`/`#enders`. Outros sistemas só perguntam ao gestor: `mutationBoosts` (Hora Dourada → `rollMutation(…, { boosts })`), `guardiansOff` (Novela → `Zone.update` não atualiza guardiões nem perigos) e `night` (Noite → `world.setDusk`). Ovos com mutação de evento levam `egg.mutation`, que o choque respeita. Os ovos da Chuva usam um "ninho" sem dono (`zone: -1`), por isso nenhum guardião os reclama.
- **Ladrões** (`thieves/thieves.js`): caminho por pontos fixos (entrada da base → portão do cercado), sem colisões; o cadeado é uma cúpula que o ladrão não atravessa. Desligado com `settings.calm`.
- **Rebirth** (`state/rebirth.js` lógica pura, `ui/rebirth.js` ecrã): tabela em `CONFIG.rebirths`; o multiplicador entra em `animalIncome` (`rebirthMultiplier`). O simulador de economia faz rebirths (um jogador que vai buscar o animal pedido quando já tem metade das moedas); com isso o fim continua nas ~5 h.
- **Modelos em dois tempos:** com ~18 MB de modelos, o arranque só espera pelos das zonas 1–2, do Tobias e do guaxinim (`preloadModels(extra, modelFiles([0, 1]))`, ~1,4 s); os outros carregam a seguir e o evento `models:ready` refaz o cercado e limpa as miniaturas.
- **Correção:** os objetos que rolam (`Zone.addRoller`, novelos) só eram posicionados quando a zona estava ativa — até lá ficavam na origem do mapa, no meio do cercado. Agora começam no sítio certo.


## DT-23 · Catálogo de 151 animais, grupos por raridade e carregamento por zona
- **Contexto:** com 8 packs de modelos (Quaternius CC0, Poly Pizza, Kenney), havia modelos para muito mais do que 5 animais por zona. Regra pedida: usar todos os modelos, sem repetir nenhum.
- **Decisão:** `zone.animals` passou de lista de 5 para `{ comum:[…], raro:[…], epico:[…], lendario:[…], mitico:[…] }` (10 a 33 por zona, 151 no total com os secretos). O ovo sorteia a raridade como antes e depois um animal ao acaso do grupo (`eggs.js`: `tierSpecies`, `zoneSpecies`, `speciesRarity`). A fusão de dois iguais dá o animal do grupo seguinte na posição `índice % tamanho do grupo` (determinista, para a máquina mostrar o resultado antes). A caderneta agrupa por raridade.
- **Nomes mudados:** `CONFIG.renamedAnimals` (antigo → novo); `profile.migrate` converte cercado, inventário, fusão e coleção.
- **Ficheiros:** os modelos novos ficam em `assets/models/animals/<id>.glb` (nome = id do animal, porque dois packs tinham ficheiros com o mesmo nome). Orientação verificada com `tools/model-preview.html?side=1`; os poucos virados ao contrário têm `yaw`.
- **Carregamento:** ~57 MB de modelos. O arranque espera só pelas zonas 1–2; depois carrega zona a zona (`modelFiles([z])`) e emite `models:ready` por zona, para a zona seguinte estar pronta cedo.
- **Consequências:** completar a caderneta é bem mais longo (bom para o objetivo das 4–6 h). Os créditos de parte dos modelos do Poly Pizza ficam por identificar até à fase final (lista em `assets/CREDITS.md`).

## DT-24 · Polimento (fase 6): tutorial, efeitos, som e qualidade automática
- **Tutorial** (`ui/tutorial.js`): máquina de estados com 5 passos que avança com eventos do bus (`egg:picked`, `egg:hatched`, `pool:enter`) e com a posição do jogador (dentro/fora do cercado). Não grava o passo: ao arrancar deduz-o do perfil (ovo no cercado → "espera"; já chocou → "piscina"). Farol 3D + seta própria; quando o jogador leva um ovo, usa-se a seta do cercado que já existia.
- **Efeitos no cercado** (`eggs/hatchery.js`): o animal novo cresce com *ease-out-back* e roda; 10 bocados de casca com gravidade; "+moedas" flutuantes (um animal ao acaso a cada 2,2 s) com etiquetas DOM e animação CSS. Sem custo quando não acontece nada.
- **Música**: agendamento à frente com o relógio do `AudioContext` (o `setInterval` só acorda o agendador), para não haver atrasos. O modo tenso liga-se quando um guardião persegue o jogador (`audio.setTension`). O "!" de alerta toca em `Guardian.setState('chase')`.
- **Qualidade automática**: a média do tempo por fotograma é vigiada; abaixo de ~35 fps durante 4 s baixa um degrau (`world.lowerQuality`: resolução 1× → sombras PCF 1024 → sem sombras). Só desce, nunca sobe (evita oscilar).
- **Desempenho medido:** a lógica do jogo gasta ~1,5 ms por fotograma; o resto é desenho (~10 ms com 16 animais animados no cercado, ~165 draw calls).
- **Equilíbrio:** o modelo da economia passou a sortear a espécie dentro do grupo de raridade (caderneta mais difícil de completar); o fim continua nas ~5,3 h.

## DT-25 · Familiares com modelos do pack CUTES
- **Contexto:** os familiares eram bonecos de blocos com cores inventadas. O pack CUTES (Poly Pizza) tem pessoas cabeçudas animadas (Idle/Walk/Sprint) no mesmo estilo do jogo.
- **Decisão:** `guardians/modelPerson.js` monta o familiar a partir do `.glb` e devolve a mesma interface do boneco de blocos (`{ group, body, parts }`), por isso as mecânicas das zonas não mudaram:
  - `parts.armL/armR/legL/legR/head` são pivôs invisíveis; depois da animação do modelo, as mãos/pés (estes bonecos não têm braços nem pernas) rodam à volta deles e a cabeça recebe a rotação extra (no espaço do corpo). Os ossos mexidos voltam à pose de repouso antes da animação, para nada se acumular;
  - andar: em vez de `animateWalk`, `setGait(velocidade)` troca Idle/Walk e ajusta o ritmo;
  - **cores:** todos os modelos usam a mesma textura-paleta 8×4; `recolor` desloca as UV de uma célula para outra (com filtros: só um osso, ou só a parte de cima da cabeça — normal "para cima" no espaço do mundo — para carecas e cabelo curto);
  - acessórios (óculos, barba, capacete, avental) presos ao osso da cabeça/corpo, num grupo com os eixos do corpo; a caixa da cabeça calcula-se a partir dos vértices desse osso.
- **Notas:** o GLTFLoader tira os pontos aos nomes dos ossos (`Hand.L` → `HandL`). Os modelos dos familiares (5 ficheiros, ~1,4 MB) carregam no arranque. Se um não carregar, usa-se o boneco de blocos (os campos antigos de `CONFIG.family` ficam como recurso).

## DT-26 · Apanhado → entrada da zona (não a base)
- **Decisão:** depois da animação de apanhado, o jogador reaparece em `guardian.layout.entrance` (o Pai passa antes pela cadeira de barbeiro). A Avó continua diferente: o abraço não te tira do sítio.
- **Porquê:** voltar à base obrigava a refazer o corredor todo; à entrada pode tentar logo outra vez.
- **Equilíbrio:** o modelo da economia passou a não contar o caminho base → zona na tentativa seguinte a uma captura; o fim continua nas ~5,2 h.

## DT-27 · Postos da base como estruturas; ovo no chão ao ser apanhado
- **Postos** (`world/stations.js`): cada builder devolve `{ group, solids, update(dt, t, state) }` em coordenadas locais (frente +Z); a `Base` roda-o 90° para o cercado, recua-o 0,6 m (para o raio de interação continuar a apanhar o jogador à frente) e converte `solids` em colisores AABB (largura ↔ fundo). Estado vindo de fora: `altarReady` (`rebirthCheck`, de 0,5 em 0,5 s) e o cadeado (`thieves.lockLeft/lockCooldown`). Lojista e segurança são modelos CUTES (`STATION_MODELS`, carregam no arranque); sem eles, o posto funciona na mesma. As placas dos postos saíram; o nome flutua a 7 m.
- **Ovo ao ser apanhado:** `nests.drop(carry, pos, CONFIG.game.caughtEggSeconds)` (30 s) em vez de devolver ao ninho; a contagem aparece por cima do ovo. Exceção: Avó (apanhado "suave", fica no sítio) — o ovo volta ao ninho.
- **Sem placas (adenda):** as restantes placas (`makeSign`) também saíram: bandeiras na entrada da base (cor = `profile.avatar.shirt`, lida de 0,5 em 0,5 s), ovos gigantes nos postes do portão do cercado, cadeira de nadador-salvador na piscina, semáforos nos pilares das entradas das zonas (`map.#updateEntrances`, usa `layout.belowSpeed`) e poste de barbeiro (textura em canvas com `offset` animado em `onBeforeRender`). Os nomes passam a etiquetas que só aparecem perto (base/zona em alturas diferentes para não se taparem). `makeSign` fica só para as caixas dos jogos da consola do Pai (adereços).

## DT-28 · Acabamentos de interface (crítica de design)
- **HUD:** botões da direita com o nome por baixo (sem tooltip); Fusão = 🧪; rendimento "💰 +x/s" a verde; avisos em baixo (acima da tecla E) para não taparem o estado do guardião.
- **Loja:** miniaturas 3D dos ovos (padrão da zona) e de um cercado com "+", com o mesmo renderizador das miniaturas dos animais (`ui/thumbnails.js` → `objectThumb`, `eggThumb`, `penThumb`).
- **Caderneta:** um grupo por raridade com título na cor da raridade e contagem "x / n".
- **Zonas:** chão com padrão desenhado em canvas a partir da cor da zona (`CONFIG.zones[].floorPattern`: planks/checker/tiles/carpet/carpetGrid/dirt/grass) e janelas/quadros/rodapé nas paredes laterais das zonas interiores (`world/decor.js`), sem colisões.
- **Correção:** o `.glb` da Vespa tinha pesos de esqueleto NaN em 3 vértices → caixa NaN → modelo invisível e miniatura vazia. O carregador (`models.js`) passou a corrigir esses pesos; verificado que os 151 animais têm medidas válidas.

## DT-29 · Animais à escala
- **Decisão:** `config/animalSizes.js` tem o tamanho real (medida maior, m) dos 151 animais; `gameSize(real) = clamp(1,2 · real^0,75, 0,45, 12)` dá o `model.size` (aplicado em `config/index.js`). No cercado já não há o fator fixo ×1,3; fica só o P/M/G/XL. A etiqueta usa a altura real do modelo (`built.height`) e os animais grandes escolhem destinos com margem = metade do tamanho (até 10 m).
- **Híbridos:** a cabeça é escalada para a altura do corpo antes do corte, porque os pais podem ter tamanhos muito diferentes.
- **Miniaturas** não mudam (normalizam pela caixa).

## DT-30 · Linguagem visual "anúncio japonês / TV de variedades"
- **Porquê:** a UI parecia genérica (cartões brancos, sombras suaves). Pedido: divertido e intenso, estilo anúncios japoneses, com texto em português.
- **Tokens** (`:root` em `styles/main.css`): amarelo `#ffe600`, magenta `#ff2e88`, ciano `#00d1ff`, laranja, verde-ácido, vermelho, roxo; contorno `3px solid #111`; sombra dura `4px 4px 0 #111` (sem desfoque); padrões só em CSS (meios-tons, riscas, `repeating-conic-gradient` para explosões e linhas de velocidade).
- **Fontes:** Dela Gothic One (títulos, números, botões) e M PLUS Rounded 1c (texto), do Google Fonts (`index.html`, `display=swap`); se não carregarem, Arial Black / Trebuchet. Ambas têm os acentos portugueses.
- **Regra de intensidade:** menus e ecrãs no máximo (explosão a rodar nos perfis, faixa às riscas no título dos menus com a cor de cada um — `menus.js` escolhe-a pelo ícone do título —, "Apanhado!" com linhas de velocidade, onomatopeias `hud.burst('UAU!')`); o HUD usa o mesmo estilo mas sem padrões por trás dos números e sem animação contínua (só um "pulinho" quando as moedas sobem muito).
- **Notas:** fundos gigantes dos ecrãs em `position: fixed` (senão criavam scroll); texto com contorno via `-webkit-text-stroke` + `paint-order: stroke fill`.

## DT-31 · Loja alargada, boosts, portal e regresso dos guardiões
- **Boosts** (`state/boosts.js`): `profile.boosts = { id: segundos }`, descontados em `#updateGameplay` (só com o jogo aberto). Efeitos ligados nos sítios certos: `player.walkSpeed` (velocidade), `totalIncome` (moedas; `totalIncome(p, { boosts: false })` para preços), `Nest` ao sortear ovos (sorte) e `Guardian.playerAvailable/thiefReachable` (disfarce — todos os guardiões passam por aí). Preço = `max(min, rendimento sem boosts × incomeSeconds)`, para manter o valor ao longo do jogo.
- **Loja** (`ui/menus.js#shop`) por secções; guarda a posição do scroll ao comprar. Mochila: `profile.inventoryBonus` (+10, preço ×2,2). Cosméticos: `hats[].shop`, `avatar.shopShirts`, `trails[].shop`, desbloqueados em `profile.unlocked` (o editor só mostra o que se tem).
- **Portal** (`world/stations.js#buildPortal`, `ui/portal.js`): só zonas com a velocidade recomendada e sem ovo nas mãos; preço `max(minPrice[i], rendimento sem boosts × incomeSeconds[i])`, com os segundos a crescer por zona (3 → 90 s), para uma zona mais difícil custar sempre mais.
- **Guardiões:** `returnSpeed` 3,2 → 9,6 (Tobias 3 → 9); `Guardian.homeStuck()` põe-nos no lugar se, a voltar, ficarem 2,5 s sem se aproximar 0,5 m (ex.: poltrona do Avô Torrinha dentro de um colisor).
- **Eventos:** `active.zones` guarda onde caíram ovos especiais; aparece no aviso, na faixa e em estrelas por cima dos ninhos com Secretos.

## DT-32 · Diário: missões diárias e prémio por entrar
- **Estado** (`state/daily.js`): `profile.daily = { date, missions, bonusClaimed }` e `profile.login = { lastDate, step }`. A data é local ("AAAA-MM-DD"); quando muda, as missões sorteiam-se com um gerador semeado por `perfil:data` (as mesmas o dia todo, mesmo recarregando). Nível dos alvos pelo progresso (`maxZone`, rebirths).
- **Progresso** vem dos eventos que já existiam (`egg:picked`, `egg:hatched`, `fusion:done`, `player:caught`) e de um novo `egg:delivered` (ovo pousado no cercado); nadar e ganhar moedas contam a cada fotograma em `#updateGameplay`.
- **Prémios** (`config/daily.js`): moedas = `max(min, rendimento sem boosts × segundos)`; boosts dados somam tempo; ovos vão para o cercado (se estiver cheio, viram moedas). O ciclo de 7 dias não reinicia se o jogador faltar.
- **UI** (`ui/daily.js`): o prémio do dia aparece sozinho 2 s depois de entrar (não durante o tutorial nem por cima de outros menus); o botão 📋 tem um contador de prémios pendentes (`pendingCount`).

## DT-33 · Guardiões gigantes e destaque de animal novo
- **Escala:** `GUARDIAN_SCALE = 2.7` em `guardians/person.js` (era 1,2) e `TOBIAS.scale = 3.7` (era 3), para ficarem ≥ 2× a altura do jogador (~2,2–2,3 m). O balão de fala usa a altura real (`2,05 × escala × heightMult + 0,9`). Raio de colisão e distância de apanhar não mudaram (a jogabilidade e os testes de fuga continuam válidos); visualmente os gigantes sobrepõem-se um pouco aos móveis onde se sentam.
- **Destaque:** `ui/thumbnails.js#animalTurntable` gera 16 imagens do animal a rodar com enquadramento fixo (esfera envolvente). Só a 1.ª é gerada logo; as outras uma por fotograma (gerar todas de uma vez custava ~250 ms). As imagens são de 320 px (um "estúdio" de render por tamanho em `thumbnails.js`). `hud.showNewAnimal` mostra só o animal em flipbook (55 ms por imagem), sem cartão nem fundo, com o nome e a raridade na cor da raridade; `pointer-events: none`, some em 2,6 s.

## DT-34 · Preços mais exponenciais (v1.3.0)
- **Problema:** com um ovo, em ~5 min comprava-se quase tudo na Loja (preços fixos baixos + prémios do Diário com mínimos altos), e a piscina ficava fácil a meio do jogo (o rendimento cresce mais depressa do que os preços).
- **Piscina:** níveis ×4,8 (3 000 → 4,1 mil M) e equipamento ×6,5 (4 000 → 2 mil M); `gainPerSecond` 0,022 → 0,028 para compensar. Simulado (`tools/balance/economy-sim.mjs`): zonas aos 9 m, 20 m, 41 m, 1,2 h, 1,9 h, 3,1 h e **4,8 h**; compras da piscina dos 5 min às ~10 h (as últimas depois do fim).
- **Loja e Diário:** preços pensados como "minutos de rendimento da fase em que aparecem" (rendimento simulado: ~230/s aos 30 min, ~2 400/s às 2 h, ~8 000/s às 3 h, ~21 000/s às 5 h). Boosts com `incomeSeconds` mais alto (o Duplicador custa 270 s de rendimento e dá ~300 s: deixa de ser lucro garantido). Prémios do Diário com mínimos ~5× mais baixos.
- **Ferramentas:** `economy-sim`/`tune-economy` passaram a tirar as funções de `CONFIG.daily` antes do `structuredClone` (os textos das missões são funções e partiam a simulação desde a v1.1.0).

## DT-35 · Revisão de tudo o que dá vantagem (v1.4.0)
Análise item a item (números do jogo e da simulação; velocidade "equivalente" = a que daria a mesma velocidade de andar):

| Item / mecânica | Achado | Decisão |
|---|---|---|
| Disfarce | 800 moedas e acumulável → 10 000 compravam minutos sem guardiões | min 3 M / 900 s de rendimento, não acumula, espera 15 min |
| Poção de velocidade x1,5 | ⚡10 andava como ⚡65 (zona 4); ⚡240 como ⚡706 (zona 7) — saltava 2–3 zonas | x1,2 (~1 zona), espera 10 min |
| Duplicador de moedas | custo 270 s, ganho 300 s (ok), mas **offline contava a dobrar** | offline usa rendimento sem boosts |
| Boosts em geral | acumuláveis | não acumulam; esperas por boost (`cooldown`), `profile.cooldowns` |
| Choco rápido | sem limite | espera 5 min |
| Ovo caído ao ser apanhado | reaparecer à entrada + ovo 30 s no chão = tentativas quase sem risco | o guardião vai buscá-lo logo (`fetch`) |
| Visita Surpresa | ovo Épico+ de uma zona à frente (10% Mítico) | só zonas já visitadas; 75/22/3 |
| Portal | só zonas com a velocidade; preço sobe por zona | ok |
| Eventos (Novela 60 s sem guardiões, Chuva de ovos) | fortes, mas ~1 por hora cada e é para ser festa | ok |
| Diário | prémios reduzidos na v1.3.0 | ok |
| Fusão, vender, ladrão, caderneta, rebirths | ganhos proporcionais ao rendimento / afinados na simulação | ok |
| Dificuldade "Fácil" | guardiões x0,8 ≈ jogador ~1 zona à frente | ok (é para o João) |

## DT-36 · Presente fechado até ao Natal (v1.5.0)
- **Pedido:** oferecer o jogo antes do Natal mas só deixar jogar a partir de 25/12 às 00:00 de Portugal, sem dar para enganar mudando a data do PC.
- **Hora:** `src/state/serverTime.js` pede a hora à internet e nunca usa `Date.now()`:
  1. cabeçalho `Date` de um pedido `HEAD` ao próprio site (servidor do GitHub Pages; mesmo site → o browser deixa ler o cabeçalho e não depende de terceiros);
  2. reservas `www.timeapi.io` e `time.now` (hora de Lisboa; testadas com CORS — o `timeapi.io` às vezes falha, por isso há duas).
  A partir daí o tempo conta-se com `performance.now()`, que não muda com o relógio do sistema.
- **Data:** `CONFIG.game.unlockAt = '2026-12-25T00:00:00Z'` (em dezembro Lisboa = UTC+0).
- **Fluxo** (`src/state/christmasLock.js`, chamado em `main.js` antes de criar o jogo; os modelos vão carregando entretanto): ecrã com contagem decrescente; volta a confirmar no servidor a cada 5 min e quando a contagem chega a 0 (só abre com a confirmação do servidor). Sem internet tenta a cada 15 s. Depois de confirmado grava `localStorage['rut-desbloqueado']` e passa a abrir mesmo offline.
- **Testes:** em localhost abre sempre (o `?dev` **não** desbloqueia, está à vista no código); `?testlock` mostra o bloqueio e `?testlock=<data ISO>` muda a data de abertura (só em localhost).
- **Limite conhecido:** quem souber abrir a consola do browser (escrever no `localStorage`) ou ler o código público consegue passar. Para miúdos de 7 e 11 anos chega; o que se queria evitar era mudar a data do PC.

## DT-37 · Ícone e app instalável (v1.6.0)
- **Pedido:** instalar o jogo como app no Windows dos miúdos, com ícone.
- **PWA em vez de instalador:** `manifest.webmanifest` (nome, `display: standalone`, cores, ícones) ligado no `index.html`. O Edge/Chrome instalam-no como app (Menu Iniciar, barra de tarefas, janela própria) e as atualizações chegam sozinhas porque a app é o próprio site. Sem .exe, Electron ou loja.
- **Ícone:** desenhado por código em `tools/make-icons.py` (Pillow), no estilo dos ecrãs: raios amarelo/laranja, ovo às pintas com contorno grosso e sombra magenta, brilhos. Gera `assets/icons/`: `icon-192/512.png` (quadrado de cantos redondos), `icon-maskable-512.png` (fundo a toda a área, ovo dentro da zona segura de 80%), `apple-touch-icon.png` e `favicon.ico` (16–256 px).
- **Sem service worker:** o Edge/Chrome já instalam só com o manifesto. Um service worker com cache podia servir versões antigas e meter-se no pedido `HEAD` que dá a hora ao bloqueio de Natal (DT-36); jogar sem internet (three.js e fontes por CDN, ~50 MB de modelos) fica para outro dia, se fizer falta.

## DT-38 · Interface à escala do ecrã e scroll visível (v1.7.0)
- **Pedido:** depois de os miúdos jogarem: em Full HD os botões e textos estavam pequenos, um deles joga a 1360×720, e não percebiam que os menus tinham scroll.
- **Escala:** todo o CSS usa `rem`; `html { font-size }` vale 16 px a 1920×1080, encolhe mais devagar do que o ecrã (`5,6px + min(.5417vw, .963vh)`) e tem mínimo de 12,5 px. Um escalar proporcional deixaria 1360×720 mais pequeno do que antes. Não usar `px` em estilos novos (exceto painel F9). Texto mais pequeno: 20 px em Full HD, ~16 px a 1360×720.
- **HUD em zonas:** `.hud-left` (estatísticas, boosts, cartão do tutorial), `.hud-center` (evento, guardião, cadeado), `.hud-corner` (Opções, Trocar) e `.hud-bottom` (tecla E, ovo, botões). Os elementos empilham-se dentro da zona, em vez de terem posições fixas que se sobrepunham.
- **Scroll** (`ui/scroll.js`): usado por todos os menus e pelo editor de aspeto. Barra de 1,75 rem (`::-webkit-scrollbar`), botão "Ver mais" e janela encolhida até 15% para cortar uma fila a meio. As setas são tratadas no próprio componente, para funcionarem com o foco em qualquer sítio.
- **Menus** (`Menus.open`): `tabs` = separadores fixos por cima do conteúdo; `scrollKey` = mantém a posição ao voltar a desenhar o mesmo menu; largura grande só quando há cartões.
- **Miniaturas** 160 → 224 px, porque os cartões cresceram.

## DT-39 · Músicas (v1.8.0)
- **Pedido:** uma música por secção, uma para a perseguição e outras para os eventos. O utilizador ouviu-as e aprovou-as em `tools/musicas.html` (página de trabalho, usa o mesmo motor do jogo). Substitui a música de 4 acordes do DT-24.
- **Compostas em código:** `music/songs.js` (partituras em texto), `music/synth.js` (instrumentos Web Audio) e `music/player.js` (leitor). Sem ficheiros nem licenças. `gain` de cada música foi medido (`renderSong`) para soarem todas ao mesmo volume.
- **Quem toca** (`music/director.js`): perseguição > ladrão > evento > piscina > zona > base. Espera 0,8 s num sítio novo antes de trocar; a perseguição entra logo e fica mais 1,5 s. As músicas continuam na frase onde tinham ficado.
- **Agendamento:** notas criadas até 0,6 s à frente, aos poucos (máx. ~16 ms por compasso, espalhados). Se o jogo encravar, as notas atrasadas são saltadas, em vez de tocarem todas juntas.
- **Volumes:** `VOLUMES` em `core/audio.js`; níveis em botões e não em barra, porque as setas do teclado já fazem scroll nos menus. A última escolha fica em `rut:audio`, para o ecrã inicial.
- **Perfis:** versão 3; a migração liga a música uma única vez (vinha desligada de origem).
