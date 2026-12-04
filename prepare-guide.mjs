import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const source = process.argv[2];
if (!source) {
  throw new Error("Pass the path to the joerice.me Kal presentation bundle.");
}

const presentation = await readFile(source, "utf8");
const checksum = createHash("sha256").update(presentation).digest("hex");
if (checksum !== "2929913d729435f2acb10ddcb56d6ec76c915d543aba1733bebf52845becef69") {
  throw new Error("The joerice.me bundle changed. Recheck the Rules integration hooks.");
}

// Use the same menu and controls as joerice.me. The host supplies Rules targets,
// where the rig docks for each group, and an optional read-only transcript.
const dockArgument = "pinned:Se,preferredDock:Zt";
const hostDockArgument = "pinned:Se??(Vt&&x?o?.dock?.({target:Jt(),viewport:h,dock:pt}):null),preferredDock:Zt";
const bubbleCandidates = "let b=o&&Xn(o,Bn(8)),m=y.map";
const groupBubbleCandidates = `
  if (o && s.length) {
    const topOfRules = Math.min(...s.map(rect => rect.top));
    const bottomOfRules = Math.max(...s.map(rect => rect.bottom));
    const nearAvatar = (n.left + n.right - t.width) / 2;
    y.push({ x: nearAvatar, y: topOfRules - t.height - zt });
    y.push({ x: nearAvatar, y: bottomOfRules + zt });
  }
  ${bubbleCandidates}`;
const guideChoices = '    if (isGuide) {\n      Gt(choices, {role:"group", "aria-label":"Guides in workflow order"});';
const choicesWithTranscript = `    if (isGuide) {
      if (o.transcript) {
        const transcript = it("Read transcript", event => {
          o.onTranscript?.();
          $r(event);
        });
        transcript.setAttribute("aria-haspopup", "dialog");
        choices.append(transcript);
      }
      Gt(choices, {role:"group", "aria-label":"Guides in workflow order"});`;
const edits = [
  [dockArgument, hostDockArgument],
  [bubbleCandidates, groupBubbleCandidates],
  [guideChoices, choicesWithTranscript],
  ['o?.menu==="guides"&&!e.composedPath().includes(W)',
    'o?.menu==="guides"&&!o.globalEscape&&!e.composedPath().includes(W)'],
  ["if ($() || !copy) {", "if ($() || o?.instantCopy || !copy) {"],
  ['"Kal motion"', 'm + " motion"'],
  ['"Keep panel with Kal"', '"Keep panel with " + m'],
  ['"Lock panel to Kal"', '"Lock panel to " + m'],
  ['"The panel follows Kal."', '"The panel follows " + m + "."'],
];

let themedPresentation = presentation;
for (const [before, after] of edits) {
  if (themedPresentation.split(before).length !== 2) {
    throw new Error("A Rules integration hook no longer matches the shared bundle.");
  }
  themedPresentation = themedPresentation.replace(before, after);
}

await writeFile(new URL("./guide/kal-presentation.js", import.meta.url), themedPresentation);
