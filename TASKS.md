# Plan de Tareas (`TASKS.md`)

- [ ] **Fase 1: Inicialización y Git**
  - [ ] Inicializar repositorio git local y configurar remote `origin` en `https://github.com/CodeMasterDavidRosero/hidefriends.git`.
  - [ ] Crear `.gitignore` (excluyendo `node_modules/`, `dist/`, `.env`, `auth_info/`, `context/chats/`, `logs/`).
  - [ ] Inicializar proyecto Node.js + TypeScript (`package.json`, `tsconfig.json`).
  - [ ] Crear `.env.example` con `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `MAX_HISTORY_MESSAGES=20`, `BOT_ENABLED=true`.
  - [ ] Hacer commit inicial y push a `main`.

- [ ] **Fase 2: Estructura de Contexto Local (Markdown)**
  - [ ] Crear carpeta `context/` con `context/README.md` (plantilla de reglas, tono y contexto del negocio/persona para el *System Instruction*).
  - [ ] Crear carpeta `context/chats/` con `.gitkeep`.
  - [ ] Crear módulo `src/services/memory.ts` que lea `context/README.md` y haga `append` / lectura con ventana deslizante (últimos $N$ mensajes) sobre `context/chats/<remoteJid>.md`.
  - [ ] Commit: `feat: add local markdown memory service`.

- [ ] **Fase 3: Integración con Gemini API**
  - [ ] Instalar `@google/genai` y `dotenv`.
  - [ ] Crear módulo `src/services/gemini.ts` que combine `context/README.md` (system instruction) + historial de `chat.md` + mensaje entrante para generar la respuesta.
  - [ ] Manejar errores y timeouts de la API sin tumbar el proceso principal.
  - [ ] Commit: `feat: integrate Gemini API service`.

- [ ] **Fase 4: Conector WhatsApp Web (Baileys)**
  - [ ] Instalar `@whiskeysockets/baileys`, `qrcode-terminal` y `pino`.
  - [ ] Crear módulo `src/services/whatsapp.ts` con sesión persistente en `auth_info/`, impresión de QR en terminal y reconexión automática ante desconexiones no fatales.
  - [ ] Ignorar mensajes de grupos, estados y mensajes propios (`fromMe`), excepto comandos de control (`/pausa`, `/activo`).
  - [ ] Implementar retraso aleatorio + presencia `composing` antes de responder.
  - [ ] Conectar el flujo completo en `src/index.ts`.
  - [ ] Commit: `feat: connect Baileys WhatsApp Web client with orchestrator`.

- [ ] **Fase 5: Persistencia y Operación Continua**
  - [ ] Agregar scripts de build y start en `package.json` (`build`, `start`, `dev`).
  - [ ] Crear `ecosystem.config.cjs` para **PM2** con `autorestart: true`, `max_restarts`, logs rotativos y `watch: false`.
  - [ ] Crear `Dockerfile` y `docker-compose.yml` con `restart: unless-stopped` y volúmenes persistentes para `auth_info/` y `context/`.
  - [ ] Actualizar `README.md` raíz con pasos claros de instalación, configuración de `.env`, escaneo de QR y despliegue con PM2 / Docker.
  - [ ] Verificar compilación limpia (`npm run build`).
  - [ ] Commit final y `git push origin main`.

## Criterio de Finalización

Al terminar, mostrar:

1. Resumen de la estructura de archivos creada.
2. Estado de `TASKS.md` con las casillas completadas.
3. Comandos exactos para colocar la `GEMINI_API_KEY`, levantar el servicio con PM2 (`pm2 start ecosystem.config.cjs && pm2 save`) y escanear el código QR.
