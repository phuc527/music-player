import assert from "node:assert/strict";
import test from "node:test";
import { looksLikeUrl, parseVideoId } from "./youtube.ts";

const ID = "0yrBnQjpEcc";

test("accepts every common YouTube link shape", () => {
  for (const link of [
    `https://www.youtube.com/watch?v=${ID}`,
    `  https://www.youtube.com/watch?list=RD1&v=${ID}&t=10s `,
    `https://youtu.be/${ID}?si=abc`,
    `https://music.youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/shorts/${ID}`,
    `youtube.com/watch?v=${ID}`,
  ])
    assert.equal(parseVideoId(link), ID, link);
});

test("rejects everything else", () => {
  for (const text of [
    "tìm em",
    ID,
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/@channel",
    `https://evil.com/watch?v=${ID}`,
    `https://evil.com/youtube.com/watch?v=${ID}`,
    `https://youtube.com.evil.com/watch?v=${ID}`,
    "https://youtu.be/../../secret",
  ])
    assert.equal(parseVideoId(text), null, text);
});

test("tells links from song names", () => {
  assert.equal(looksLikeUrl("https://example.com"), true);
  assert.equal(looksLikeUrl("youtube.com/@channel"), true);
  assert.equal(looksLikeUrl("tìm em"), false);
  assert.equal(looksLikeUrl("nhạc youtube 24/7"), false);
});
