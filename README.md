# 🥚 Roubar um Tabuleiro

Jogo 3D de browser para o Pedro e o João: roubar ovos dos familiares, chocá-los na base, ganhar moedas e nadar na piscina para ficar mais rápido.

**Jogar:** <https://claudiotorrinha.github.io/RoubarUmTabuleiro/>

- Requisitos do jogo: [`prompt-jogo-sobrinhos.md`](prompt-jogo-sobrinhos.md)
- Decisões técnicas: [`docs/decisoes-tecnicas.md`](docs/decisoes-tecnicas.md)
- Créditos dos modelos 3D: [`assets/CREDITS.md`](assets/CREDITS.md)

## Jogar localmente

Os módulos ES não funcionam em `file://`, por isso é preciso um servidor estático na raiz do projeto:

```powershell
python tools/serve.py
```

(`tools/serve.py` é o `http.server` do Python mas sem cache, para o browser nunca misturar ficheiros antigos com novos. `python -m http.server 8000` também funciona, mas depois de mudar código pode ser preciso Ctrl+F5.)

Depois abrir <http://localhost:8000>.

## Publicar no GitHub Pages

O repositório é <https://github.com/claudiotorrinha/RoubarUmTabuleiro> e o GitHub Pages serve a pasta raiz do ramo `main`.
Para publicar uma versão nova basta fazer commit e `git push`: o site atualiza-se sozinho ao fim de 1–2 minutos.

Não há build: o que está no repositório é o que é servido.

## Instalar como app no Windows

O jogo é uma app web instalável (PWA): fica com ícone próprio, abre numa janela sem a barra do browser e atualiza-se sozinho quando se publica uma versão nova.

1. Abrir https://claudiotorrinha.github.io/RoubarUmTabuleiro/ no **Edge** (ou Chrome).
2. **Edge:** ⋯ → Aplicações → *Instalar este site como aplicação* (ou o ícone ⊞ "Aplicação disponível" na barra de endereço). **Chrome:** ícone de instalar na barra de endereço (ou ⋮ → Transmitir, guardar e partilhar → Instalar página como aplicação).
3. No fim, escolher *Afixar na barra de tarefas* / *Criar atalho no Ambiente de Trabalho*.

O progresso fica guardado nesse browser (é o mesmo da app e do site). Para desinstalar: Definições do Windows → Aplicações, ou `edge://apps`. Os ícones geram-se com `python tools/make-icons.py`.

## Versões

O número da versão está em [`src/version.js`](src/version.js) e aparece no ecrã inicial (canto) e nas Opções.
**Sempre que algo vai para o `main`:**

1. subir o número em `src/version.js` (`MAIOR.MENOR.CORREÇÃO`: correções → +0.0.1, coisas novas → +0.1.0, mudanças grandes → +1.0.0);
2. acrescentar uma entrada ao [`CHANGELOG.md`](CHANGELOG.md);
3. commit, `git tag vX.Y.Z` e `git push --follow-tags`.

## Controlos

| Tecla | Ação |
|---|---|
| WASD / setas | andar |
| Espaço | saltar |
| Shift | andar devagar (furtivo) |
| E | apanhar / largar / interagir |
| Botão direito + arrastar | rodar a câmara |
| Roda do rato | zoom |
| E dentro do cercado | pousar o ovo |
| F9 | modo de teste (só em `localhost` ou com `?dev` no endereço) |

## Estado

Jogo completo (fases 1–6): 8 zonas com guardiões diferentes, 151 animais à escala + 18 híbridos, mutações, caderneta, fusão, loja (ovos, boosts, cosméticos), portal, eventos, ladrões, 10 rebirths, tutorial, som e música, interface estilo anúncio japonês. Fim do jogo em ~5 h (simulado).

Para testar depressa (em `localhost`): **F9** → "+100 ⚡" e os botões 1–8 levam a cada zona.

## Afinação

As ferramentas em `tools/balance/` medem as perseguições no jogo verdadeiro e simulam a progressão (ver DT-21):

```powershell
node --experimental-default-type=module tools/balance/speed-curve.mjs
```
