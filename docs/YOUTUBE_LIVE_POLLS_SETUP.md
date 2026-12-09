# Integração YouTube Live (Enquetes no Chat) — Matchday / CazéTV

Este guia detalha a configuração da **YouTube Data API v3** com **OAuth 2.0** para publicar e encerrar enquetes diretamente do módulo **Conteúdo Social** no chat ao vivo do YouTube.

---

## 1. Pré-requisitos no Google Cloud Console

1. Acesse [console.cloud.google.com](https://console.cloud.google.com/) e crie ou selecione um projeto.
2. Em **APIs e Serviços → Biblioteca**, ative a **YouTube Data API v3**.
3. Em **Tela de permissão OAuth (OAuth consent screen)**:
   - Configure o nome do aplicativo (`Matchday AI — CazéTV`).
   - Adicione os escopos necessários:
     - `https://www.googleapis.com/auth/youtube`
     - `https://www.googleapis.com/auth/youtube.force-ssl`
   - Enquanto o app estiver em modo *Testing*, adicione as contas Google dos operadores/canal na lista **Test users**.
4. Em **Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo: **Aplicativo da Web**.
   - **URIs de redirecionamento autorizados:**
     - Local: `http://127.0.0.1:8000/api/youtube/oauth/callback`
     - Produção (se aplicável): `https://seu-backend.com/api/youtube/oauth/callback`

---

## 2. Configuração Segura das Variáveis de Ambiente

Copie `backend/.env.example` para `backend/.env` e preencha:

```env
YOUTUBE_CLIENT_ID=seu_client_id.apps.googleusercontent.com
YOUTUBE_CLIENT_SECRET=seu_client_secret
YOUTUBE_REDIRECT_URI=http://127.0.0.1:8000/api/youtube/oauth/callback
FRONTEND_URL=http://localhost:5173
```

> **Segurança:** `YOUTUBE_CLIENT_SECRET`, `access_token` e `refresh_token` permanecem exclusivamente no backend Python e no banco SQLite local (`backend/storage/clip_studio.db`), nunca sendo enviados ao navegador.

---

## 3. Fluxo Operacional Ao Vivo

1. Abra o **Matchday AI** → **Conteúdo social**.
2. Na barra **YouTube Live · CazéTV**, clique em **Conectar conta Google / YouTube** e autorize o canal.
3. Selecione o canal autorizado (se houver mais de um) e confirme que a transmissão ativa foi identificada (`AO VIVO: <Título>`).
4. Gere ou revise uma enquete nos cards.
5. Clique em **Publicar no YouTube**:
   - A pergunta (`<= 100` caracteres) e as `2` a `4` alternativas (`<= 35` caracteres cada, sem duplicatas) são validadas e adaptadas preservando o sentido original.
   - Se já houver outra enquete ativa no chat, o sistema bloqueia o envio automático e pergunta ao operador se deseja **Encerrar anterior e publicar**.
   - Após publicada, o card exibe horário, transmissão de destino e o botão **Encerrar enquete** (`liveChatMessages.transition`).

---

## 4. Endpoints Implementados no Backend

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/youtube/status` | Estado atual da conexão, canal, live ativa e histórico |
| `GET` | `/api/youtube/oauth/start` | Gera URL OAuth 2.0 com proteção CSRF (`state`) |
| `GET` | `/api/youtube/oauth/callback` | Troca `code` por tokens e descobre canais/lives |
| `POST` | `/api/youtube/disconnect` | Revoga e remove conexão OAuth local |
| `POST` | `/api/youtube/channels/select` | Seleciona canal autorizado |
| `POST` | `/api/youtube/broadcasts/refresh` | Atualiza transmissões ativas (`liveBroadcasts.list`) |
| `POST` | `/api/youtube/broadcasts/select` | Associa transmissão específica e partida |
| `POST` | `/api/youtube/polls/validate` | Valida/adapta pergunta (100) e opções (2–4, até 35) |
| `POST` | `/api/youtube/polls/publish` | Publica `pollEvent` via `liveChatMessages.insert` |
| `POST` | `/api/youtube/polls/transition` | Encerra enquete ativa via `liveChatMessages.transition` |
| `GET` | `/api/youtube/polls/history` | Lista histórico completo em SQLite |
