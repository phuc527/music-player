import { execFile } from "node:child_process";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import type { Track } from "./youtube";

const run = promisify(execFile);
const DATA_DIR = path.join(process.cwd(), "data");
const YT_DLP = path.join(
  process.cwd(),
  "node_modules/youtube-dl-exec/bin",
  process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp",
);
const BASE_ARGS = ["--ignore-config", "--encoding", "utf-8", "--js-runtimes", "node"];
const MAX_SECONDS = 2 * 60 * 60;

/** An error whose message is safe to show to the user. */
export class UserError extends Error {}

type Info = {
  id: string;
  title?: string;
  artist?: string;
  channel?: string;
  uploader?: string;
  duration?: number;
};

const toTrack = (info: Info): Track => ({
  id: info.id,
  title: info.title || info.id,
  artist: info.artist || info.channel || info.uploader || "YouTube",
  duration: Math.round(info.duration || 0),
});

const parseLines = (stdout: string): Info[] =>
  stdout
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map((line) => JSON.parse(line));

export const audioPath = (id: string) => path.join(DATA_DIR, `${id}.m4a`);
const metaPath = (id: string) => path.join(DATA_DIR, `${id}.json`);

export async function searchTracks(query: string): Promise<Track[]> {
  const { stdout } = await run(
    YT_DLP,
    [
      ...BASE_ARGS,
      "--flat-playlist",
      "--print",
      "%(.{id,title,channel,uploader,duration})j",
      "--",
      `ytsearch12:${query}`,
    ],
    { timeout: 30_000, windowsHide: true },
  );
  // Livestreams and channels have no duration.
  return parseLines(stdout)
    .filter((info) => info.duration && info.duration <= MAX_SECONDS)
    .map(toTrack);
}

async function readTrack(id: string): Promise<Track | null> {
  try {
    const [meta] = await Promise.all([readFile(metaPath(id), "utf8"), stat(audioPath(id))]);
    return JSON.parse(meta);
  } catch {
    return null;
  }
}

async function fetchTrack(id: string): Promise<Track> {
  await mkdir(DATA_DIR, { recursive: true });
  const { stdout } = await run(
    YT_DLP,
    [
      ...BASE_ARGS,
      "--no-playlist",
      "--no-simulate",
      "--match-filters",
      `!is_live & duration<=${MAX_SECONDS}`,
      "-f",
      "bestaudio[ext=m4a]",
      "--print",
      "%(.{id,title,artist,channel,uploader,duration})j",
      "-o",
      path.join(DATA_DIR, "%(id)s.%(ext)s"),
      "--",
      `https://www.youtube.com/watch?v=${id}`,
    ],
    { timeout: 5 * 60_000, windowsHide: true },
  );
  const [info] = parseLines(stdout);
  if (!info) throw new UserError("Không hỗ trợ livestream hoặc video dài hơn 2 giờ.");
  const track = toTrack(info);
  // Metadata is written last, so a half-finished download never shows in the library.
  await writeFile(metaPath(id), JSON.stringify(track));
  return track;
}

const inFlight = new Map<string, Promise<Track>>();

/** Returns the saved track, downloading it first when needed. */
export async function ensureTrack(id: string): Promise<Track> {
  const saved = await readTrack(id);
  if (saved) return saved;
  let job = inFlight.get(id);
  if (!job) {
    job = fetchTrack(id).finally(() => inFlight.delete(id));
    inFlight.set(id, job);
  }
  return job;
}

/** Saved tracks, newest first. */
export async function listTracks(): Promise<Track[]> {
  const files = await readdir(DATA_DIR).catch((error) => {
    if (error.code === "ENOENT") return [] as string[]; // Nothing saved yet.
    throw error;
  });
  const ids = files.filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5));
  const entries = await Promise.all(
    ids.map(async (id) => {
      const track = await readTrack(id);
      return track && { track, savedAt: (await stat(metaPath(id))).mtimeMs };
    }),
  );
  return entries
    .filter((entry) => entry !== null)
    .sort((a, b) => b.savedAt - a.savedAt)
    .map((entry) => entry.track);
}

export async function removeTrack(id: string) {
  await Promise.all([rm(metaPath(id), { force: true }), rm(audioPath(id), { force: true })]);
}
