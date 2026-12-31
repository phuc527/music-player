"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PlayerBar } from "@/components/PlayerBar";
import { TrackList } from "@/components/TrackList";
import { deleteTrack, getLibrary, saveTrack, search } from "@/lib/api";
import { looksLikeUrl, parseVideoId, type Track } from "@/lib/youtube";

type Failure = { message: string; retry?: () => void };

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Track[] | null>(null);
  const [library, setLibrary] = useState<Track[] | null>(null);
  const [libraryFailed, setLibraryFailed] = useState(false);
  const [current, setCurrent] = useState<Track | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [searching, setSearching] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const wanted = useRef(""); // The last track asked for: a slower, older download must not take over.
  const searchRun = useRef(0);

  const fail = (error: unknown, retry?: () => void) =>
    setFailure({ message: (error as Error).message, retry });

  const loadLibrary = useCallback(() => {
    setLibraryFailed(false);
    getLibrary()
      .then(setLibrary)
      .catch(() => setLibraryFailed(true));
  }, []);
  useEffect(loadLibrary, [loadLibrary]);

  async function playId(id: string) {
    setFailure(null);
    wanted.current = id;
    const saved = library?.find((track) => track.id === id);
    if (saved) return setCurrent({ ...saved }); // A new object restarts the song, even the current one.

    setPending((ids) => new Set(ids).add(id));
    try {
      const track = await saveTrack(id);
      if (library)
        setLibrary((tracks) => [track, ...(tracks ?? []).filter((item) => item.id !== id)]);
      else loadLibrary();
      if (wanted.current === id) setCurrent(track);
    } catch (error) {
      fail(error, () => playId(id));
    } finally {
      setPending((ids) => new Set([...ids].filter((item) => item !== id)));
    }
  }

  async function submit(text: string) {
    const input = text.trim();
    if (!input) return;
    const run = ++searchRun.current;
    setSearching(false);
    const id = parseVideoId(input);
    if (id) {
      setResults(null);
      return playId(id);
    }
    if (looksLikeUrl(input)) {
      return setFailure({ message: "Link này không phải video YouTube." });
    }
    setFailure(null);
    setSearching(true);
    try {
      const found = await search(input);
      if (run === searchRun.current) setResults(found);
    } catch (error) {
      if (run === searchRun.current) fail(error, () => submit(input));
    } finally {
      if (run === searchRun.current) setSearching(false);
    }
  }

  async function remove(track: Track) {
    if (!confirm(`Xoá "${track.title}" khỏi thư viện?`)) return;
    try {
      await deleteTrack(track.id);
      setCurrent((playing) => (playing?.id === track.id ? null : playing));
      setLibrary((tracks) => tracks?.filter((item) => item.id !== track.id) ?? null);
    } catch (error) {
      fail(error);
    }
  }

  const step = useCallback(
    (offset: 1 | -1, automatic = false) => {
      if (!library?.length || !current) return;
      const index = library.findIndex((track) => track.id === current.id);
      const next = library[(index + offset + library.length) % library.length];
      // A song ending on its own must not cancel the download the user is waiting for.
      if (!automatic) wanted.current = next.id;
      setFailure(null);
      setCurrent({ ...next });
    },
    [library, current],
  );

  const listProps = { currentId: current?.id, pending, onPlay: (track: Track) => playId(track.id) };
  const status = searching
    ? "Đang tìm…"
    : pending.size
      ? "Đang tải nhạc, thường mất 10–20 giây…"
      : "";

  return (
    <>
      <main>
        <h1>Nghe nhạc</h1>
        <form
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submit(query);
          }}
        >
          <input
            type="search"
            aria-label="Tên bài hát hoặc link YouTube"
            placeholder="Tên bài hát hoặc link YouTube"
            maxLength={200}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onPaste={(event) => {
              const text = event.clipboardData.getData("text");
              if (!parseVideoId(text)) return;
              event.preventDefault();
              setQuery(text.trim());
              submit(text);
            }}
          />
          <button type="submit">Tìm</button>
        </form>

        <p className="status" role="status">
          {status}
        </p>
        {failure && (
          <div className="failure" role="alert">
            <span>{failure.message}</span>
            {failure.retry && <button onClick={failure.retry}>Thử lại</button>}
          </div>
        )}

        {results && (
          <section aria-labelledby="results">
            <div className="section-head">
              <h2 id="results">Kết quả</h2>
              <button onClick={() => setResults(null)}>Đóng kết quả</button>
            </div>
            {results.length ? (
              <TrackList tracks={results} {...listProps} />
            ) : (
              <p className="empty">Không có bài nào khớp. Thử thêm tên ca sĩ.</p>
            )}
          </section>
        )}

        <section aria-labelledby="library">
          <h2 id="library">Đã tải</h2>
          {library === null ? (
            libraryFailed ? (
              <div className="failure" role="alert">
                <span>Không mở được thư viện.</span>
                <button onClick={loadLibrary}>Thử lại</button>
              </div>
            ) : (
              <p className="empty">Đang mở thư viện…</p>
            )
          ) : library.length ? (
            <TrackList tracks={library} {...listProps} onRemove={remove} />
          ) : (
            <p className="empty">Chưa có bài nào. Dán một link YouTube để bắt đầu.</p>
          )}
        </section>
      </main>
      {current && (
        <PlayerBar track={current} onStep={step} onError={(message) => setFailure({ message })} />
      )}
    </>
  );
}
