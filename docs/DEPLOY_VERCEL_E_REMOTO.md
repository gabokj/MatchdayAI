# Deploy na Vercel + Backend Remoto (Cortes e YouTube Live de Qualquer Lugar)

Este guia explica como colocar o **Matchday AI** no ar na **Vercel** com o motor Python (**Clip Studio + YouTube Live**) acessível de qualquer lugar.

---

## Por que o backend audiovisual roda em container Docker separado da Vercel?

As Serverless Functions da Vercel possuem:
- Limite de **250 MB** de pacote (incompatível com `faster-whisper` + `ctranslate2` + `onnxruntime` + `FFmpeg` + `PyAV`).
- Limite de **4,5 MB** no corpo da requisição (impede upload de vídeos MP4 de centenas de MB).
- Armazenamento efêmero e timeout curto (transcrição e FFmpeg precisam de disco persistente e minutos de execução).

Por isso, o projeto utiliza a arquitetura profissional **Frontend na Vercel + Motor Python conectado via HTTPS** (com `vercel.json`, `backend/Dockerfile`, `render.yaml` e `railway.json` já configurados no repositório).

---

## Opção A — 100% na Nuvem (Render ou Railway + Vercel)

### Passo 1: Publicar o Backend Python (`backend/Dockerfile`)

**No Render:**
1. Crie uma conta em [render.com](https://render.com/) e clique em **New → Blueprint**.
2. Conecte o repositório `https://github.com/gabokj/MatchdayAI`.
3. O Render lerá automaticamente o arquivo [`render.yaml`](../render.yaml) (incluindo `FFmpeg`, `faster-whisper`, disco persistente em `/app/storage` e healthcheck `/api/clip-studio/health`).
4. Copie a URL pública gerada (ex.: `https://matchday-ai-backend.onrender.com`).

**Ou no Railway:**
1. Crie um novo projeto em [railway.app](https://railway.app/) conectado ao repositório `gabokj/MatchdayAI`.
2. O arquivo [`railway.json`](../railway.json) já aponta para `backend/Dockerfile`.
3. Adicione um **Volume** montado em `/app/storage` para preservar vídeos, cortes e banco SQLite entre deploys.
4. Gere o domínio público em **Settings → Networking** (ex.: `https://matchday-ai-backend.up.railway.app`).

### Passo 2: Publicar o Frontend na Vercel

1. Acesse [vercel.com](https://vercel.com/) → **Add New Project** → importe `gabokj/MatchdayAI`.
2. O arquivo [`vercel.json`](../vercel.json) já configura o build Vite (`npm run build` → `dist/`).
3. Em **Environment Variables**, adicione:
   - `VITE_CLIP_STUDIO_API` = URL pública do seu backend (ex.: `https://matchday-ai-backend.onrender.com`, sem barra no final).
4. Clique em **Deploy**.

### Passo 3: Configurar OAuth do YouTube Live em Produção (Opcional, para enquetes ao vivo)
No painel do backend (Render/Railway), configure as variáveis de ambiente:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REDIRECT_URI` = `https://SUA-URL-BACKEND/api/youtube/oauth/callback`
- `FRONTEND_URL` = `https://SEU-APP.vercel.app`

E adicione exatamente essa `YOUTUBE_REDIRECT_URI` em **URIs de redirecionamento autorizados** no Google Cloud Console.

---

## Opção B — Usar seu próprio PC de qualquer lugar (Grátis com Cloudflare Tunnel)

Se preferir processar vídeos usando a CPU/GPU da sua máquina sem pagar por servidor com disco:

1. Faça o deploy do frontend normalmente na **Vercel** (mesmo sem `VITE_CLIP_STUDIO_API`).
2. Na sua máquina, execute [`backend/start_remote_tunnel.bat`](../backend/start_remote_tunnel.bat) (instale o `cloudflared` uma vez via `winget install Cloudflare.cloudflared`).
3. Copie a URL `https://....trycloudflare.com` exibida no terminal.
4. Abra o site da Vercel e:
   - Cole a URL clicando em **Servidor Python** (em *Cortes Inteligentes*) ou **Servidor** (em *Conteúdo social*), **ou**
   - Acesse diretamente com `?backend=https://SUA-URL.trycloudflare.com` na URL!
