export type Track = { id: string; title: string; artist: string; duration: number };

export const isVideoId = (id: unknown): id is string =>
  typeof id === "string" && /^[\w-]{11}$/.test(id);

const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"]);

/** Returns the video id of a YouTube link, or null when the input is not one. */
export function parseVideoId(input: string): string | null {
  const text = input.trim();
  if (!/^(https?:\/\/)?([\w-]+\.)*(youtube\.com|youtu\.be)\//i.test(text)) return null;
  let url: URL;
  try {
    url = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const [, first, second] = url.pathname.split("/");
  let id: string | null | undefined;
  if (url.hostname === "youtu.be") id = first;
  else if (HOSTS.has(url.hostname)) {
    id = ["shorts", "embed", "live"].includes(first) ? second : url.searchParams.get("v");
  }
  return isVideoId(id) ? id : null;
}

export const looksLikeUrl = (text: string) =>
  /^(https?:\/\/|www\.|([\w-]+\.)*(youtube\.com|youtu\.be)\/)\S*$/i.test(text.trim());
