import type { Track } from "./youtube";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init).catch(() => {
    throw new Error("Mất kết nối tới máy chủ.");
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error ?? "Có lỗi xảy ra.");
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export const search = (query: string) =>
  call<Track[]>(`/api/search?q=${encodeURIComponent(query)}`);
export const getLibrary = () => call<Track[]>("/api/tracks");
export const saveTrack = (id: string) =>
  call<Track>("/api/tracks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
export const deleteTrack = (id: string) => call<void>(`/api/tracks/${id}`, { method: "DELETE" });

export const cover = (id: string) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

export function formatTime(seconds: number) {
  const total = Math.floor(seconds) || 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
