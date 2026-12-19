import "dotenv/config";
import { GeminiService } from "./services/gemini.js";
import { MarkdownMemory } from "./services/memory.js";
import { WhatsAppService } from "./services/whatsapp.js";

const botEnabled = process.env.BOT_ENABLED !== "false";
if (!botEnabled) {
  console.log("hidefriends está pausado globalmente (BOT_ENABLED=false).");
} else {
  const memory = new MarkdownMemory({
    maxHistoryMessages: readPositiveInt(process.env.MAX_HISTORY_MESSAGES, 20),
  });
  const gemini = new GeminiService({ memory });
  const whatsapp = new WhatsAppService({ memory, gemini });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} recibido. Cerrando hidefriends...`);
    whatsapp.stop();
  };
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));

  void whatsapp.start().catch((error: unknown) => {
    console.error("No se pudo iniciar hidefriends:", error);
    process.exitCode = 1;
  });
}

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
