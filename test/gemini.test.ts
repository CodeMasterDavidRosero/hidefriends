import assert from "node:assert/strict";
import test from "node:test";
import { GeminiService } from "../src/services/gemini.js";

test("GeminiService fails closed when the API key is missing", async () => {
  const service = new GeminiService({ apiKey: "" });
  const reply = await service.generateReply({
    remoteJid: "unknown@s.whatsapp.net",
    incomingMessage: "hola",
  });

  assert.equal(reply, null);
});
