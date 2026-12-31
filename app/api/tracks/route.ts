import { ensureTrack, listTracks, UserError } from "@/lib/library";
import { isVideoId } from "@/lib/youtube";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await listTracks());
}

export async function POST(request: Request) {
  // Requiring JSON forces a CORS preflight, so other sites cannot trigger downloads.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Cần gửi JSON." }, { status: 415 });
  }
  const body = await request.json().catch(() => null);
  if (!isVideoId(body?.id)) {
    return Response.json({ error: "Link YouTube không hợp lệ." }, { status: 400 });
  }
  try {
    return Response.json(await ensureTrack(body.id));
  } catch (error) {
    console.error("download failed", error);
    const known = error instanceof UserError;
    return Response.json(
      {
        error: known ? error.message : "Không tải được bài này. Video có thể bị chặn hoặc đã xoá.",
      },
      { status: known ? 422 : 502 },
    );
  }
}
