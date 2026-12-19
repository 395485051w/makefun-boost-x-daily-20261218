// Boost X entry checker for the 2026-12-18 make.fun round.
//
// The real entry is the four quote posts listed in POSTS.json. This
// program only guards that list: it reads the file, makes sure every
// address points at an X status, that no status repeats, and that a
// single handle owns the whole set. A clean list is copied byte for
// byte into the output folder; anything else stops the run.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const listPath = join(botDir, "POSTS.json");

function fail(message: string): never {
  console.error(`POSTS.json problem: ${message}`);
  process.exit(1);
}

let document_: { posts?: unknown };
try {
  document_ = JSON.parse(readFileSync(listPath, "utf8"));
} catch (err) {
  fail(`cannot parse the list (${(err as Error).message})`);
}

if (document_ === null || typeof document_ !== "object") {
  fail("the file should hold an object with a posts list");
}

const entries = document_.posts;
if (!Array.isArray(entries) || entries.length === 0 || entries.length > 4) {
  fail("the list must name between one and four posts");
}

const addressShape = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;
const handles = new Set<string>();
const statusIds = new Set<string>();

for (const entry of entries) {
  if (typeof entry !== "string") {
    fail("every entry has to be an address written as text");
  }
  const parts = addressShape.exec(entry);
  if (parts === null) {
    fail(`unrecognised post address: ${entry}`);
  }
  handles.add(parts[1].toLowerCase());
  if (statusIds.has(parts[2])) {
    fail(`status ${parts[2]} is listed more than once`);
  }
  statusIds.add(parts[2]);
}

if (handles.size !== 1) {
  fail("posts from more than one account are mixed together");
}

mkdirSync(outDir, { recursive: true });
copyFileSync(listPath, join(outDir, "POSTS.json"));
console.log(`checked ${entries.length} posts, all from @${[...handles][0]}`);
