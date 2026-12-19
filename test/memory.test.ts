import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { MarkdownMemory } from "../src/services/memory.js";

test("MarkdownMemory reads context and applies a sliding history window", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "hidefriends-test-"));
  const contextPath = path.join(root, "README.md");
  const chatsPath = path.join(root, "chats");
  const remoteJid = "573001234567@s.whatsapp.net";

  try {
    await writeFile(contextPath, "Reglas de prueba", "utf8");
    const memory = new MarkdownMemory({ contextPath, chatsPath, maxHistoryMessages: 2 });

    await memory.appendMessage(remoteJid, {
      role: "user",
      content: "primero\ncon salto",
      timestamp: "2026-01-01T00:00:00.000Z",
    });
    await memory.appendMessage(remoteJid, {
      role: "assistant",
      content: "segundo",
      timestamp: "2026-01-01T00:00:01.000Z",
    });
    await memory.appendMessage(remoteJid, {
      role: "user",
      content: "tercero",
      timestamp: "2026-01-01T00:00:02.000Z",
    });

    assert.equal(await memory.getSystemInstruction(), "Reglas de prueba");
    assert.deepEqual(await memory.getHistory(remoteJid), [
      { role: "assistant", content: "segundo", timestamp: "2026-01-01T00:00:01.000Z" },
      { role: "user", content: "tercero", timestamp: "2026-01-01T00:00:02.000Z" },
    ]);

    const files = await readdir(chatsPath);
    assert.deepEqual(files, [`${encodeURIComponent(remoteJid)}.md`]);
    const markdown = await readFile(path.join(chatsPath, files[0]), "utf8");
    assert.match(markdown, /primero↵con salto/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("MarkdownMemory handles an unknown chat without creating files", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "hidefriends-test-"));
  try {
    const memory = new MarkdownMemory({
      contextPath: path.join(root, "README.md"),
      chatsPath: path.join(root, "chats"),
    });
    assert.deepEqual(await memory.getHistory("unknown@s.whatsapp.net"), []);
    await assert.rejects(() => memory.appendMessage("", { role: "user", content: "x" }), /no puede estar vacío/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
