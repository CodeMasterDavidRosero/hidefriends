import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";

export type MessageRole = "user" | "assistant" | "system";

export interface MemoryMessage {
  role: MessageRole;
  content: string;
  timestamp?: string;
}

export interface MarkdownMemoryOptions {
  contextPath?: string;
  chatsPath?: string;
  maxHistoryMessages?: number;
}

const DEFAULT_CONTEXT_PATH = path.resolve(process.cwd(), "context", "README.md");
const DEFAULT_CHATS_PATH = path.resolve(process.cwd(), "context", "chats");
const MESSAGE_PATTERN = /^- \*\*\[(.+?)\] (user|assistant|system):\*\* (.*)$/;

/** Persists conversation context as readable Markdown files. */
export class MarkdownMemory {
  private readonly contextPath: string;
  private readonly chatsPath: string;
  private readonly maxHistoryMessages: number;

  constructor(options: MarkdownMemoryOptions = {}) {
    this.contextPath = options.contextPath ?? DEFAULT_CONTEXT_PATH;
    this.chatsPath = options.chatsPath ?? DEFAULT_CHATS_PATH;
    this.maxHistoryMessages = Math.max(1, options.maxHistoryMessages ?? 20);
  }

  async getSystemInstruction(): Promise<string> {
    return readFile(this.contextPath, "utf8");
  }

  async appendMessage(remoteJid: string, message: MemoryMessage): Promise<void> {
    const filePath = this.chatPath(remoteJid);
    await mkdir(this.chatsPath, { recursive: true });

    const timestamp = message.timestamp ?? new Date().toISOString();
    const content = this.normalizeContent(message.content);
    await appendFile(
      filePath,
      `- **[${timestamp}] ${message.role}:** ${content}\n`,
      "utf8",
    );
  }

  async getHistory(remoteJid: string, limit = this.maxHistoryMessages): Promise<MemoryMessage[]> {
    const filePath = this.chatPath(remoteJid);
    let markdown: string;

    try {
      markdown = await readFile(filePath, "utf8");
    } catch (error: unknown) {
      if (this.isMissingFile(error)) {
        return [];
      }
      throw error;
    }

    const messages = markdown
      .split(/\r?\n/)
      .map((line) => line.match(MESSAGE_PATTERN))
      .filter((match): match is RegExpMatchArray => match !== null)
      .map((match) => ({
        timestamp: match[1],
        role: match[2] as MessageRole,
        content: match[3].replaceAll("↵", "\n"),
      }));

    return messages.slice(-Math.max(1, limit));
  }

  private chatPath(remoteJid: string): string {
    const normalizedJid = remoteJid.trim();
    if (!normalizedJid) {
      throw new Error("remoteJid no puede estar vacío");
    }

    // encodeURIComponent evita separadores de ruta y caracteres inválidos en Windows.
    return path.join(this.chatsPath, `${encodeURIComponent(normalizedJid)}.md`);
  }

  private normalizeContent(content: string): string {
    return content.replaceAll("\r\n", "\n").replaceAll("\r", "\n").replaceAll("\n", "↵");
  }

  private isMissingFile(error: unknown): boolean {
    return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
  }
}
