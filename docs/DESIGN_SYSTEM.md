# DESIGN SYSTEM OFICIAL — MATCHDAY AI (CASA TV)

> **Documento de referência obrigatória** para o desenvolvimento de todas as novas telas e funcionalidades do **Matchday AI** — incluindo a futura tela **Cortes Inteligentes (Clip Studio)**.
>
> **Natureza deste documento:** Auditoria técnica e visual fiel do frontend atualmente implementado em `src/` (`React 19 + Vite 6 + CSS puro + Lucide React`). Nenhum padrão foi inventado; todos os valores em HEX, RGB/RGBA, dimensões, fontes, tokens e exceções foram extraídos diretamente do código-fonte existente.

---

## 1. Visão geral da identidade visual

O **Matchday AI** adota uma estética de **plataforma SaaS de inteligência artificial moderna, clara, leve e minimalista**, afastando-se deliberadamente de dashboards esportivos escuros ou visualmente carregados.

### Pilares visuais identificados no projeto
- **Superfície clara predominante:** fundo branco puro (`#FFFFFF`) como base principal, combinado com cinza muito suave (`#FAFAFC`) para áreas secundárias (sidebar, barras de ação, cards de estado vazio e cabeçalhos internos).
- **Assinatura cromática derivada do mascote:** **verde vibrante/esmeralda** (`#22C55E` / `#16A34A` / `#4ADE80`) combinado com **preto carbono** (`#111315`) e **branco** (`#FFFFFF`).
- **Alto contraste com sutileza:** texto principal em preto carbono (`#111315`), hierarquia secundária em zinco (`#52525B`) e metadados em slate suave (`#94A3B8`).
- **Profundidade discreta:** bordas finas de `1px solid #E6E8EC`, raios de borda generosos (`12px` a `22px`) e sombras muito leves com opacidade entre `0.02` e `0.09`.
- **Espaço negativo generoso:** áreas de leitura centralizadas (`max-width: 740px` na Home, `820px` no Chat e `1060px` nas telas internas), com navegação lateral ultrafina (`64px`).
- **Mascote carismático como ponto focal:** mascote flutuante transparente (`public/mascot-base.png` + olhos SVG animados em `Orb3D.jsx`) com halo verde suave, sombra sincronizada no chão e reações interativas.

### Stack de estilos atual
- `index.html` — Carregamento das fontes Google Fonts (`Inter` e `Plus Jakarta Sans`) e favicon `/mascot.png`.
- `src/styles/tokens.css` — Variáveis CSS (`:root`), modo compacto (`[data-density="compact"]`) e `@keyframes` globais.
- `src/styles/global.css` — Reset, App Shell, Sidebar, TopBar, botões compartilhados, cabeçalhos de página, badges, pills, inputs, modais, toasts, estados vazios e responsividade do shell.
- `src/styles/pages.css` — Mascote animado, Home, PromptComposer, Chat, ResponseCard e estilos específicos de cada tela + breakpoints de grid.
- **Ícones:** `lucide-react` (`^0.511.0`), com `strokeWidth` padrão ou `1.85`–`1.9` em ícones de destaque e `2.3` no botão de envio.

---

## 2. Paleta oficial de cores

Todos os valores abaixo foram extraídos diretamente de `src/styles/tokens.css`, `src/styles/global.css` e `src/styles/pages.css`.

### 2.1 Fundos e superfícies

| Uso | Token CSS | Valor real | Onde aparece |
| --- | --- | --- | --- |
| Fundo principal | `--bg-primary` | `#FFFFFF` | `body`, `.app-shell`, `.app-main`, cards, inputs, modais |
| Fundo secundário | `--bg-secondary` | `#FAFAFC` | `.sidebar`, `.pill`, `.chip-option`, `.response-actions`, `.modal-footer`, `.empty-state`, `.social-studio-bar`, `.chat-msg-user`, `.chat-thinking` |
| Fundo terciário | `--bg-tertiary` | `#F4F5F7` | `.badge`, `.topbar-search-kbd`, `.mobile-menu-btn:hover`, `.composer-send-btn:disabled` |
| Fundo de hover/seleção suave | `--bg-hover` / `--purple-50` | `#F0FDF4` | `.sidebar-item.active`, `.pill.active`, `.chip-option.selected`, `.badge-purple`, `.suggestion-icon`, `.empty-state-icon`, `.sheet-code` |
| Topbar translúcida | *(hardcoded)* | `rgba(255, 255, 255, 0.86)` | `.topbar` (com `backdrop-filter: blur(12px)`) |
| Hover sutil de cards | *(hardcoded)* | `#F7FEF9` / `#F4FDF7` | `.response-card-header`, `.history-row:hover`, `.suggestion-card:hover` |

### 2.2 Cores primárias da marca (Verde do Mascote + Preto Carbono)

> **Atenção técnica:** Os tokens primários de verde ainda utilizam os nomes legados `--purple-*` e `--pink-*` em `tokens.css` (ver Seção 14.2 — Relatório de Inconsistências). O valor visual real em produção é **verde e preto carbono**.

| Papel | Token atual | Valor real | Uso real no sistema |
| --- | --- | --- | --- |
| Verde principal (Brand 500) | `--purple-500` / `--border-focus` | `#22C55E` | Foco de inputs, borda de chips selecionados, eyebrow, bolinha de status, barra lateral de callout, thinking dots |
| Verde escuro / texto (Brand 600) | `--purple-600` / `--success` | `#16A34A` | Textos de destaque sobre fundo claro, item ativo da sidebar, badges, hover de botões escuros, links de cards |
| Verde neon / destaque (Brand 400) | `--purple-400` / `--pink-400` | `#4ADE80` | Ícone/texto sobre preto carbono (`.composer-send-btn`, `.sidebar-avatar-btn`, `.social-avatar`, `.badge-pink`), bullets de lista, sparkles, toast dot |
| Verde borda suave (Brand 300) | `--purple-300` | `#86EFAC` | Bordas em hover de cards, pills, chips e botões de ação |
| Verde claro (Brand 100) | `--purple-100` / `--pink-100` | `#DCFCE7` | Reservado para destaques claros (definido em `:root`) |
| Verde tinta muito clara (Brand 50) | `--purple-50` / `--pink-50` / `--success-bg` | `#F0FDF4` | Fundos ativos, badges, ícones de destaque, estado salvo |
| Verde floresta (Accent 700) | `--pink-500` | `#15803D` | Início do gradiente de texto e destaque editorial |
| Preto carbono principal | `--carbon-900` / `--text-primary` | `#111315` | Botão `.btn-new-chat`, `.composer-send-btn`, `.sidebar-avatar-btn`, `.social-avatar`, `.toast`, `.sidebar-tooltip`, `.mascot-speech-bubble`, `.badge-pink` |
| Preto carbono secundário | `--carbon-800` | `#1C1F23` | Definido em `:root` para variações escuras |

### 2.3 Textos

| Hierarquia | Token | Valor real |
| --- | --- | --- |
| Texto principal | `--text-primary` | `#111315` |
| Texto secundário | `--text-secondary` | `#52525B` |
| Texto auxiliar / muted | `--text-muted` | `#94A3B8` |
| Texto sobre superfícies escuras/verdes | *(hardcoded)* | `#FFFFFF` |

### 2.4 Bordas e divisórias

| Uso | Token / Valor | Valor real |
| --- | --- | --- |
| Borda padrão | `--border-color` | `#E6E8EC` |
| Borda em hover | `--border-hover` | `#CBD5E1` |
| Borda em foco | `--border-focus` | `#22C55E` |
| Divisória suave (topbar, footers internos) | *(hardcoded)* | `rgba(234, 234, 240, 0.7)` / `rgba(234, 234, 240, 0.65)` |
| Borda de badge verde | *(hardcoded)* | `rgba(34, 197, 94, 0.2)` / `rgba(34, 197, 94, 0.22)` |
| Borda de destaque sobre carbono | *(hardcoded)* | `rgba(74, 222, 128, 0.25)` a `rgba(74, 222, 128, 0.45)` |

### 2.5 Cores semânticas e de estado

| Estado | Texto / Ícone | Fundo | Borda / Detalhe |
| --- | --- | --- | --- |
| Sucesso / Salvo | `--success`: `#16A34A` | `--success-bg`: `#F0FDF4` | `rgba(16, 185, 129, 0.35)` em `.response-action-btn.saved` |
| Alerta / Favorito | `--warning`: `#F59E0B` | `--warning-bg`: `#FFFBEB` | Usado em `.fav-btn` (estrela de favoritos) |
| Perigo / Excluir | `--danger`: `#EF4444` | `--danger-bg`: `#FEF2F2` | `.btn-danger` (`#EF4444` com texto `#FFFFFF`) |
| Quiz Stories — Correta | `#FFFFFF` | `rgba(16, 185, 129, 0.9)` | `#FFFFFF` |
| Quiz Stories — Incorreta | `#FFFFFF` | `rgba(239, 68, 68, 0.85)` | — |

### 2.6 Gradientes e transparências

| Uso | Token / Regra | Valor real |
| --- | --- | --- |
| Gradiente da marca (escuro → verde) | `--gradient-brand` | `linear-gradient(135deg, #111315 0%, #16A34A 68%, #22C55E 100%)` |
| Gradiente primário de botões CTA | `--gradient-green` | `linear-gradient(135deg, #16A34A 0%, #22C55E 55%, #4ADE80 100%)` |
| Gradiente de texto destaque (Home) | `--gradient-text` | `linear-gradient(90deg, #15803D 0%, #22C55E 58%, #4ADE80 100%)` |
| Gradiente suave de callout | `--gradient-soft` | `linear-gradient(135deg, rgba(34, 197, 94, 0.09) 0%, rgba(17, 19, 21, 0.04) 100%)` |
| Card de Quiz Stories | `.story-preview-box` | `linear-gradient(145deg, #111315 0%, #14532D 54%, #16A34A 100%)` |
| Halo superior da Home | `.home-stage::before` | `radial-gradient(ellipse at center, rgba(34, 197, 94, 0.08) 0%, rgba(74, 222, 128, 0.03) 45%, rgba(255, 255, 255, 0) 74%)` |
| Halo do mascote | `.orb-halo` | `radial-gradient(circle, rgba(34, 197, 94, 0.28) 0%, rgba(74, 222, 128, 0.14) 46%, rgba(255, 255, 255, 0) 74%)` |
| Overlay de modal | `.modal-overlay` | `rgba(24, 24, 27, 0.36)` + `backdrop-filter: blur(4px)` |
| Backdrop da sidebar mobile | `.sidebar-backdrop` | `rgba(24, 24, 27, 0.35)` + `backdrop-filter: blur(2px)` |

---

## 3. Tipografia

### 3.1 Famílias tipográficas
Carregadas via Google Fonts em `index.html`:
- **Principal (corpo, controles, labels):** `--font-sans`: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (pesos `400`, `500`, `600`, `700`).
- **Display (títulos, saudação, nomes de cards, modais):** `--font-display`: `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif` (pesos `500`, `600`, `700`, `800`).
- **Monoespaçada (código de ficha):** `monospace` (usada exclusivamente em `.sheet-code`).

### 3.2 Escala e hierarquia tipográfica real

| Nível / Elemento | Classe CSS | Família | Tamanho (Desktop / Mobile) | Peso | Line-height | Letter-spacing | Cor |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Saudação principal (Home) | `.home-greeting-main` | `Plus Jakarta Sans` | `36px` / `27px` | `700` | `1.2` | `-0.035em` | `--text-primary` (`criar hoje` em `--gradient-text`) |
| Saudação secundária (Home) | `.home-greeting-sub` | `Plus Jakarta Sans` | `32px` / `24px` | `600` | `1.22` | `-0.03em` | `--text-primary` |
| Título de página (H1) | `.page-title` | `Plus Jakarta Sans` | `28px` / `23px` | `700` | `1.2` | `-0.025em` | `--text-primary` |
| Título de seção (H2) | `.section-heading` | `Plus Jakarta Sans` | `18px` | `700` | `1.5` | `normal` | `--text-primary` |
| Título de ResponseCard | `.response-card-title` | `Plus Jakarta Sans` | `17px` | `700` | `1.3` | `normal` | `--text-primary` |
| Título de modal | `.modal-title` | `Plus Jakarta Sans` | `16.5px` | `700` | `1.5` | `normal` | `--text-primary` |
| Título de card padrão | `.topic-card-title`, `.challenge-format-card h3`, `.sheet-body h4` | `Plus Jakarta Sans` | `16px` | `700` | `1.35` | `normal` | `--text-primary` |
| Título de card compacto / linha | `.library-card-title`, `.history-row-title`, `.chat-thread-title` | `Plus Jakarta Sans` | `15px` | `600`–`700` | `1.5` | `normal` | `--text-primary` |
| Subtítulo de página | `.page-subtitle` | `Inter` | `14.5px` | `400` | `1.5` | `normal` | `--text-secondary` |
| Texto de prompt / mensagem | `.composer-textarea`, `.chat-msg-user`, `.response-callout-text` | `Inter` | `14.5px`–`15px` | `400`–`500` | `1.5`–`1.55` | `normal` | `--text-primary` |
| Corpo padrão (`body`) | `body`, `.social-post-text` | `Inter` | `14px` | `400` | `1.5`–`1.55` | `normal` | `--text-primary` |
| Texto de card / lista / input | `.response-list li`, `.input-field`, `.topic-card-question` | `Inter` | `13.5px` | `400` | `1.5` | `normal` | `--text-primary` / `--text-secondary` |
| Botões secundários / pills / preview | `.btn-secondary`, `.pill`, `.library-card-preview`, `.history-row-preview` | `Inter` | `13px` | `400`–`500` | `1.5` | `normal` | `--text-primary` / `--text-secondary` |
| Chips / botões compactos | `.chip-option`, `.btn-new-chat`, `.btn-ghost`, `.composer-tool-btn` | `Inter` | `12.5px` | `500` | `1.5` | `normal` | `--text-secondary` |
| Seção interna / tooltip / descrição curta | `.response-section-title`, `.suggestion-desc`, `.sidebar-tooltip` | `Inter` | `12px` | `400`–`700` | `1.45` | `0.06em` (uppercase) | `--text-secondary` |
| Labels de formulário / badges / disclaimer | `.form-group-label`, `.badge`, `.demo-disclaimer`, `.sheet-code` | `Inter` | `11.5px` | `500`–`700` | `1.5` | `0.08em` (uppercase) | `--text-secondary` / `--text-muted` |
| Eyebrow / Kicker / Sugestões | `.page-eyebrow`, `.response-card-kicker`, `.suggestions-label` | `Inter` | `11px` | `600`–`700` | `1.5` | `0.08em`–`0.1em` | `--purple-500` / `--purple-600` / `--text-muted` |
| Atalho de teclado (`Ctrl K`) | `.topbar-search-kbd` | `Inter` | `10.5px` | `400` | `1.5` | `normal` | `--text-muted` |

---

## 4. Tokens de design

Trecho real de `src/styles/tokens.css`:

```css
:root {
  /* Fundos */
  --bg-primary: #FFFFFF;
  --bg-secondary: #FAFAFC;
  --bg-tertiary: #F4F5F7;
  --bg-hover: #F0FDF4;

  /* Verde principal (nomes legados --purple-* mantidos no código atual) */
  --purple-500: #22C55E;
  --purple-600: #16A34A;
  --purple-400: #4ADE80;
  --purple-300: #86EFAC;
  --purple-100: #DCFCE7;
  --purple-50: #F0FDF4;

  /* Acento secundário (nomes legados --pink-* + carbono) */
  --pink-500: #15803D;
  --pink-400: #4ADE80;
  --pink-100: #DCFCE7;
  --pink-50: #F0FDF4;
  --carbon-900: #111315;
  --carbon-800: #1C1F23;

  /* Textos e Bordas */
  --text-primary: #111315;
  --text-secondary: #52525B;
  --text-muted: #94A3B8;
  --border-color: #E6E8EC;
  --border-hover: #CBD5E1;
  --border-focus: #22C55E;

  /* Semânticas */
  --success: #16A34A;
  --success-bg: #F0FDF4;
  --warning: #F59E0B;
  --warning-bg: #FFFBEB;
  --danger: #EF4444;
  --danger-bg: #FEF2F2;

  /* Gradientes */
  --gradient-brand: linear-gradient(135deg, #111315 0%, #16A34A 68%, #22C55E 100%);
  --gradient-green: linear-gradient(135deg, #16A34A 0%, #22C55E 55%, #4ADE80 100%);
  --gradient-text: linear-gradient(90deg, #15803D 0%, #22C55E 58%, #4ADE80 100%);
  --gradient-soft: linear-gradient(135deg, rgba(34, 197, 94, 0.09) 0%, rgba(17, 19, 21, 0.04) 100%);

  /* Sombras */
  --shadow-xs: 0 1px 2px rgba(17, 19, 21, 0.03);
  --shadow-sm: 0 2px 8px rgba(17, 19, 21, 0.05), 0 1px 2px rgba(17, 19, 21, 0.02);
  --shadow-md: 0 8px 24px rgba(17, 19, 21, 0.07), 0 2px 6px rgba(17, 19, 21, 0.03);
  --shadow-composer: 0 10px 34px rgba(34, 197, 94, 0.09), 0 2px 8px rgba(17, 19, 21, 0.04);
  --shadow-modal: 0 24px 64px rgba(17, 19, 21, 0.16), 0 4px 16px rgba(17, 19, 21, 0.06);

  /* Raios */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 22px;
  --radius-full: 9999px;

  /* Tipografia e Layout */
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  --font-display: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --sidebar-width: 64px;
  --topbar-height: 58px;
  --transition-fast: 150ms cubic-bezier(0.22, 1, 0.36, 1);
  --transition-base: 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

[data-density="compact"] {
  --topbar-height: 52px;
}
```

---

## 5. Espaçamentos

O sistema segue uma cadência baseada em múltiplos de `4px` (com ajustes finos de `6px`, `10px`, `14px`, `18px`, `22px` em controles densos).

| Contexto | Valor real | Classe |
| --- | --- | --- |
| Largura da sidebar (desktop) | `64px` (`--sidebar-width`) | `.sidebar` |
| Largura da sidebar (mobile drawer) | `248px` | `.sidebar` (`<= 768px`) |
| Altura da topbar | `58px` (padrão) / `52px` (compacta) | `.topbar` |
| Padding horizontal da topbar | `24px` (desktop) / `12px` (mobile) | `.topbar` |
| Padding da página interna | `36px 28px 64px` (confortável), `24px 24px 48px` (compacta), `22px 16px 48px` (mobile) | `.page-wrapper` |
| Margem inferior do cabeçalho de página | `28px` | `.page-header` |
| Gap de grids principais | `12px` (Home sugestões), `16px` (Desafios, Fichas, Pautas, Biblioteca), `18px` (Social), `24px` (Criar conteúdo) | `.*-grid` |
| Padding interno de cards | `16px` (sugestão), `18px` (biblioteca, social, ficha), `20px` (desafio, pauta, modal body), `24px` (formulário de criação) | `.*-card` |
| Gap interno de cards | `10px` a `16px` (`20px` entre grupos do `.form-card`) | `.*-card` |
| Gap entre mensagens no Chat | `24px` | `.chat-messages` |
| Padding de modais | Header `18px 22px`, Body `20px 22px`, Footer `14px 22px` | `.modal-*` |
| Espaço entre filtros/pills/chips | `8px` | `.filter-pills`, `.chip-grid` |

---

## 6. Bordas, raios e sombras

### 6.1 Escala de `border-radius`

| Token | Valor | Onde é utilizado |
| --- | --- | --- |
| `--radius-sm` | `8px` | Botões ghost, `.topbar-icon-btn`, `.response-action-btn`, `.modal-close`, `.sidebar-tooltip`, `.fav-btn`, `.mobile-menu-btn` |
| `--radius-md` | `12px` | `.btn-primary`, `.btn-secondary`, `.btn-danger`, `.input-field`, `.textarea-field`, `.select-field`, `.sidebar-item`, `.suggestion-icon`, `.challenge-icon-box`, `.response-tip`, `.toast`, `.social-poll-opt` |
| `--radius-lg` | `16px` | `.suggestion-card`, `.response-card`, `.challenge-format-card`, `.production-sheet-card`, `.topic-card`, `.library-card`, `.history-row`, `.brand-dropdown`, `.empty-state`, `.social-studio-bar`, `.story-preview-box`, `.chat-thinking` |
| `--radius-xl` | `22px` | `.composer-card`, `.form-card`, `.result-panel-empty`, `.social-preview-card`, `.modal-card` |
| `--radius-full` | `9999px` | `.btn-new-chat`, `.badge`, `.pill`, `.chip-option`, `.composer-tool-btn`, `.style-select`, `.composer-send-btn`, `.sidebar-avatar-btn`, `.mascot-speech-bubble` |

*Exceções registradas:* `.chat-msg-user` usa `18px 18px 4px 18px`; `.response-callout` usa `0 12px 12px 0` com `border-left: 3px solid var(--purple-500)`; `.sheet-code` usa `6px`; `.topbar-search-kbd` usa `4px`.

### 6.2 Escala de sombras (`box-shadow`)

| Token | Valor | Uso |
| --- | --- | --- |
| `--shadow-xs` | `0 1px 2px rgba(17, 19, 21, 0.03)` | Repouso de cards (`.suggestion-card`, `.form-card`, `.challenge-format-card`, `.topic-card`, `.library-card`, `.production-sheet-card`) |
| `--shadow-sm` | `0 2px 8px rgba(17, 19, 21, 0.05), 0 1px 2px rgba(17, 19, 21, 0.02)` | `.response-card`, `.social-preview-card` e hover de cards clicáveis |
| `--shadow-md` | `0 8px 24px rgba(17, 19, 21, 0.07), 0 2px 6px rgba(17, 19, 21, 0.03)` | `.brand-dropdown`, `.sidebar-tooltip`, `.toast`, `.mascot-speech-bubble` |
| `--shadow-composer` | `0 10px 34px rgba(34, 197, 94, 0.09), 0 2px 8px rgba(17, 19, 21, 0.04)` | `.composer-card` (destaque sutil verde na caixa de IA) |
| `--shadow-modal` | `0 24px 64px rgba(17, 19, 21, 0.16), 0 4px 16px rgba(17, 19, 21, 0.06)` | `.modal-card` e `.sidebar` aberta no mobile |

---

## 7. Componentes reutilizáveis

### Inventário completo de componentes React existentes (`src/components/`)

| Arquivo | Papel | Reutilizado em |
| --- | --- | --- |
| `src/components/Sidebar.jsx` | Rail lateral fixo de `64px` (drawer `248px` no mobile) com 7 rotas, divisores, Ajuda, Configurações, Avatar e tooltips | `App.jsx` (global) |
| `src/components/TopBar.jsx` | Cabeçalho sticky (`58px`) com seletor de modo (`Matchday AI`), busca (`Ctrl K`), Histórico e botão `Nova conversa` | `App.jsx` (global) |
| `src/components/Orb3D.jsx` | Mascote animado interativo (`lg`, `md`, `sm`; props `animated`, `thinking`, `attentive`, `interactive`) | `HomePage`, `ChatPage`, `CreateContentPage` |
| `src/components/BolaLabLogo.jsx` | Miniatura do mascote (`/mascot.png`, `30×26px`) usada no topo da sidebar | `Sidebar.jsx` |
| `src/components/PromptComposer.jsx` | Caixa de entrada de IA com auto-resize, botão Anexar, seletor de estilo, indicador `Matchday AI ativo` e envio | `HomePage`, `ChatPage` |
| `src/components/ResponseCard.jsx` | Card estruturado de saída de IA (kicker, título, badges, callout, seções com bullets, dica, barra de 4 ações + disclaimer) | `ChatPage`, `CreateContentPage`, `ChallengesPage` |
| `src/components/Modals.jsx` | 6 modais: `SearchModal`, `ProductionSheetModal`, `HelpModal`, `VisualSettingsModal`, `ProfileModal`, `ConfirmDeleteModal` | `App.jsx` |

### Catálogo visual e comportamental dos elementos de UI

#### 7.1 Botões
- **Primário (`.btn-primary`):** fundo `--gradient-green`, texto `#FFFFFF`, `13.5px` (`600`), `padding: 10px 18px`, `border-radius: 12px`, sombra verde `0 4px 14px rgba(34, 197, 94, 0.26)`. Hover: `opacity: 0.94`, `translateY(-1px)`. Disabled: `opacity: 0.55`, sem deslocamento.
- **Secundário (`.btn-secondary`):** fundo `#FFFFFF`, texto `#111315`, borda `1px solid #E6E8EC`, `13px` (`500`), `padding: 8px 14px`, `border-radius: 12px`. Hover: fundo `#FAFAFC`, borda `#CBD5E1`.
- **Ghost (`.btn-ghost`):** fundo transparente, texto `#52525B`, `12.5px` (`500`), `padding: 6px 10px`, `border-radius: 8px`. Hover: fundo `#FAFAFC`, texto `#111315`.
- **Perigo (`.btn-danger`):** fundo `#EF4444`, texto `#FFFFFF`, `13px` (`500`), `padding: 8px 14px`, `border-radius: 12px`. Hover: `opacity: 0.9`.
- **CTA de TopBar (`.btn-new-chat`):** pill `height: 34px`, `padding: 0 13px`, fundo `#111315`, texto `#FFFFFF`, `12.5px` (`500`). Hover: fundo `#16A34A`, `translateY(-1px)`.
- **Botão de envio do Composer (`.composer-send-btn`):** círculo `36×36px`, fundo `#111315`, ícone `#4ADE80`. Hover: fundo `#16A34A`, ícone `#FFFFFF`, `scale(1.06)`. Disabled: fundo `#F4F5F7`, ícone `#94A3B8`.
- **Ação de card (`.response-action-btn`):** `padding: 6px 11px`, `border-radius: 8px`, `12px` (`500`), fundo `#FFFFFF`, borda `#E6E8EC`, texto `#52525B`. Hover: fundo `#F0FDF4`, borda `#86EFAC`, texto `#16A34A`. Estado `.saved`: fundo `#F0FDF4`, texto `#16A34A`, borda `rgba(16, 185, 129, 0.35)`.

#### 7.2 Formulários (Inputs, Textareas, Selects, Chips e Pills)
- **`.input-field`, `.textarea-field`, `.select-field`:** largura `100%`, fundo `#FFFFFF`, borda `1px solid #E6E8EC`, `border-radius: 12px`, `padding: 10px 14px`, `13.5px`. Foco: borda `#22C55E` + `box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.14)`. Textarea tem `min-height: 96px` e `resize: vertical`.
- **Busca com ícone (`.search-input-wrap`):** ícone `Search` `16px` posicionado à esquerda (`left: 13px`, cor `#94A3B8`), input com `padding-left: 38px`.
- **Pills de filtro (`.pill`):** `padding: 7px 14px`, `border-radius: 9999px`, `13px` (`500`), fundo `#FAFAFC`, borda `#E6E8EC`. Ativo (`.active`): fundo `#F0FDF4`, texto `#16A34A`, borda `#4ADE80`.
- **Chips de formulário (`.chip-option`):** `padding: 7px 13px`, `border-radius: 9999px`, `12.5px` (`500`). Selecionado (`.selected`): fundo `#F0FDF4`, texto `#16A34A`, borda `#22C55E` + anel `0 0 0 1px rgba(34, 197, 94, 0.18)`.
- **Dropdown da TopBar (`.brand-dropdown`):** `width: 256px`, fundo `#FFFFFF`, borda `#E6E8EC`, `border-radius: 16px`, `--shadow-md`, itens com título + descrição e check verde no selecionado.

#### 7.3 Badges
- **Neutro (`.badge`):** `padding: 3px 9px`, `border-radius: 9999px`, `11.5px` (`500`), fundo `#F4F5F7`, texto `#52525B`.
- **Verde suave (`.badge-purple`):** fundo `#F0FDF4`, texto `#16A34A`, borda `1px solid rgba(34, 197, 94, 0.2)`.
- **Carbono neon (`.badge-pink`):** fundo `#111315`, texto `#4ADE80`, borda `1px solid rgba(74, 222, 128, 0.25)`.

#### 7.4 Cards
- **Card padrão clicável** (`.suggestion-card`, `.challenge-format-card`, `.topic-card`, `.library-card`): fundo `#FFFFFF`, borda `1px solid #E6E8EC`, `border-radius: 16px`, `--shadow-xs`. Hover: borda `#86EFAC`, `--shadow-sm` e `translateY(-2px)` (exceto `.library-card`, que não desloca verticalmente).
- **Card estruturado de IA (`.response-card`):** cabeçalho com gradiente sutil (`#F7FEF9 → #FFFFFF`), bloco `.response-callout` com barra lateral verde `3px`, lista com marcadores circulares `6px` em `#4ADE80`, caixa `.response-tip` em `#FAFAFC` e rodapé `.response-actions`.
- **Card de prévia social (`.social-preview-card`):** `border-radius: 22px`, `--shadow-sm`, topo com avatar circular `34px` (`#111315` + texto `#4ADE80`), conteúdo interativo (enquete com barras animadas em `rgba(34, 197, 94, 0.16)` ou `.story-preview-box` escuro-verde) e rodapé de cópia/salvamento.

#### 7.5 Modais, Tooltips, Empty States e Toasts
- **Modais (`.modal-card`):** 3 larguras — padrão `600px`, `.modal-sm` `440px`, `.modal-lg` `720px`; `max-height: 88vh`, `border-radius: 22px`, `--shadow-modal`, header + body com scroll interno + footer `#FAFAFC`.
- **Tooltips (`.sidebar-tooltip`):** fundo `#111315`, texto `#FFFFFF`, `12px`, `padding: 5px 10px`, `border-radius: 8px`, aparece à direita (`left: calc(100% + 12px)`) no hover em desktop (oculto em mobile).
- **Estado vazio (`.empty-state` / `.result-panel-empty`):** fundo `#FAFAFC`, borda `1px dashed #E6E8EC`, centralizado, ícone em caixa `48×48px` (`#F0FDF4` / `#22C55E`) ou mascote `md`, título `16px`, descrição `13.5px` e CTA opcional.
- **Toast (`.toast-container` / `.toast`):** fixo no canto inferior direito (`bottom: 22px; right: 22px`), fundo `#111315`, texto `#FFFFFF`, ponto indicador `7px` em `#4ADE80`, auto-dismiss em `2800ms`.

#### 7.6 Biblioteca de ícones (`lucide-react`)
Ícones efetivamente utilizados no projeto:
- **Navegação:** `Home`, `Sparkles`, `Flame`, `MessageSquareQuote`, `Share2`, `Bookmark`, `History`, `HelpCircle`, `SlidersHorizontal`, `Menu`, `ChevronDown`, `Search`, `Plus`, `ArrowLeft`, `ArrowRight`.
- **Ações e feedback:** `ArrowUp`, `Paperclip`, `Copy`, `Check`, `RefreshCw`, `FileText`, `Clock`, `Wand2`, `Trophy`, `Zap`, `BarChart3`, `Star`, `Trash2`, `X`, `RotateCcw`, `MessageSquare`, `Heart`, `MessageCircle`, `Send`.
- **Tamanhos padrão:** `19px` na sidebar, `15px–16px` em topbar/botões primários/busca, `13px–14px` em botões secundários/ações, `11px–12px` em badges/disclaimers.

---

## 8. Layout e estrutura

### 8.1 App Shell
- `.app-shell`: layout flex horizontal (`min-height: 100vh`).
- `.sidebar`: fixa à esquerda (`64px`), `z-index: 40`.
- `.app-main`: `margin-left: 64px`, `width: calc(100% - 64px)`, flex vertical.
- `.topbar`: `position: sticky; top: 0`, altura `58px`, `z-index: 30`.
- `.page-content`: `flex: 1`, recebe a página ativa.

### 8.2 Padrões de grade por tela

| Tela | Container | Largura máx. | Estrutura de colunas (Desktop) |
| --- | --- | --- | --- |
| **Início (Home)** | `.home-stage` + `.home-center` | `740px` | Coluna única centralizada verticalmente + `.suggestions-grid` em `4 colunas` (`repeat(4, 1fr)`) |
| **Chat (Conversa)** | `.chat-layout` | `820px` | Coluna única com header fixo do tópico, thread rolável e `.chat-composer-sticky` fixo na base |
| **Criar conteúdo** | `.page-wrapper` + `.create-grid` | `1060px` | `2 colunas assimétricas` (`1.08fr` formulário / `0.92fr` resultado) |
| **Desafios e brincadeiras** | `.page-wrapper` | `1060px` | `.challenges-grid` em `4 colunas` + `.sheets-grid` em `2 colunas` |
| **Pautas e debates** | `.page-wrapper` | `1060px` | Barra de `.filter-pills` + `.topics-grid` em `2 colunas` |
| **Conteúdo social** | `.page-wrapper` | `1060px` | `.social-studio-bar` horizontal + `.filter-pills` + `.social-grid` em `2 colunas` |
| **Biblioteca** | `.page-wrapper` | `1060px` | `.toolbar-row` + `.filter-pills` + `.library-grid` em `3 colunas` |
| **Histórico** | `.page-wrapper` | `1060px` | `.toolbar-row` + `.history-list` em `1 coluna` (linhas horizontais) |

---

## 9. Navegação

- **Roteamento:** SPA controlada por estado React em `src/App.jsx` (`route`: `'home' | 'chat' | 'create' | 'challenges' | 'topics' | 'social' | 'library' | 'history'`), sem recarregamento de página.
- **Sidebar esquerda (`.sidebar`):**
  - Bloco superior: logo (volta para `home`), divisor `24px`, 7 itens de navegação com barra ativa vertical de `3×20px` à esquerda (`--gradient-green`). Quando `route === 'chat'`, o ícone `Início` permanece marcado como ativo.
  - Bloco inferior: divisor, `Ajuda`, `Configurações visuais` e avatar `PR` (abre `ProfileModal`).
- **TopBar (`.topbar`):**
  - Esquerda: botão hambúrguer (apenas mobile `<= 768px`) + seletor `Matchday AI` com badge do modo ativo (`Criativo`, `Editorial`, `Social`).
  - Direita: botão `Buscar` (atalho global `Ctrl + K` / `Cmd + K`), botão `Histórico` e CTA pill `Nova conversa`.
- **Persistência local:** preferências visuais, histórico, biblioteca, pautas e posts sociais são sincronizados em `localStorage` sob chaves `matchdayai_*_v2`.

---

## 10. Responsividade

O projeto define **dois breakpoints oficiais** em CSS:

### Tablet (`@media (max-width: 1024px)`)
- `.suggestions-grid` e `.challenges-grid`: passam de `4` para `2 colunas`.
- `.create-grid`: passa de `2 colunas` para `1 coluna` (resultado abaixo do formulário).
- `.library-grid`: passa de `3` para `2 colunas`.

### Mobile (`@media (max-width: 768px)`)
- **Sidebar:** vira drawer lateral de `248px` oculto via `translateX(-100%)`, aberto por `.mobile-menu-btn` com `.sidebar-backdrop` em blur; exibe rótulos textuais (`.sidebar-mobile-label`) e oculta `.sidebar-tooltip`.
- **Main:** `margin-left: 0; width: 100%`.
- **TopBar:** padding reduzido para `0 12px`; oculta `.brand-selector-badge`, `.topbar-search-text`, `.topbar-search-kbd` e `.topbar-history-text`; mantém `Matchday AI` e `+ Nova conversa` em linha única sem quebra (`white-space: nowrap`).
- **Grids:** todos os grids (`.suggestions-grid`, `.challenges-grid`, `.sheets-grid`, `.topics-grid`, `.social-grid`, `.library-grid`) colapsam para `1 coluna`.
- **Tipografia e espaçamentos:** `.page-wrapper` reduz para `22px 16px 48px`; `.page-title` vai de `28px` para `23px`; saudação da Home vai de `32px / 36px` para `24px / 27px`; `.history-row` empilha verticalmente.

---

## 11. Animações e interações

### 11.1 Transições padrão
- `--transition-fast: 150ms cubic-bezier(0.22, 1, 0.36, 1)` — botões, inputs, pills, chips, tooltips, dropdowns.
- `--transition-base: 220ms cubic-bezier(0.22, 1, 0.36, 1)` — cards, sidebar drawer, transições de mascote.
- Barras de enquete social: `width 350ms cubic-bezier(0.22, 1, 0.36, 1)`.

### 11.2 Keyframes existentes
- `fadeIn` (`140ms` a `320ms`): entrada suave de páginas (`translateY(8px) → 0`), mensagens, dropdowns e toasts.
- `modalIn` (`180ms`): entrada de modais com `translateY(10px) scale(0.98) → scale(1)`.
- `dotBounce` (`1.2s`): 3 pontos verdes pulsantes no indicador de processamento do Chat.
- `orbPulse` (`4.2s`): respiração do halo verde atrás do mascote.
- **Mascote carismático (`Orb3D.jsx` + `pages.css`):**
  - `mascotCharismaFloat` (`3.8s`) + `mascotShadowBreath` (`3.8s`): flutuação leve com inclinação (`-1.2deg` a `1.6deg`) e sombra sincronizada.
  - `mascotBlink` (`4.6s`): piscar orgânico dos olhos SVG.
  - `mascotExcitedHop` (`680ms`) + `sparklePop` (`1.15s`): pulo elástico, olhos sorridentes (`^ ^`), sparkles verdes e balão de fala ao clicar/passar o mouse.
  - `mascotThinkingBounce` (`1.1s`): balanço animado durante geração de respostas.
  - Olhar interativo: acompanha o cursor (`±4.5px / ±3.5px`) e olha atento para baixo (`+4.5px`) quando o usuário digita na Home.

---

## 12. Estados de interface

| Estado | Como é representado hoje |
| --- | --- |
| **Carregamento / Pensando** | No Chat: `.chat-thinking` com `<Orb3D size="sm" animated thinking />` + texto + `.thinking-dots`. Em Criar Conteúdo: `.result-panel-empty` com `<Orb3D size="md" animated thinking />` e botão `.btn-primary:disabled`. |
| **Estado vazio** | `.empty-state` (Biblioteca/Histórico sem resultados) e `.result-panel-empty` (antes de gerar conteúdo), com borda tracejada `#E6E8EC`, fundo `#FAFAFC` e ação sugerida. |
| **Sucesso / Salvo** | Toast escuro com ponto verde `#4ADE80` + botão `.response-action-btn.saved` em fundo `#F0FDF4` e texto `#16A34A` + ícone `Check` em cópia (`1600ms–1800ms`). |
| **Alerta / Favorito** | Botão `.fav-btn.active` em `#F59E0B` com hover `#FFFBEB`. |
| **Erro / Destrutivo** | Confirmação obrigatória via `ConfirmDeleteModal` com `.btn-danger` (`#EF4444`) antes de excluir itens da Biblioteca ou Histórico. |
| **Aviso demonstrativo** | `.demo-disclaimer` discreto (`11.5px`, `--text-muted`) abaixo dos cards de resposta: *"Resposta demonstrativa — IA simulada nesta versão."* |

---

## 13. Exemplos de implementação

Estes trechos reais demonstram como estruturar novas telas (como **Cortes Inteligentes / Clip Studio**) reaproveitando 100% dos padrões existentes.

### 13.1 Estrutura padrão de nova página interna

```jsx
<div className="page-wrapper">
  <header className="page-header">
    <div>
      <div className="page-eyebrow">
        <Scissors size={13} />
        <span>Clip Studio</span>
      </div>
      <h1 className="page-title">Cortes inteligentes</h1>
      <p className="page-subtitle">
        Identifique os melhores momentos da transmissão e prepare clipes prontos.
      </p>
    </div>

    <button type="button" className="btn-primary">
      <Wand2 size={16} />
      <span>Gerar cortes</span>
    </button>
  </header>

  <div className="filter-pills">
    <button type="button" className="pill active">Todos</button>
    <button type="button" className="pill">Gols e lances</button>
    <button type="button" className="pill">Debate de bancada</button>
  </div>
</div>
```

### 13.2 Card nativo utilizando exclusivamente tokens do Design System

```css
.clip-card {
  background: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-lg);
  padding: 18px;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: all var(--transition-base);
}

.clip-card:hover {
  border-color: var(--purple-300); /* #86EFAC — verde suave oficial */
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}
```

### 13.3 Painel dividido de configuração + prévia (padrão `.create-grid`)

```jsx
<div className="create-grid">
  <div className="form-card">
    <div>
      <label className="form-group-label">Formato do corte</label>
      <div className="chip-grid">
        <button type="button" className="chip-option selected">Vertical 9:16</button>
        <button type="button" className="chip-option">Quadrado 1:1</button>
        <button type="button" className="chip-option">Horizontal 16:9</button>
      </div>
    </div>
  </div>

  <div className="result-panel-empty">
    <Orb3D size="md" animated />
    <h3>Sua prévia aparecerá aqui</h3>
    <p>Selecione o trecho e os parâmetros ao lado para preparar o corte.</p>
  </div>
</div>
```

---

## 14. Regras obrigatórias para novas telas

### 14.1 Diretrizes oficiais (obrigatórias para Clip Studio e futuras entregas)

1. **Toda nova tela deve seguir o Design System oficial.**
2. **Não criar uma nova identidade visual para funcionalidades isoladas** (ex.: não transformar o Clip Studio em um editor dark mode isolado fora do padrão claro da plataforma, salvo área estritamente necessária de player de vídeo).
3. **Não introduzir novas cores sem justificativa.** Utilizar exclusivamente os tokens de `tokens.css` (branco `#FFFFFF`, superfície `#FAFAFC`, verde `#22C55E`/`#16A34A`/`#4ADE80`, preto carbono `#111315` e bordas `#E6E8EC`).
4. **Não inventar componentes quando já existir um equivalente.** Reutilizar `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.input-field`, `.pill`, `.chip-option`, `.badge`, `.modal-card`, `ResponseCard`, `Orb3D` e o sistema de toast global.
5. **Reutilizar estilos, componentes e tokens existentes** em `tokens.css`, `global.css` e `pages.css`.
6. **Preservar a tipografia e a hierarquia visual** (`Plus Jakarta Sans` para títulos/cards e `Inter` para corpo/controles, mantendo a escala documentada na Seção 3).
7. **Manter o mesmo padrão de espaçamento e arredondamento** (`.page-wrapper` de `1060px`, `border-radius` em `--radius-md`/`--radius-lg`/`--radius-xl`, paddings de `16px–24px`).
8. **Respeitar o comportamento responsivo** nos breakpoints `1024px` (tablet) e `768px` (mobile), evitando qualquer rolagem horizontal.
9. **Evitar excesso de elementos decorativos.**
10. **Não adicionar gradientes, brilhos ou efeitos desnecessários** fora dos já definidos (`--gradient-green`, `--gradient-text`, `--gradient-soft` e halo do mascote).
11. **Priorizar consistência, simplicidade e familiaridade** para que novas funcionalidades pareçam nativas do Matchday AI.

### 14.2 Relatório de inconsistências e exceções atuais (auditoria sem alterações)

Durante a inspeção do código-fonte atual, foram identificadas as seguintes exceções/legados — **registrados aqui para ciência, sem modificar o código existente**:

1. **Nomenclatura legada de variáveis CSS (`tokens.css`):** os tokens de verde e acento ainda se chamam `--purple-50` a `--purple-600`, `--pink-50` a `--pink-500` e `.badge-purple` / `.badge-pink`, embora seus valores reais sejam verdes (`#22C55E`, `#16A34A`, `#4ADE80`, `#15803D`) e preto carbono (`#111315`).
2. **Nomes legados de arquivos/IDs internos:** `src/components/BolaLabLogo.jsx`, `src/components/Orb3D.jsx` e os IDs `#bolalab-prompt-input` / `#bolalab-writing-style` em `PromptComposer.jsx` ainda carregam nomes anteriores, embora toda a interface visível já exiba **Matchday AI** e o novo mascote.
3. **Valores hardcoded fora dos tokens:**
   - Scrollbar em `global.css` usa `#E2E2EC` / `#C8C8D8` (resquício de paleta anterior levemente arroxeada).
   - Bordas translúcidas em `.topbar`, `.composer-footer`, `.topic-card-footer`, `.social-card-top` e `.library-card-footer` usam `rgba(234, 234, 240, 0.7)` em vez de `var(--border-color)`.
   - `.modal-overlay` e `.sidebar-backdrop` usam `rgba(24, 24, 27, 0.36/0.35)` em vez de `rgba(17, 19, 21, ...)`.
   - `.response-action-btn.saved` e `.story-quiz-opt.correct` usam `rgba(16, 185, 129, ...)` (esmeralda `#10B981`) em vez do `#22C55E`/`#16A34A` principal.
4. **Uso pontual de estilos inline:** `Modals.jsx`, `ChatPage.jsx`, `SocialPage.jsx` e `LibraryPage.jsx` usam `style={{ ... }}` inline para pequenos ajustes de layout/grid (ex.: cartões de estatísticas no `ProfileModal` e `ProductionSheetModal`).
5. **Elevação no hover de cards:** `.suggestion-card`, `.challenge-format-card` e `.topic-card` aplicam `transform: translateY(-2px)` no hover, enquanto `.library-card` apenas altera borda e sombra.

---

## 15. Referências visuais reais

Screenshots reais capturadas diretamente da aplicação em execução (`1440×900`, sem mockups nem alterações):

### 15.1 Início / Assistente de IA (`HomePage.jsx`)
Demonstra o app shell (sidebar fixa `64px` + topbar sticky), mascote animado com sombra no chão, saudação com `--gradient-text`, `PromptComposer` centralizado e grade de 4 sugestões.

![Tela Início — Matchday AI](docs/screenshots/home.png)

### 15.2 Conversa IA (`ChatPage.jsx` + `ResponseCard.jsx`)
Demonstra o padrão de conversa (`max-width: 820px`), bolha do usuário à direita, `ResponseCard` estruturado com callout lateral verde, lista de regras, dica, barra de ações, aviso demonstrativo e composer fixo na base.

![Tela Chat — Matchday AI](docs/screenshots/chat.png)

### 15.3 Criar conteúdo (`CreateContentPage.jsx`)
Demonstra o cabeçalho padrão (`.page-header` com eyebrow, H1 e subtítulo), layout assimétrico `.create-grid`, `.form-card` com `.chip-option` selecionáveis, `.textarea-field`, `.btn-primary` e `.result-panel-empty` com mascote.

![Tela Criar conteúdo — Matchday AI](docs/screenshots/criar-conteudo.png)

### 15.4 Desafios e brincadeiras (`ChallengesPage.jsx`)
Demonstra grade de 4 cards de formatos (`.challenges-grid`) com ícones em caixa verde suave, badges de duração e seção inferior de fichas de produção em 2 colunas (`.sheets-grid`).

![Tela Desafios e brincadeiras — Matchday AI](docs/screenshots/desafios.png)

### 15.5 Pautas e debates (`TopicsPage.jsx`)
Demonstra cabeçalho com CTA `.btn-primary` à direita, barra horizontal de filtros `.filter-pills` e grade de 2 colunas de cards editoriais (`.topics-grid`).

![Tela Pautas e debates — Matchday AI](docs/screenshots/pautas-debates.png)

### 15.6 Conteúdo social (`SocialPage.jsx`)
Demonstra barra de estúdio (`.social-studio-bar`), filtros por formato e grade de 2 colunas com `.social-preview-card` (enquete interativa e card escuro-verde `.story-preview-box`).

![Tela Conteúdo social — Matchday AI](docs/screenshots/conteudo-social.png)
