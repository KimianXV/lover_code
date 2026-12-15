# Lover Code

Visual novel que imagina como seria um romance entre **CSS**, **HTML** e **JavaScript**.  
**Criss (CSS)** é a protagonista cujas decisões moldam a história; **Heather Marshall (HTML)** é o amigo de infância da zona rural de Localhost; e **Jared Scott (JavaScript)** é o veterano introvertido da metrópole de Webópolis.

---

## Funcionalidades do Sistema

### 1. Motor de Roteiro e Dados Modulares
- **Roteiro em JSON validado por Zod (`src/data/story/*.json`):** capítulos e cenas declarados em JSON e validados estritamente em `src/schemas/storySchema.ts` (`npm run validate`), checando referências cruzadas de personagens, expressões, fundos, áudios, cutscenes, CGs, variáveis e saltos (`jump`).
- **Interpretador puro e serializável (`src/engine/interpreter.ts`):** separado da UI React, suporta `bg`, `show`, `hide`, `say`, `set`, `if`, `jump`, `choice`, `bgm`, `sfx`, `fx`, `overlay`, `filter`, `camera`, `wait`, `titleCard`, `cutscene` e `cg`.
- **Painel de Inspeção (`Teste Palco`) em modo `DEV`:** permite saltar entre cenas, testar fundos, expressões, animações, `fx`, `overlay`, `filter`, `camera` e inspecionar variáveis em tempo real.

### 2. Personagens, Escolhas e Sistema de Afeição
- **Expressões e animações:** `neutro`, `feliz`, `triste`, `bravo`, `surpreso` e `corado`, com entrada/saída (`fade` e `slide`), destaque automático de quem está falando, respiração e piscar automático em idle, além de `spriteFx` (`floatHat`, `blush`, `deepBlush`).
- **Escolhas e afeição (`affection.html`, `affection.js`):** opções condicionais (`condition`), alteração de variáveis, feedback visual flutuante com corações e notificações de escolha marcante (`notice`).

### 3. Efeitos Visuais (VFX), Câmera e Texto Rico
- **Efeitos instantâneos (`fx`):** `shake` (`soft`, `normal`, `strong`), `flash`, `heartbeat`, `glitch`, `blink` e `borderPulse`.
- **Overlays e filtros persistentes (`overlay` / `filter`):** `geoShapes`, `goldenDust`, `dataRain`, `neonFlicker`, `requestStreaks`, `alertStrobe`, `scanlines`, `sparkles` e filtros `dream`, `grayscale`, `freeze`, `warm`, `blur`, além de `camera` (`zoom`, `focus`, `panX`, `panY`, `reset`). Todos são preservados no Save/Load.
- **Texto rico inline (`src/engine/richText.ts`):** tags `{shake}...{/shake}`, `{wave}...{/wave}`, `{color=#HEX}...{/color}`, `{pause=ms}` e `{speed=slow|normal|fast}` na caixa de diálogo, exibidas limpas no Histórico e nos resumos de Save.

### 4. Cutscenes, CGs e Áudio
- **Cutscenes e CGs (`src/data/cutscenes.json`):** sequências cinematográficas com barras *letterbox*, movimento *Ken Burns*, avanço por clique/`Espaço`/`Enter` e opção de pular segurando `Ctrl`, além de CGs em tela cheia (imagens ou cenas procedurais em CSS via `CssArtCanvas`).
- **Gerenciador de Áudio (`src/engine/audioManager.ts`):** músicas de fundo (BGM) com loop e crossfade automático por cenário ou comando, efeitos sonoros (SFX) e **blips de voz** sintetizados com timbre próprio para Criss, Heather Marshall e Jared Scott.

### 5. Save/Load, Histórico e Controles de Leitura
- **Save/Load em `localStorage` (`src/engine/saveSystem.ts`):** 4 slots manuais + **Autosave** + **Quick Save (`F5`) / Quick Load (`F9`)**, com miniatura visual 16:9 do palco gerada em Canvas (`src/engine/stageThumbnail.ts`).
- **Modos de leitura:** **Auto**, **Pular (`S`)** apenas para falas já lidas, **Histórico (`L` ou `B`)**, **Ocultar Interface (`H`)** para apreciar cenários/CGs e atalho de mudo (`M`).

### 6. Extras e Acessibilidade
- **Menus e Extras:** Tela de Título, Menu de Pausa (`ESC`), **Galeria de CGs** desbloqueáveis, **Sala de Música** com as 5 trilhas, **Perfis dos Personagens** liberados conforme a história avança, **Seleção de Capítulo** (após concluir o Capítulo 2) e tela **"Continua..."** com resumo das escolhas e afeição.
- **Acessibilidade e Interface (`src/engine/settings.ts`):** configurações persistidas para velocidade do texto, volumes separados (Música, Efeitos, Vozes), tela cheia, **Reduzir Movimento**, **Desativar Flashes/Estroboscópio**, **Intensidade do Tremor**, **Tamanho da Fonte** e **Opacidade da Caixa de Diálogo**, além de parallax sutil acompanhando o mouse.

---

## Scripts Disponíveis

```bash
npm run dev          # Inicia o servidor de desenvolvimento Vite (http://localhost:5173)
npm run validate     # Valida schemas JSON e referências cruzadas com Zod
npm run typecheck    # Verifica tipos TypeScript (strict)
npm run lint         # Executa ESLint
npm test             # Roda a suíte de testes unitários com Vitest
npm run build        # Valida, checa tipos e gera o build de produção
npm run build:launcher # Recompila o executável inicializador "Lover Code.exe" (Windows)
```

---

## Executável para Inicializar o Programa

### 1. Lançador Direto (`Lover Code.exe`) — Já incluído
Na raiz do projeto há o arquivo **`Lover Code.exe`** (compilado a partir de `launcher/LoverCodeLauncher.cs`). Ao dar duplo clique:
- Inicia o servidor local em segundo plano (sem abrir janela de terminal);
- Abre o jogo em uma janela dedicada estilo aplicativo (via Edge/Chrome `--app`);
- Encerra o servidor automaticamente quando você fecha a janela do jogo.

> **Requisito:** Node.js e `node_modules` instalados na máquina (usa `dist/` via `vite preview` se já houver build, ou `npm run dev` automaticamente).

### 2. Executável 100% Standalone (para distribuir sem Node.js)
Para gerar um `.exe` portátil com Chromium embutido que rode em qualquer PC Windows sem precisar de Node.js, o projeto já inclui `electron/main.cjs`. Basta instalar o Electron + `electron-builder`, gerar o build e empacotar:

```bash
npm install -D electron electron-builder
npm run build
npx electron-builder --win portable --config.main=electron/main.cjs --config.files="dist/**/*" --config.files="electron/**/*"
```
