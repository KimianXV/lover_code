# Planejamento: Visual Novel "Lover Code" (React + CSS + Vite)

Personagens:
- **Criss (CSS)** – protagonista (jovem confusa e sonhadora)
- **Heather Marshall (HTML)** – amigo de infância da zona rural
- **Jared Scott (JavaScript)** – homem de cara fechada da cidade

Stack: React + TypeScript (`strict`) + Vite + Zod + Vitest, estilos em CSS puro (`src/styles/style.css`), dados modulares em JSON (`src/data/`).
A história atual cobre Prólogo + Capítulos 1 e 2; novos capítulos estão pausados enquanto as Etapas 10.1–10.6 (efeitos, cutscenes e extras) são implementadas.

---

## Etapa 1 – Estrutura base do projeto
**Prompt:** "Crie a estrutura de pastas e arquivos: `index.html`, `css/style.css`, `js/main.js`, `assets/{bg,characters,ui,audio}`, `data/story.js`. Página vazia de 16:9 centralizada, responsiva, com fundo escuro."
**Pronto quando:** a página abre e mostra a caixa 16:9 centralizada.

## Etapa 2 – Cenário e camadas da tela
**Prompt:** "Dentro do container do jogo, crie camadas: fundo (background), personagens (esquerda/centro/direita), caixa de diálogo e UI. Use placeholders coloridos para fundos e sprites."
**Pronto quando:** dá para trocar o fundo e posicionar um personagem via JS.

## Etapa 3 – Caixa de diálogo
**Prompt:** "Crie a caixa de diálogo estilo visual novel: nome do personagem, texto com efeito de digitação, indicador de 'continuar' piscando, clique/Espaço/Enter para avançar (clicar durante a digitação completa o texto)."
**Pronto quando:** uma lista de falas de teste avança corretamente.

## Etapa 4 – Motor de roteiro (engine)
**Prompt:** "Crie um motor que leia `data/story.js` com cenas e comandos: `say`, `bg`, `show`, `hide`, `choice`, `jump`, `set` (variáveis) e `if`. Use uma cena de teste com 5 comandos."
**Pronto quando:** a cena de teste roda de ponta a ponta só lendo dados.

## Etapa 5 – Personagens e expressões
**Prompt:** "Cadastre HTML, CSS e JavaScript em `data/characters.js` com nome, cor do nome e expressões (neutro, feliz, triste, bravo, surpreso). Adicione animações de entrada/saída (fade, slide) e destaque do personagem que fala."
**Pronto quando:** trocar expressão e animação funciona com placeholders.

## Etapa 5.5 – Dados em JSON, validação estrita e TypeScript
**Escopo:** Modularizar dados em JSON (`characters.json`, `backgrounds.json`, `story/_meta.json` e um JSON por capítulo em `story/`), migrar código para TypeScript `strict`, validar referências cruzadas com Zod (`npm run validate`), isolar o interpretador puro do React (`src/engine/interpreter.ts`), adicionar testes unitários com Vitest e restringir o painel de debug ao modo `DEV`.
**Pronto quando:** `npm run validate`, `npm run typecheck`, `npm run lint`, `npm test` e `npm run build` passam sem erros.

## Etapa 6 – Escolhas e sistema de afeição
**Prompt:** "Implemente menu de escolhas e variáveis de afeição `affection.html` e `affection.js`. Cada escolha soma/subtrai pontos. Mostre feedback sutil (ex.: coraçãozinho) ao ganhar afeição."
**Pronto quando:** escolhas alteram os pontos e podem ser lidas em condições (`if`).

## Etapa 7 – Menus: título, pausa e configurações
**Prompt:** "Crie tela de título (Novo Jogo, Continuar, Configurações, Créditos), menu de pausa e configurações: velocidade do texto, volume música/efeitos, tela cheia."
**Pronto quando:** dá para navegar entre menus e as configurações persistem em `localStorage`.

## Etapa 8 – Save/Load, Histórico e Auto/Skip
**Prompt:** "Adicione 3+ slots de save/load em `localStorage` (cena, linha, variáveis, fundo, personagens), tela de histórico (backlog), modo Auto e modo Pular texto já lido."
**Pronto quando:** salvar, recarregar a página e continuar do mesmo ponto.

## Etapa 9 – Áudio e polimento visual
**Prompt:** "Adicione gerenciador de áudio (música com loop e crossfade, efeitos de clique), transições entre cenas (fade/preto), tema visual 'código + romance' (cores, fontes, ícones) e responsividade para celular."
**Pronto quando:** o jogo parece completo mesmo com a história placeholder.

## Etapa 10 – História (escopo congelado por enquanto)
**Status:** ✅ Prólogo, Capítulo 1 e Capítulo 2 escritos em `src/data/story/`. **Novos capítulos estão pausados** — o foco agora é aprimorar a experiência (efeitos, cutscenes, extras) sobre esses dois capítulos.
- Prólogo — O Sonho em Cascata (`01_prologo.json`)
- Capítulo 1 — Deploy na Metrópole (`02_capitulo1.json`)
- Capítulo 2 — Conflitos de Especificidade (`03_capitulo2.json`)
- *(Futuro)* Capítulos 3–N, Final Heather Marshall, Final Jared Scott, final neutro/ruim.

---

## Etapa 10.1 – Motor de efeitos visuais (VFX)
**Objetivo:** permitir que o roteiro dispare efeitos em momentos específicos, sem código novo por cena.

Novos comandos (validados por Zod em `storySchema.ts` e tratados no `interpreter.ts`):

| Comando | Exemplo | Uso |
|---|---|---|
| `fx` (instantâneo) | `{ "type": "fx", "effect": "shake", "intensity": "strong", "duration": 600 }` | `shake`, `flash`, `heartbeat`, `glitch`, `blink` (piscar de olhos) |
| `overlay` (persistente) | `{ "type": "overlay", "id": "dataRain", "action": "start" }` | partículas/ambiente contínuo: `geoShapes`, `goldenDust`, `dataRain`, `neonFlicker`, `alertStrobe`, `scanlines`, `sparkles` |
| `filter` (persistente) | `{ "type": "filter", "preset": "freeze", "duration": 400 }` | `dream` (hue-rotate aurora), `grayscale`, `freeze` (dessaturado + vinheta), `warm`, `blur`, `none` |
| `camera` | `{ "type": "camera", "zoom": 1.25, "focus": "right", "duration": 800 }` | zoom/close-up em um slot, pan horizontal, reset |
| `wait` | `{ "type": "wait", "ms": 700 }` | pausa dramática sem caixa de diálogo |
| `titleCard` | `{ "type": "titleCard", "title": "Capítulo 1", "subtitle": "Deploy na Metrópole" }` | cartão animado de abertura de capítulo |

**Regras técnicas:**
- Efeitos implementados em **CSS puro** (keyframes, `filter`, `transform`) + uma camada `<EffectsLayer />` entre fundo e personagens (e outra acima, para flashes).
- `overlay`, `filter` e `camera` ficam no `EngineState` → **salvos no Save/Load** e restaurados ao carregar.
- Modo **Skip** pula `wait`/animações; Backlog não registra efeitos.
- Respeitar `prefers-reduced-motion` e a nova opção de acessibilidade (ver 10.6).

**Pronto quando:** cada efeito pode ser testado pelo painel DEV "Teste Palco" e por um capítulo de teste, e `npm run validate` acusa efeitos inexistentes.

## Etapa 10.2 – Efeitos de texto na caixa de diálogo
Tags inline no `text`, interpretadas pelo typewriter:
- `{shake}Droga...{/shake}` — letras tremendo
- `{wave}Cidade Grande!{/wave}` — ondulação
- `{color=#FF0000}vermelho{/color}` — cor pontual
- `{pause=600}` — pausa no meio da fala
- `{speed=slow}...{/speed}` — muda a velocidade de digitação
- **Blips de voz** por personagem (som curto e diferente a cada letra para Criss, Heather e Jared, com volume próprio nas Configurações).

**Pronto quando:** as tags aparecem formatadas no jogo e limpas (sem tags) no Backlog.

## Etapa 10.3 – Cutscenes e CGs
**Cutscenes** = sequências roteirizadas, sem interação, puláveis (segurar `Ctrl` ou botão "Pular cutscene").
- Definidas em `src/data/cutscenes.json` como linha do tempo de passos (`image`, `caption`, `fx`, `camera`, `bgm`, `sfx`, `wait`).
- Disparadas no roteiro com `{ "type": "cutscene", "id": "chegada_trem" }`.
- Barras de cinema (letterbox) entrando/saindo automaticamente.

**CGs** = ilustrações de momentos especiais em tela cheia.
- `{ "type": "cg", "id": "cafe_derramado" }` / `{ "type": "cg", "action": "hide" }`.
- Ao serem vistas, ficam **desbloqueadas** na Galeria (persistência global em `localStorage`, independente dos saves).
- Placeholders em CSS até a Etapa 11 (arte real).

**Pronto quando:** uma cutscene roda de ponta a ponta, pode ser pulada, e a CG aparece desbloqueada na Galeria.

## Etapa 10.4 – Aplicar efeitos nos momentos da história
Mapa de onde cada efeito entra nos capítulos atuais:

| Cena | Momento | Efeitos / Cutscene |
|---|---|---|
| `prologo_sonho` | Abertura no vazio etéreo | `filter: dream` (aurora mudando de cor) + `overlay: geoShapes` (formas pastéis flutuando) |
| `prologo_sonho` | Chapéu flutuando "três pixels acima" | animação de flutuação no sprite de Criss |
| `prologo_sonho` | Escada some (posicionamento absoluto mal calculado) | `fx: glitch` curto |
| `prologo_sonho` | "TOC! TOC! TOC!" | `fx: shake` sincronizado com as 3 batidas + borda de 5px pulsando na tela; texto com `{shake}` |
| `prologo_despertar` | Criss acorda | `fx: blink` (pálpebras abrindo) + `filter: blur → none` |
| `prologo_despertar` | Luz dourada da manhã | `filter: warm` + `overlay: goldenDust` |
| `prologo_despertar` | Heather bagunça o cabelo dela / Criss cora | `overlay: sparkles` curto + rubor no sprite |
| `prologo_despertar` | "Vamos para a Cidade Grande!" | `camera` zoom leve em Heather + `{wave}` no texto |
| Prólogo → Cap. 1 | Viagem | **Cutscene `trem_deploy`**: trem cruzando os campos de Localhost até os arranha-céus (pan horizontal) |
| `cap1_chegada` | Abertura do capítulo | `titleCard` + `overlay: neonFlicker` (letreiros piscando) |
| `cap1_chegada` | Multidão de requisições | faixas de movimento atravessando a tela |
| `cap1_chegada` | Café derrubado | **CG `cafe_derramado`** + `fx: flash` + `filter: freeze` ("o tempo congelou por um milissegundo") + `wait` |
| `cap1_chegada` | Rosto "vermelho como #FF0000" | `{color=#FF0000}` no texto + rubor forte |
| `cap1_chegada` | Jared segura o pulso dela | `camera` close-up em Criss/Jared + `fx: heartbeat` |
| `cap2_loft` | Chuva de dados ao anoitecer | `overlay: dataRain` na janela do loft |
| `cap2_loft` | Manta colorida sobre o sofá | transição `filter: grayscale → none` (o loft ganha cor) |
| `cap2_loft` | Orelhas de Jared avermelhadas | `wait` de 3 "segundos eternos" + rubor no sprite |
| `cap2_loft` | "Salto assíncrono no peito" | `fx: heartbeat` + `overlay: sparkles` |
| `cap2_colapso` | Estrondo do servidor | `fx: shake` forte + `overlay: alertStrobe` (luzes vermelhas) + `overlay: scanlines` |
| `cap2_colapso` | Criss decide ajudar | `camera` zoom em Criss + `{speed=slow}` na fala de determinação |
| `cap2_encerramento` | Primeira compilação conjunta | **Cutscene `compilacao_conjunta`**: terminal digitando, barra de progresso e os três ícones (`<html>`, `.css`, `fn()`) se unindo; CG variante conforme `cap2Parceiro` (js / html / ambos) |

**Pronto quando:** os três capítulos rodam com todos os efeitos acima, com Save/Load funcionando no meio de cenas com overlay/filtro ativo.

## Etapa 10.5 – Extras e tela de fim provisório
- **Tela "Continua..."** ao final do Capítulo 2: resumo das escolhas feitas, afeição final com Heather e Jared e prévia do que está por vir.
- **Galeria de CGs** (desbloqueáveis) no menu de título.
- **Sala de Música**: tocar as 5 trilhas (Cidade, Heather & Criss, Sonho, Inspiradora, Jared) com nome e duração.
- **Perfis dos personagens**: ficha de Criss, Heather Marshall e Jared Scott, liberada conforme a história avança.
- **Seleção de capítulo** após terminar o jogo uma vez.
- **Miniatura (screenshot)** nos slots de save e **Quick Save/Load** (`F5` / `F9`).
- **Notificação de escolha marcante** (ex.: "Jared Scott vai se lembrar disso.").

## Etapa 10.6 – Acessibilidade e polimento
- Opções: **reduzir movimento**, **desativar flashes/estroboscópio** (fotossensibilidade), intensidade do tremor, tamanho da fonte, opacidade da caixa de diálogo.
- **Animações de sprite em idle**: respiração leve e piscar automático.
- **Fundos com parallax** sutil acompanhando o mouse.
- Esconder interface (tecla `H`) para apreciar CGs e cenários.
- Testes Vitest para os novos comandos (`fx`, `overlay`, `filter`, `camera`, `wait`, `cutscene`, `cg`) e para a persistência deles no save.

## Etapa 11 – Arte e assets reais
Substituir os placeholders por sprites, fundos, CG, música e UI finais (gerados, comprados ou desenhados). Manter nomes e tamanhos padronizados.

## Etapa 12 – Testes e publicação
**Prompt:** "Revise bugs, teste todas as rotas e finais, otimize o carregamento de imagens e publique no GitHub Pages ou Netlify."

---

### Dicas de uso
- Envie **uma etapa por vez** e teste antes de passar para a próxima.
- Sempre inclua no prompt: "mantenha o código das etapas anteriores funcionando".
- As etapas 1–9 são independentes da história, então dá para fazer tudo antes de escrevê-la.
