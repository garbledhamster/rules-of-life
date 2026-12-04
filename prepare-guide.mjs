import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const source = process.argv[2];
if (!source) {
  throw new Error("Pass the path to Little Helpers' ai-helpers-presentation.js.");
}

const presentation = await readFile(source, "utf8");
const checksum = createHash("sha256").update(presentation).digest("hex");
if (checksum !== "6d34d95e0a950b08a4a04b7aaae00344dffbfba0c619b37c1c1c80e5575d3288") {
  throw new Error("The upstream bundle changed. Check the dock hook against the installed rig.");
}

// The shared rig owns travel, joint transforms, aiming, and the attached bubble.
// Let this host supply a dock for an active target. An explicit drag wins.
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
const openingMessage = `isGuide ? "What would you like to do?" : "I’m " + m + ". Where should we start?"`;
const edits = [
  [dockArgument, hostDockArgument],
  [bubbleCandidates, groupBubbleCandidates],
  [openingMessage, `o.menuIntro ?? (${openingMessage})`],
  ["isGuide && j ? [] : o.journeys", "(isGuide || o.actions) && j ? [] : o.journeys"],
  ["if (!isGuide) {\n    choices.append(transcript);", "if (!isGuide && !(j && o.actions)) {\n    choices.append(transcript);"],
  ["const changeControls = !isGuide || ft.dataset.guideStop !== stop;",
    "const changeControls = (!isGuide && !o.actions) || ft.dataset.guideStop !== stop;"],
  ['addTourControl(it(hasNext ? "Next" : nextGuide ? "Next guide" : "Done", nextAction, "kal-primary"), "next");',
    'addTourControl(it(hasNext ? "Next" : nextGuide ? "Next guide" : "Done", nextAction, "kal-primary"), "next");\n      o.actions?.(ft, dn, transcript);'],
  ["L.append(i),$()){c.textContent=e,h.textContent=e;return}", "L.append(i),($()||o?.instantCopy)){c.textContent=e,h.textContent=e;return}"],
  ['h&&(c||o.menu==="guides")&&!S.hidden&&Rn("next")',
    'h&&(c||o.actions||o.menu==="guides")&&!S.hidden&&Rn("next")'],
];

let themedPresentation = presentation;
for (const [before, after] of edits) {
  if (themedPresentation.split(before).length !== 2) {
    throw new Error("A Rules integration hook no longer matches the shared bundle.");
  }
  themedPresentation = themedPresentation.replace(before, after);
}

await writeFile(new URL("./guide/kal-presentation.js", import.meta.url), themedPresentation);
