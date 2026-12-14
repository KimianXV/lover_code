# Planejamento: Visual Novel "Lover Code" (React + CSS + Vite)

Personagens:
- **CSS** – protagonista (jovem confusa e sonhadora)
- **HTML** – amigo de infância da zona rural
- **JavaScript** – homem de cara fechada da cidade

Stack: React + TypeScript (`strict`) + Vite + Zod + Vitest, estilos em CSS puro (`src/styles/style.css`), dados modulares em JSON (`src/data/`).
A história fica como placeholder (texto "lorem") até a Etapa 10.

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

## Etapa 10 – História (a definir)
Enviar em partes, um capítulo por prompt:
1. Prólogo: apresentação de CSS e mudança dela para a cidade.
2. Capítulo 1: reencontro com HTML / primeiro contato com JavaScript.
3. Capítulos 2–N: desenvolvimento dos laços, eventos, rotas.
4. Final HTML, Final JavaScript, final neutro/ruim.
**Prompt modelo:** "Escreva o capítulo X em `data/story.js` usando os comandos da engine, com Y escolhas e ajustes de afeição."

## Etapa 11 – Arte e assets reais
Substituir os placeholders por sprites, fundos, CG, música e UI finais (gerados, comprados ou desenhados). Manter nomes e tamanhos padronizados.

## Etapa 12 – Testes e publicação
**Prompt:** "Revise bugs, teste todas as rotas e finais, otimize o carregamento de imagens e publique no GitHub Pages ou Netlify."

---

### Dicas de uso
- Envie **uma etapa por vez** e teste antes de passar para a próxima.
- Sempre inclua no prompt: "mantenha o código das etapas anteriores funcionando".
- As etapas 1–9 são independentes da história, então dá para fazer tudo antes de escrevê-la.
