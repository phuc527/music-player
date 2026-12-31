import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { audioPath, removeTrack } from "@/lib/library";
import { isVideoId } from "@/lib/youtube";

type Context = { params: Promise<{ id: string }> };

/** Streams the audio. Range support is what makes seeking work in the browser. */
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  const file = isVideoId(id) && (await stat(audioPath(id)).catch(() => null));
  if (!file) return new Response("Not found", { status: 404 });

  const { size } = file;
  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const partial = range !== null && (range[1] !== "" || range[2] !== "");
  if (partial) {
    if (range[1] === "") start = Math.max(0, size - Number(range[2]));
    else {
      start = Number(range[1]);
      if (range[2] !== "") end = Math.min(end, Number(range[2]));
    }
    if (start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
  }

  const stream = Readable.toWeb(createReadStream(audioPath(id), { start, end }));
  return new Response(stream as ReadableStream, {
    status: partial ? 206 : 200,
    headers: {
      "Content-Type": "audio/mp4",
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      ...(partial && { "Content-Range": `bytes ${start}-${end}/${size}` }),
    },
  });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!isVideoId(id)) return new Response("Not found", { status: 404 });
  await removeTrack(id);
  return new Response(null, { status: 204 });
}
