# Plan de Tareas (`TASKS.md`)

- [x] **Fase 1: Inicialización y Git**
  - [x] Inicializar repositorio git local y configurar remote `origin` en `https://github.com/CodeMasterDavidRosero/hidefriends.git`.
  - [x] Crear `.gitignore` (excluyendo `node_modules/`, `dist/`, `.env`, `auth_info/`, `context/chats/`, `logs/`).
  - [x] Inicializar proyecto Node.js + TypeScript (`package.json`, `tsconfig.json`).
  - [x] Crear `.env.example` con `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `MAX_HISTORY_MESSAGES=20`, `BOT_ENABLED=true`.
  - [x] Hacer commit inicial y push a `main`.

- [x] **Fase 2: Estructura de Contexto Local (Markdown)**
  - [x] Crear carpeta `context/` con `context/README.md` (plantilla de reglas, tono y contexto del negocio/persona para el *System Instruction*).
  - [x] Crear carpeta `context/chats/` con `.gitkeep`.
  - [x] Crear módulo `src/services/memory.ts` que lea `context/README.md` y haga `append` / lectura con ventana deslizante (últimos $N$ mensajes) sobre `context/chats/<remoteJid>.md`.
  - [x] Commit: `feat: add local markdown memory service`.

- [x] **Fase 3: Integración con Gemini API**
  - [x] Instalar `@google/genai` y `dotenv`.
  - [x] Crear módulo `src/services/gemini.ts` que combine `context/README.md` (system instruction) + historial de `chat.md` + mensaje entrante para generar la respuesta.
  - [x] Manejar errores y timeouts de la API sin tumbar el proceso principal.
  - [x] Commit: `feat: integrate Gemini API service`.

- [x] **Fase 4: Conector WhatsApp Web (Baileys)**
  - [x] Instalar `@whiskeysockets/baileys`, `qrcode-terminal` y `pino`.
  - [x] Crear módulo `src/services/whatsapp.ts` con sesión persistente en `auth_info/`, impresión de QR en terminal y reconexión automática ante desconexiones no fatales.
  - [x] Ignorar mensajes de grupos, estados y mensajes propios (`fromMe`), excepto comandos de control (`/pausa`, `/activo`).
  - [x] Implementar retraso aleatorio + presencia `composing` antes de responder.
  - [x] Conectar el flujo completo en `src/index.ts`.
  - [x] Commit: `feat: connect Baileys WhatsApp Web client with orchestrator`.

- [x] **Fase 5: Persistencia y Operación Continua**
  - [x] Agregar scripts de build y start en `package.json` (`build`, `start`, `dev`).
  - [x] Crear `ecosystem.config.cjs` para **PM2** con `autorestart: true`, `max_restarts`, logs rotativos y `watch: false`.
  - [x] Crear `Dockerfile` y `docker-compose.yml` con `restart: unless-stopped` y volúmenes persistentes para `auth_info/` y `context/`.
  - [x] Actualizar `README.md` raíz con pasos claros de instalación, configuración de `.env`, escaneo de QR y despliegue con PM2 / Docker.
  - [x] Verificar compilación limpia (`npm run build`).
  - [x] Commit final y `git push origin main`.

## Criterio de Finalización

Al terminar, mostrar:

1. Resumen de la estructura de archivos creada.
2. Estado de `TASKS.md` con las casillas completadas.
3. Comandos exactos para colocar la `GEMINI_API_KEY`, levantar el servicio con PM2 (`pm2 start ecosystem.config.cjs && pm2 save`) y escanear el código QR.

## Fase 6: Calidad y endurecimiento

- [x] Añadir pruebas automatizadas para memoria y comportamiento seguro de Gemini.
- [x] Añadir comandos `test` y `check` al proyecto.
- [x] Implementar apagado limpio ante `SIGINT` y `SIGTERM`.
- [x] Verificar build y pruebas automatizadas.
- [x] Crear commit y subir los cambios a `main`.
