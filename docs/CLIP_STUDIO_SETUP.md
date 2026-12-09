# Clip Studio (Cortes Inteligentes) — Instalação, Arquitetura e Operação Local

Este guia documenta a instalação, configuração e execução do **Clip Studio (Cortes Inteligentes)** no **Matchday AI / Casa TV**, operando 100% localmente sem APIs externas de IA ou serviços pagos de transcrição.

---

## 1. Arquitetura e Separação de Responsabilidades

O navegador web não executa processamento audiovisual pesado diretamente (nem ambientes estáticos como Vercel/Netlify). Por isso, o Clip Studio separa:

1. **Interface Frontend (`src/pages/ClipStudioPage.jsx` + `src/components/clip-studio/`):** React + Vite seguindo o `DESIGN_SYSTEM.md`. Comunica via HTTP REST com o motor local (`/api/clip-studio/...` e `/media/...`).
2. **Gerenciamento de Tarefas (`backend/main.py`):** FastAPI + `ThreadPoolExecutor` assíncrono com controle de estado em 9 etapas, progresso real e cancelamento seguro.
3. **Serviço de Mídia (`backend/services/media_service.py`):** Validação com FFprobe, extração de áudio PCM 16kHz mono com FFmpeg, geração de miniaturas e inspeção/importação de links autorizados com `yt-dlp` (sem contornar DRM ou restrições).
4. **Serviço de Transcrição (`backend/services/transcription_service.py`):** `faster-whisper` em português (`pt`), com leitura por segmentos e suporte automático a CPU (`int8`) ou GPU NVIDIA CUDA (`float16`).
5. **Identificação de Momentos (`backend/services/moment_detector.py`):** Normalização de texto (acentos, maiúsculas, pontuações, letras repetidas como `"GOOOOOOL!"`), expressões compostas, proximidade entre palavras, confiança da transcrição e agrupamento temporal para evitar cortes duplicados.
6. **Serviço de Recorte e Exportação (`backend/services/clip_service.py`):** Cortes precisos com reencodificação MP4 (`libx264` + `aac` com `aresample=async=1`), edição manual de início/fim, conversão 16:9 e 9:16 com enquadramento ajustável (`crop_x`, `crop_y`) e legendas revisáveis em `.srt`.
7. **Persistência (`backend/database.py`):** Banco local SQLite (`backend/storage/clip_studio.db`) e diretórios organizados em `backend/storage/`.
8. **Preparação para Live Mode (`backend/services/live_buffer_scaffold.py`):** Contratos `LiveStreamConfig` e `LiveBufferCoordinator` prontos para futura ingestão RTMP/SRT/HLS em buffer circular contínuo no Casa TV.

---

## 2. Pré-requisitos no Ambiente Local

### 2.1 Python (3.10 a 3.12)
1. Baixe e instale o Python 64-bit em [python.org](https://www.python.org/downloads/).
2. Marque a opção **"Add Python to PATH"** durante a instalação.
3. Confirme no terminal:
   ```powershell
   python --version
   ```

### 2.2 FFmpeg e FFprobe
1. Instale o FFmpeg (build completo com `libx264`, `aac` e `subtitles`/libass):
   - Windows (via winget): `winget install Gyan.FFmpeg`
   - Ou baixe de [gyan.dev/ffmpeg/builds](https://www.gyan.dev/ffmpeg/builds/) e adicione a pasta `bin\` ao `PATH`.
2. Confirme no terminal:
   ```powershell
   ffmpeg -version
   ffprobe -version
   ```

---

## 3. Instalação das Dependências Python (`faster-whisper`, FastAPI, `yt-dlp`)

Na raiz do projeto:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

> **Observação sobre o modelo Whisper:** Na primeira execução com um modelo (`tiny`, `base`, `small` ou `medium`), o `faster-whisper` baixa automaticamente os pesos do modelo para o cache local do usuário. Nas execuções seguintes, tudo roda 100% offline.

---

## 4. Como Executar Localmente

### Terminal 1 — Serviço Python (Motor Clip Studio)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Verifique se está ativo acessando: `http://127.0.0.1:8000/api/clip-studio/health`

### Terminal 2 — Frontend React (Matchday AI)
```powershell
npm install
npm run dev
```

Acesse `http://localhost:5173/` e clique em **Cortes Inteligentes** na barra lateral esquerda.

### Uso com Frontend Hospedado na Nuvem (ex.: Vercel)
Caso o frontend esteja hospedado externamente e o motor Python rode na máquina do operador:
1. Defina `VITE_CLIP_STUDIO_API=http://127.0.0.1:8000` no build ou clique em **"Serviço Python local"** no topo da tela **Cortes Inteligentes** e informe o endereço do servidor local da operadora.

---

## 5. Guia Rápido de Utilização

1. **Importação:** Envie um arquivo local (`MP4`, `MOV`, `MKV`, etc.) ou valide uma URL pública do YouTube sem DRM.
2. **Configuração:** Marque categorias de interesse (Gols, Pênaltis, Defesas, etc.), adicione expressões personalizadas, ajuste duração/margens e escolha o modelo (`tiny`, `base`, `small`, `medium`).
3. **Acompanhamento:** Observe as etapas reais do pipeline e cancele a qualquer momento em segurança se necessário.
4. **Transcrição Visual:** Busque palavras na transcrição, clique em qualquer frase para ir direto ao ponto no vídeo ou crie um corte manual.
5. **Momentos e Biblioteca:** Reproduza, ajuste início/fim na timeline visual, renomeie, exclua ou exporte para **16:9** / **9:16** em MP4 H.264 + AAC com ajuste de enquadramento e legendas revisáveis.
