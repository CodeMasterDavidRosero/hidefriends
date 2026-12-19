import { GoogleGenAI, type Content } from "@google/genai";
import { MarkdownMemory, type MemoryMessage } from "./memory.js";

export interface GeminiServiceOptions {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  memory?: MarkdownMemory;
}

export interface GenerateReplyOptions {
  remoteJid: string;
  incomingMessage: string;
}

/** Generates replies using the local Markdown context and conversation history. */
export class GeminiService {
  private readonly client: GoogleGenAI | undefined;
  private readonly memory: MarkdownMemory;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(options: GeminiServiceOptions = {}) {
    const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY;
    this.client = apiKey ? new GoogleGenAI({ apiKey }) : undefined;
    this.memory = options.memory ?? new MarkdownMemory();
    this.model = options.model ?? process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
    this.timeoutMs = Math.max(1_000, options.timeoutMs ?? 30_000);
  }

  async generateReply({ remoteJid, incomingMessage }: GenerateReplyOptions): Promise<string | null> {
    if (!this.client) {
      console.error("Gemini no está disponible: falta GEMINI_API_KEY.");
      return null;
    }

    try {
      const [systemInstruction, history] = await Promise.all([
        this.memory.getSystemInstruction(),
        this.memory.getHistory(remoteJid),
      ]);
      const contents = this.toGeminiContents(history, incomingMessage);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const response = await this.client.models.generateContent({
          model: this.model,
          contents,
          config: {
            systemInstruction,
            abortSignal: controller.signal,
          },
        });

        const text = response.text?.trim();
        return text || null;
      } finally {
        clearTimeout(timeout);
      }
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`Error al generar respuesta con Gemini: ${reason}`);
      return null;
    }
  }

  private toGeminiContents(history: MemoryMessage[], incomingMessage: string): Content[] {
    const previousMessages = history
      .filter((message) => message.role === "user" || message.role === "assistant")
      .map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      }));

    return [
      ...previousMessages,
      { role: "user", parts: [{ text: incomingMessage }] },
    ];
  }
}
