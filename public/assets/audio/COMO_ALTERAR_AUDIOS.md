# Como alterar ou adicionar áudios em Lover Code

As trilhas musicais atuais (`.mp3`) estão em `public/assets/audio/bgm/` e os efeitos sonoros (`.wav` CC0 gerados localmente) em `public/assets/audio/sfx/`.

## Trilhas BGM Ativas
- `city_theme.mp3` (`"city"`) — Chegada e cenas na cidade de Webópolis (1º áudio enviado)
- `html_css_theme.mp3` (`"html_css"` / `"rural"`) — Cenas entre Heather Marshall (HTML) e Criss (CSS) (2º áudio enviado)
- `dream_theme.mp3` (`"dream"` / `"title"`) — Sequência do Sonho em Cascata e Tela de Título (3º áudio enviado)
- `inspiring_theme.mp3` (`"inspiring"` / `"crisis"`) — Cena inspiradora e movimentada de união na crise (4º áudio enviado)
- `js_encounter.mp3` (`"js_encounter"`) — Encontro e interações com Jared Scott (JavaScript) (5º áudio enviado)

---

## 1. Onde colocar novos arquivos de áudio
Coloque seus arquivos dentro de `public/assets/audio/`:
- **Músicas de fundo (BGM):** `public/assets/audio/bgm/` (ex.: `meu_tema.mp3`)
- **Efeitos sonoros (SFX):** `public/assets/audio/sfx/` (ex.: `porta_abrindo.mp3`)

---

## 2. Como substituir um áudio já existente
Abra `src/data/audio.json` e troque apenas o campo `"src"` (e ajuste `"baseVolume"` de `0` a `1` se a gravação for muito alta ou baixa):

```json
"html_css": {
  "label": "Laços de Localhost (Heather Marshall & Criss)",
  "src": "/assets/audio/bgm/meu_tema.mp3",
  "baseVolume": 0.74
}
```
> Repare que o caminho começa com `/assets/audio/...` (sem escrever `public` na frente, pois o Vite serve a pasta `public/` na raiz).

---

## 3. Como cadastrar uma música ou efeito NOVO
1. Adicione a nova chave em `src/data/audio.json` dentro de `"bgm"` ou `"sfx"`.
2. Para vincular uma música padrão a um cenário automaticamente, adicione em `"sceneBgmDefaults"` no mesmo `src/data/audio.json`.
3. Ou dispare manualmente em qualquer cena dos capítulos em `src/data/story/*.json`:
   - Trocar música com crossfade: `{ "type": "bgm", "track": "js_encounter" }`
   - Parar a música com fade-out: `{ "type": "bgm", "track": "stop" }`
   - Tocar um efeito sonoro: `{ "type": "sfx", "sfx": "cupDrop" }`

---

## 4. Validar se os nomes estão certos
Rode no terminal:
```bash
npm run validate
```
O validador avisa imediatamente caso algum capítulo referencie um `track` ou `sfx` que não exista em `src/data/audio.json`.
