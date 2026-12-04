import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import "./guide/rules-content.js";

const dependencyRoot = process.argv[2];
if (!dependencyRoot) {
  throw new Error("Pass the absolute path to a directory with kokoro-js@1.2.1 installed.");
}

const requireKokoro = createRequire(join(dependencyRoot, "package.json"));
const { KokoroTTS } = await import(requireKokoro.resolve("kokoro-js"));
const speaker = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
  dtype: "q8",
  device: "cpu",
});
const { welcome, overview, rules } = globalThis.RulesGuideContent;
const temporary = await mkdtemp(join(tmpdir(), "rules-voice-"));
const output = fileURLToPath(new URL("./guide/voice/", import.meta.url));

try {
  await mkdir(output, { recursive: true });
  const clips = [welcome, overview, ...rules];
  const requested = process.argv.slice(3);
  for (const id of requested) {
    if (!clips.some(clip => clip.id === id)) throw new Error("Unknown narration ID " + id);
  }
  for (const { id, text } of clips.filter(clip => !requested.length || requested.includes(clip.id))) {
    const wave = join(temporary, id + ".wav");
    const speech = await speaker.generate(text, { voice: "af_heart", speed: 0.93 });
    await speech.save(wave);
    execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "48000", wave, join(output, id + ".m4a")]);
    console.log(id);
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}
