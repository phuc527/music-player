import { searchTracks } from "@/lib/library";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query || query.length > 200) {
    return Response.json({ error: "Từ khoá không hợp lệ." }, { status: 400 });
  }
  try {
    return Response.json(await searchTracks(query));
  } catch (error) {
    console.error("search failed", error);
    return Response.json({ error: "Không tìm được trên YouTube." }, { status: 502 });
  }
}
