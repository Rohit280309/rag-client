# CogniRAG Frontend (`rag-client`)

The web client for **CogniRAG**, an intelligent Retrieval-Augmented Generation (RAG) document chat application built with **React 19**, **TypeScript**, and **Vite**.

It provides user authentication, knowledge base document management (via direct S3 presigned uploads), multi-document chat context attachment, and real-time Server-Sent Events (SSE) token streaming across desktop, tablet, and mobile viewports.

---

## Tech Stack

- **Framework:** React `^19.2.8`
- **Language:** TypeScript `~6.0.2`
- **Build Tool:** Vite `^8.3.0` (`@vitejs/plugin-react`)
- **Styling:** Custom CSS design system (`src/index.css`) with CSS variables, glassmorphic dark theme, `100dvh` viewport handling, and responsive mobile drawer navigation
- **Linting:** ESLint (`eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)
- **Package Manager:** Yarn `4.18.0` (Node `20.19+` or `22.12+` recommended for Vite 8; npm scripts also work)

---

## Setup Guide

### 1. Prerequisites

- **Node.js:** `20.19+` or `22.12+`
- **Package Manager:** Yarn 4 (via Corepack) or npm
- **Backend Server:** Ensure [`rag-server`](../rag-server) is running (by default on `http://localhost:5000`)

### 2. Configure Environment Variables

Create or verify `rag-client/.env` at the root of `rag-client`:

```env
VITE_API_URL=http://localhost:5000/api
```

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL for all REST and SSE requests to `rag-server`. |

### 3. Install Dependencies

From the `rag-client` directory:

```bash
yarn install
# or
npm install
```

### 4. Start the Development Server

```bash
yarn dev
# or
npm run dev
```

Vite will start the local dev server (typically at `http://localhost:5173`) with Hot Module Replacement (HMR).

### 5. Build, Preview & Lint

```bash
# Type-check (tsc -b) and build production bundle into dist/
yarn build

# Preview the production build locally
yarn preview

# Run ESLint across the project
yarn lint
```

---

## Project Structure

```text
rag-client/
├── public/                              # Static public assets (favicon.svg, icons.svg)
├── src/
│   ├── api/                             # API client, auth, chat SSE, and S3 upload helpers
│   │   ├── api.ts                       # Fetch wrapper, Bearer auth header injection & 401 refresh queue
│   │   ├── auth.ts                      # /auth/login, /auth/signup, /auth/refresh, /auth/me calls
│   │   ├── chat.ts                      # Chat CRUD, document attach/detach & SSE /chat/answer-stream
│   │   └── document.ts                  # Presigned URL request, S3 XHR upload, polling & delete
│   ├── assets/                          # Bundled image/SVG assets
│   ├── components/                      # Shared UI primitives
│   │   ├── Icons.tsx                    # Custom inline SVG icon components
│   │   └── MarkdownView.tsx             # Custom markdown parser & code block renderer with copy button
│   ├── context/                         # Global React state
│   │   ├── AuthContext.tsx              # AuthProvider managing user session & token lifecycle
│   │   ├── AuthContextDefinition.ts     # React Context definition & AuthContextType interface
│   │   └── useAuth.ts                   # Custom hook consuming AuthContext
│   ├── pages/
│   │   ├── auth/                        # Authentication screen (Sign In / Create Account)
│   │   │   ├── components/
│   │   │   │   ├── AuthForm.tsx         # Tabbed login/signup form with validation & error display
│   │   │   │   └── AuthShowcase.tsx     # Desktop feature showcase panel
│   │   │   ├── AuthScreen.tsx           # Responsive split auth page + compact mobile brand header
│   │   │   └── index.ts
│   │   └── chat/                        # Main authenticated RAG workspace
│   │       ├── components/
│   │       │   ├── ActiveDocumentBanner.tsx  # Standalone single-document status banner component
│   │       │   ├── ChatHeader.tsx       # Top navbar with mobile drawer toggle, user pill & Sign Out
│   │       │   ├── ChatMain.tsx         # Message thread, empty suggestions, file attach & sticky input
│   │       │   ├── ChatSidebar.tsx      # Chats & Knowledge Base tabs + responsive mobile slide-over drawer
│   │       │   ├── ChatSources.tsx      # Standalone collapsible retrieved-chunks component (currently unused)
│   │       │   └── DocumentUploadCard.tsx    # Standalone drag-and-drop upload card component
│   │       ├── ChatDashboard.tsx        # Workspace coordinator (chats, documents, SSE stream, drawer state)
│   │       └── index.ts
│   ├── types/                           # Shared TypeScript interfaces
│   │   ├── auth.ts                      # User, AuthData, ApiResponse, LoginPayload, SignupPayload
│   │   └── document.ts                  # DocumentUploadUrl*, DocumentItem, DocumentStatusResponse, UploadedDocument
│   ├── utils/
│   │   └── fileTypes.ts                 # Allowed document/code extensions & file type detection helpers
│   ├── App.tsx                          # Auth-gated root router (loading splash, AuthScreen, ChatDashboard)
│   ├── App.css                          # Legacy Vite starter styles (unused)
│   ├── index.css                        # Main design system & responsive breakpoints
│   └── main.tsx                         # React DOM root mount
├── .env                                 # Local Vite environment variables (VITE_API_URL)
├── eslint.config.js                     # Flat ESLint configuration
├── index.html                           # HTML entry point & Google Fonts (Inter, Outfit, JetBrains Mono)
├── package.json                         # Dependencies and scripts
├── tsconfig.json                        # Root TypeScript references
├── tsconfig.app.json                    # App TypeScript compiler config
├── tsconfig.node.json                   # Node/Vite config TypeScript compiler config
└── vite.config.ts                       # Vite configuration
```

---

## Architecture & Key Flows

### Authentication & Token Refresh (`src/context/`, `src/api/api.ts`)
- Access and refresh tokens are stored in `localStorage` under `rag_access_token` and `rag_refresh_token`.
- On initial load, `AuthProvider` validates the stored access token via `GET /auth/me` and falls back to `POST /auth/refresh` if expired.
- `request()` in `src/api/api.ts` automatically attaches `Authorization: Bearer <token>`, intercepts `401` responses on protected routes, refreshes the token once (`isRefreshing`), and replays queued requests (`refreshSubscribers`).

### Workspace & Responsive Layout (`src/pages/chat/`, `src/index.css`)
- **Desktop (`> 768px`):** Two-column grid (`280px` sidebar + fluid chat area; `240px` sidebar at `<= 992px`).
- **Mobile (`<= 768px`):** `ChatSidebar` transforms into a fixed slide-over drawer toggled from `ChatHeader` with backdrop dismissal and `Escape` key support. Uses `100dvh`, `1rem` input font sizes (preventing iOS Safari auto-zoom), horizontally scrollable attached-file chips, and always-visible touch delete actions.

### Document Ingestion & Attachment (`src/api/document.ts`, `src/pages/chat/components/ChatMain.tsx`)
- Supports documents (`.pdf`, `.txt`, `.docx`, `.md`, `.csv`, `.json`, `.yaml`, `.yml`, `.toml`) and source code/config files (`.ts`, `.tsx`, `.js`, `.py`, `.go`, `.java`, `.rs`, `.prisma`, `.sql`, etc.) up to **50 MB** (`src/utils/fileTypes.ts`).
- Selecting a file via the paperclip button requests a presigned URL (`POST /document/upload-documents`), uploads directly to S3 via `XMLHttpRequest` with progress updates, and attaches the document to the active chat.
- **Large Paste Auto-Conversion:** Pasting text with `>= 80` lines or `>= 2500` characters into the chat input automatically detects the language/extension and converts the snippet into an uploaded file attachment.
- The **Knowledge** tab in `ChatSidebar` lists previously uploaded documents with chunk count and processing status (`READY`, `Embedding`, `Failed`), allowing one-click attachment to the current conversation or deletion.

### Streaming Chat & Markdown Rendering (`src/api/chat.ts`, `src/components/MarkdownView.tsx`)
- Questions are sent via `POST /chat/answer-stream` along with the browser's IANA time zone (`x-user-timezone` header and `timeZone` payload field) and attached `documentId` / `documentIds`.
- `askChatQuestionStreamApi` parses SSE events (`meta`, `chunk`, `done`, `error`) and streams assistant tokens directly into `ChatDashboard` state.
- `MarkdownView` renders headings, paragraphs, bold/italic/inline code, ordered/unordered/nested lists, horizontal rules, and fenced code blocks with language labels and copy-to-clipboard buttons, while stripping any inline `[Source N]` citation tags.

---

## Available Scripts

| Script | Command | Description |
|---|---|---|
| `dev` | `yarn dev` | Start Vite development server with HMR |
| `build` | `yarn build` | Run `tsc -b` and build production assets to `dist/` |
| `lint` | `yarn lint` | Run ESLint across all project files |
| `preview` | `yarn preview` | Serve the production `dist/` build locally |
