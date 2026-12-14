# Como alterar ou adicionar áudios em Lover Code

Todos os áudios atuais em `public/assets/audio/` foram sintetizados localmente pelo script `scripts/generate-audio.ts`, sendo **100% livres de direitos autorais (CC0)**. Você pode substituí-los por arquivos `.mp3`, `.ogg` ou `.wav` quando quiser.

---

## 1. Onde colocar os arquivos de áudio
Coloque seus arquivos dentro de `public/assets/audio/`:
- **Músicas de fundo (BGM):** `public/assets/audio/bgm/` (ex.: `meu_tema.mp3`)
- **Efeitos sonoros (SFX):** `public/assets/audio/sfx/` (ex.: `porta_abrindo.mp3`)

---

## 2. Como substituir um áudio já existente
Abra `src/data/audio.json` e troque apenas o campo `"src"` (e ajuste `"baseVolume"` de `0` a `1` se a gravação for muito alta ou baixa):

```json
"rural": {
  "label": "Brisa da Zona Rural",
  "src": "/assets/audio/bgm/meu_tema.mp3",
  "baseVolume": 0.7
}
```
> Repare que o caminho começa com `/assets/audio/...` (sem escrever `public` na frente, pois o Vite serve a pasta `public/` na raiz).

---

## 3. Como cadastrar uma música ou efeito NOVO
1. Adicione a nova chave em `src/data/audio.json`:
   ```json
   "bgm": {
     "tense": {
       "label": "Momento Tenso",
       "src": "/assets/audio/bgm/momento_tenso.mp3",
       "baseVolume": 0.75
     }
   },
   "sfx": {
     "door": {
       "label": "Porta da Cafeteria",
       "src": "/assets/audio/sfx/porta.mp3",
       "baseVolume": 0.8
     }
   }
   ```
2. Para vincular uma música padrão a um cenário automaticamente, adicione em `"sceneBgmDefaults"` no mesmo `src/data/audio.json`:
   ```json
   "sceneBgmDefaults": {
     "cafe": "city",
     "rural": "rural"
   }
   ```
3. Ou dispare manualmente em qualquer cena dos capítulos em `src/data/story/*.json`:
   - Trocar música com crossfade: `{ "type": "bgm", "track": "tense" }`
   - Parar a música com fade-out: `{ "type": "bgm", "track": "stop" }`
   - Tocar um efeito sonoro: `{ "type": "sfx", "sfx": "door" }`

---

## 4. Validar se os nomes estão certos
Rode no terminal:
```bash
npm run validate
```
O validador avisa imediatamente caso algum capítulo referencie um `track` ou `sfx` que não exista em `src/data/audio.json`.
