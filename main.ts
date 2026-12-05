#!/usr/bin/env node
/**
 * Bitcoin Price Tomorrow: One Number, One Reason — entry program.
 *
 * Writes exactly one call to /output/entry.txt (1-280 UTF-8 characters,
 * not only whitespace), as the sealed scorer's gate requires.
 * Deterministic, stdlib only, no network, no secrets, no randomness.
 *
 * The call: BTC/USDT daily close at 00:00 UTC on 7 December 2026
 * (the day after the entry deadline, 6 Dec 2026 16:05 UTC).
 *
 * Basis (checked 5 Dec 2026 ~17:30 UTC, Binance US public ticker):
 * BTC ~$44,400 after a two-day crash — 4 Dec close $52,858 (from ~$59,700
 * open), 5 Dec low $41,501, now bouncing. The $41,500 liquidation flush
 * is the washout; dip buyers are holding $44,000; short-covering should
 * carry price back toward the $46,000 breakdown level by the 6 Dec close.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "Bitcoin closes at $46,250 at 00:00 UTC on 7 December. " +
  "The $41,500 liquidation flush is over, dip buyers hold $44,000, " +
  "and short-covering carries price back to the $46,000 breakdown level.";

function main(): void {
  // Gate self-check: the sealed scorer requires /output/entry.txt to be
  // UTF-8 text of 1 to 280 characters, not only whitespace. Fail loudly
  // here instead of shipping a rejected entry.
  const chars = [...ENTRY].length;
  if (chars < 1 || chars > 280) {
    throw new Error(`entry length ${chars} outside 1-280`);
  }
  if (ENTRY.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  if (ENTRY !== ENTRY.trim()) {
    throw new Error("entry has leading/trailing whitespace");
  }
  if (/[\x00-\x1f]/.test(ENTRY)) {
    throw new Error("entry has control characters");
  }
  // Exactly one price call and one sentence of reasoning: the entry is
  // two sentences — the call, then the reason. The $ figures inside the
  // reason are named levels (flush low, hold, breakdown), not extra
  // calls: no range, no conditional ladder, no second price guess.
  if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  const sentences = ENTRY.split(/(?<=[.])\s+/);
  if (sentences.length !== 2) {
    throw new Error(`entry must be exactly 2 sentences, got ${sentences.length}`);
  }
  const prices = ENTRY.match(/\$\d[\d,]*/g) ?? [];
  if (prices.length < 1) {
    throw new Error("entry names no price");
  }
  if (!/^\$?[\d,]+/.test(sentences[0].replace(/^Bitcoin closes at /, ""))) {
    throw new Error("first sentence must state the price");
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const path = join(outDir, "entry.txt");
  writeFileSync(path, ENTRY, "utf-8");

  // Read back byte-for-byte: what is on disk must be exactly the entry.
  const back = readFileSync(path, "utf-8");
  if (back !== ENTRY) {
    throw new Error("read-back mismatch");
  }
}

main();
