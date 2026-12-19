import makeWASocket, {
  Browsers,
  DisconnectReason,
  useMultiFileAuthState,
  type WASocket,
  type WAMessage,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import path from "node:path";
import { randomInt } from "node:crypto";
import { MarkdownMemory } from "./memory.js";
import { GeminiService } from "./gemini.js";

export interface WhatsAppServiceOptions {
  authDir?: string;
  memory: MarkdownMemory;
  gemini: GeminiService;
}

const DEFAULT_AUTH_DIR = path.resolve(process.cwd(), "auth_info");
const RECONNECT_DELAY_MS = 3_000;

/** Owns the Baileys session and orchestrates WhatsApp messages with Gemini. */
export class WhatsAppService {
  private readonly authDir: string;
  private readonly memory: MarkdownMemory;
  private readonly gemini: GeminiService;
  private readonly pausedContacts = new Set<string>();
  private socket: WASocket | undefined;
  private stopped = false;

  constructor(options: WhatsAppServiceOptions) {
    this.authDir = options.authDir ?? DEFAULT_AUTH_DIR;
    this.memory = options.memory;
    this.gemini = options.gemini;
  }

  async start(): Promise<void> {
    this.stopped = false;
    await this.connect();
  }

  stop(): void {
    this.stopped = true;
    this.socket?.end(undefined);
    this.socket = undefined;
  }

  private async connect(): Promise<void> {
    const { state, saveCreds } = await useMultiFileAuthState(this.authDir);
    const socket = makeWASocket({
      auth: state,
      browser: Browsers.macOS("Chrome"),
      logger: pino({ level: "silent" }),
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });

    this.socket = socket;
    socket.ev.on("creds.update", saveCreds);
    socket.ev.on("connection.update", (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        console.log("Escanea este código QR desde WhatsApp > Dispositivos vinculados:");
        qrcode.generate(qr, { small: true });
      }

      if (connection === "open") {
        console.log("WhatsApp conectado.");
      }

      if (connection === "close") {
        const statusCode = getDisconnectStatus(lastDisconnect?.error);
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut
          && statusCode !== DisconnectReason.connectionReplaced;

        if (shouldReconnect && !this.stopped) {
          console.warn(`WhatsApp desconectado (${statusCode ?? "sin código"}). Reconectando...`);
          setTimeout(() => {
            void this.connect().catch((error: unknown) => {
              console.error("No se pudo reconectar WhatsApp:", error);
            });
          }, RECONNECT_DELAY_MS);
        } else {
          console.error("WhatsApp cerró la sesión. Requiere escanear un nuevo QR.");
        }
      }
    });
    socket.ev.on("messages.upsert", ({ messages }) => {
      void this.handleMessages(socket, messages).catch((error: unknown) => {
        console.error("Error procesando mensajes de WhatsApp:", error);
      });
    });
  }

  private async handleMessages(socket: WASocket, messages: WAMessage[]): Promise<void> {
    for (const message of messages) {
      await this.handleMessage(socket, message);
    }
  }

  private async handleMessage(socket: WASocket, message: WAMessage): Promise<void> {
    const remoteJid = message.key.remoteJid;
    const text = getMessageText(message);
    if (!remoteJid || !text || remoteJid === "status@broadcast" || remoteJid.endsWith("@g.us")) {
      return;
    }

    const command = text.trim().toLowerCase();
    const isControlCommand = command === "/pausa" || command === "/activo";
    if (message.key.fromMe && !isControlCommand) {
      return;
    }

    if (command === "/pausa") {
      this.pausedContacts.add(remoteJid);
      await this.sendReply(socket, remoteJid, "Pausado para este contacto. Envía /activo para reactivarme.");
      return;
    }

    if (command === "/activo") {
      this.pausedContacts.delete(remoteJid);
      await this.sendReply(socket, remoteJid, "Bot activo nuevamente para este contacto.");
      return;
    }

    if (this.pausedContacts.has(remoteJid)) {
      return;
    }

    await this.memory.appendMessage(remoteJid, { role: "user", content: text });
    const reply = await this.gemini.generateReply({
      remoteJid,
      incomingMessage: text,
    });
    if (!reply) {
      return;
    }

    await this.sendReply(socket, remoteJid, reply);
    await this.memory.appendMessage(remoteJid, { role: "assistant", content: reply });
  }

  private async sendReply(socket: WASocket, remoteJid: string, text: string): Promise<void> {
    await socket.sendPresenceUpdate("composing", remoteJid);
    await wait(randomInt(3_000, 7_001));
    await socket.sendMessage(remoteJid, { text });
    await socket.sendPresenceUpdate("paused", remoteJid);
  }
}

function getMessageText(message: WAMessage): string | undefined {
  const text = message.message?.conversation
    ?? message.message?.extendedTextMessage?.text
    ?? message.message?.imageMessage?.caption
    ?? message.message?.videoMessage?.caption;
  return text ?? undefined;
}

function getDisconnectStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null || !("output" in error)) {
    return undefined;
  }

  const output = error.output;
  if (typeof output === "object" && output !== null && "statusCode" in output) {
    return typeof output.statusCode === "number" ? output.statusCode : undefined;
  }
  return undefined;
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
