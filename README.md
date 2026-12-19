# hidefriends

Bot headless de WhatsApp Web conectado con Gemini, con memoria local en archivos Markdown.

## Requisitos

- Node.js 20 o superior.
- Una cuenta de WhatsApp para vincular como dispositivo.
- Una clave de Gemini.
- PM2 para operación continua (opcional si se usa Docker).

## Instalación y configuración

```powershell
npm install
Copy-Item .env.example .env
notepad .env
npm run build
```

La única credencial obligatoria es `GEMINI_API_KEY`, que se obtiene desde Google AI Studio. Sin ella, el proceso puede conectarse a WhatsApp, pero no generará respuestas. No compartas la clave en el chat ni la cometas en Git; el archivo `.env` está ignorado.

En `.env`, configura al menos:

```dotenv
GEMINI_API_KEY=tu_clave_de_gemini
GEMINI_MODEL=gemini-2.5-flash
MAX_HISTORY_MESSAGES=20
BOT_ENABLED=true
```

No subas `.env`, `auth_info/` ni las conversaciones de `context/chats/` al repositorio.

## ¿Qué WhatsApp usará el bot?

No es necesario indicar el número por adelantado. El bot responderá desde la cuenta de WhatsApp cuyo teléfono escanee el QR durante el primer arranque. En ese teléfono abre **Configuración > Dispositivos vinculados > Vincular un dispositivo** y escanea el código mostrado en la terminal. La sesión queda guardada en `auth_info/`; los siguientes arranques reutilizan esa cuenta.

Para una prueba local segura:

1. Completa `GEMINI_API_KEY` en `.env`.
2. Ejecuta `npm run build`.
3. Ejecuta `npm start` y escanea el QR.
4. Envía un mensaje desde otro contacto a la cuenta vinculada.
5. Para detenerlo, usa `Ctrl+C`; la sesión queda guardada.

Si todavía no tienes la clave de Gemini, puedes comprobar el arranque sin responder mensajes con:

```powershell
$env:BOT_ENABLED="false"
npm start
Remove-Item Env:BOT_ENABLED
```

## Primer arranque y QR

Ejecuta el proceso en primer plano para que el QR aparezca en la terminal:

```powershell
npm run build
npm start
```

En WhatsApp del teléfono: **Configuración > Dispositivos vinculados > Vincular un dispositivo** y escanea el QR. La sesión queda guardada en `auth_info/` para los siguientes arranques.

## Operación con PM2

Instala PM2 y su rotador de logs una sola vez:

```powershell
npm install -g pm2
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

Después de compilar, levanta y guarda el servicio:

```powershell
npm run build
pm2 start ecosystem.config.cjs && pm2 save
pm2 logs hidefriends
```

Comandos útiles:

```powershell
pm2 status
pm2 restart hidefriends
pm2 stop hidefriends
```

## Operación con Docker

Configura `.env` y levanta el contenedor:

```powershell
Copy-Item .env.example .env
notepad .env
docker compose up -d --build
docker compose logs -f hidefriends
```

`auth_info/`, `context/` y `logs/` se mantienen mediante volúmenes locales.

## Control por contacto

- `/pausa`: deja de responder a ese contacto.
- `/activo`: reactiva las respuestas para ese contacto.

Las respuestas normales esperan entre 3 y 7 segundos y muestran presencia de escritura antes de enviarse.

## Verificación local

```powershell
npm run check
```

Este comando compila TypeScript y ejecuta las pruebas automatizadas sin conectarse a WhatsApp ni consumir la API de Gemini.

Si una prueba real devuelve `HTTP 402` indicando que los créditos están agotados, abre [Google AI Studio > Projects](https://aistudio.google.com/projects), revisa la facturación del proyecto asociado a la clave y agrega saldo o configura un proyecto con crédito disponible. El código `402` no se soluciona cambiando el modelo ni el QR de WhatsApp.
