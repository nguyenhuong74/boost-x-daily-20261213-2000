// Entry program for the make.fun boost-x-daily-20261213-2000 bounty.
// The real entry is the four quote posts on X named in POSTS.json; this
// program only validates that list and hands an identical copy to the
// grader's output directory. Node 22, standard library only, no network.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const sourcePath = join(botDir, 'POSTS.json');
const targetPath = join(outputDir, 'POSTS.json');

function fail(message: string): never {
  console.error(`POSTS.json is not usable: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`cannot read ${sourcePath} (${(err as Error).message})`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw!);
} catch (err) {
  fail(`not valid JSON (${(err as Error).message})`);
}

if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
  fail('top level must be an object like {"posts": [...]}');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array of post URLs');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const postUrl = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/[0-9]+$/;
const seen = new Set<string>();
// The bounty requires every quote post to come from one X account, so all
// post URLs must share the same handle (compared case-insensitively, as X
// handles are).
let accountHandle: string | null = null;
for (const post of posts) {
  const match = typeof post === 'string' ? postUrl.exec(post) : null;
  if (match === null) {
    fail(`not an X post URL: ${JSON.stringify(post)}`);
  }
  const handle = match[2].toLowerCase();
  if (accountHandle === null) {
    accountHandle = handle;
  } else if (handle !== accountHandle) {
    fail(
      `all posts must come from the same X account: ${post} is by @${match[2]}, expected @${accountHandle}`,
    );
  }
  if (seen.has(post)) {
    fail(`duplicate post URL: ${post}`);
  }
  seen.add(post);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(targetPath, raw!);

const copied = readFileSync(targetPath, 'utf8');
if (copied !== raw!) {
  fail('the copy in the output directory does not match the source');
}
