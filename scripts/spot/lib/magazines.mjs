// The magazines and blocks, read from the very file the site uses, so there is one list only.
import fs from "node:fs";
const code = fs.readFileSync(new URL("../../../mokesh-vercel/spot/blocks.js", import.meta.url), "utf8");
export const { MAGAZINES, BLOCKS } = new Function(code + "; return { MAGAZINES, BLOCKS };")();

// Topics that can also belong to a magazine beyond their usual one.
const ALSO = { trends: ["look", "glam"], life: ["look", "deal"], entertainment: ["echo", "glam"], money: ["deal"], tech: ["deal"], travel: ["bite"], food: ["go"] };
export const magazineOf = (topic) => Object.keys(MAGAZINES).find((m) => MAGAZINES[m].topics.includes(topic)) || "buzz";
export const magazinesFor = (topic) => [...new Set([magazineOf(topic), ...(ALSO[topic] || [])])];

/** What the writer is told about the magazines a source may feed. */
export function guideFor(topic) {
  return magazinesFor(topic).map((m) => `${m} (נושאים למעקב: ${MAGAZINES[m].subs.join(", ")})\n` +
    BLOCKS.filter((b) => b.mag === m && !b.need && !b.mine).map((b) => `  ${b.id} = ${b.name} (${b.about})`).join("\n")).join("\n");
}
