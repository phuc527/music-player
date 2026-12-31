import { useEffect, useRef, useState } from "react";
import { cover, formatTime } from "@/lib/api";
import type { Track } from "@/lib/youtube";
import { Icon } from "./Icon";

type Props = {
  track: Track;
  onStep: (offset: 1 | -1, automatic?: boolean) => void;
  onError: (message: string) => void;
};

export function PlayerBar({ track, onStep, onError }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(1);

  function play() {
    audio.current?.play().catch((error: DOMException) => {
      // AbortError only means another track replaced this one.
      if (error.name === "NotAllowedError")
        onError("Trình duyệt chặn tự phát. Bấm nút phát để nghe.");
    });
  }

  useEffect(() => {
    setTime(0);
    if (audio.current) audio.current.currentTime = 0;
    play();
    document.title = `${track.title} · Nghe nhạc`;
    return () => {
      document.title = "Nghe nhạc";
    };
  }, [track]);

  // Hardware media keys and the lock screen.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: [{ src: cover(track.id) }],
    });
    navigator.mediaSession.setActionHandler("previoustrack", () => onStep(-1));
    navigator.mediaSession.setActionHandler("nexttrack", () => onStep(1));
    return () => {
      navigator.mediaSession.metadata = null;
      navigator.mediaSession.setActionHandler("previoustrack", null);
      navigator.mediaSession.setActionHandler("nexttrack", null);
    };
  }, [track, onStep]);

  return (
    <section className="player" aria-label="Trình phát">
      <audio
        ref={audio}
        src={`/api/tracks/${track.id}`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onEnded={() => onStep(1, true)}
        onError={() => {
          setPlaying(false);
          onError(`Không phát được "${track.title}".`);
        }}
      />
      <div className="player-track">
        <img src={cover(track.id)} alt="" width={80} height={45} />
        <div className="track-text">
          <span className="track-title">{track.title}</span>
          <span className="track-artist">{track.artist}</span>
        </div>
      </div>
      <div className="player-buttons">
        <button className="icon-button" onClick={() => onStep(-1)} aria-label="Bài trước">
          <Icon name="previous" />
        </button>
        <button
          className="play-button"
          onClick={() => (playing ? audio.current?.pause() : play())}
          aria-label={playing ? "Tạm dừng" : "Phát"}
        >
          <Icon name={playing ? "pause" : "play"} />
        </button>
        <button className="icon-button" onClick={() => onStep(1)} aria-label="Bài sau">
          <Icon name="next" />
        </button>
      </div>
      <div className="player-seek">
        <span>{formatTime(time)}</span>
        <input
          type="range"
          aria-label="Tua"
          aria-valuetext={`${formatTime(time)} trên ${formatTime(track.duration)}`}
          min={0}
          max={track.duration}
          value={Math.min(time, track.duration)}
          onChange={(event) => {
            const next = Number(event.target.value);
            setTime(next);
            if (audio.current) audio.current.currentTime = next;
          }}
        />
        <span>{formatTime(track.duration)}</span>
      </div>
      <label className="player-volume">
        <Icon name="volume" />
        <input
          type="range"
          aria-label="Âm lượng"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => {
            const next = Number(event.target.value);
            setVolume(next);
            if (audio.current) audio.current.volume = next;
          }}
        />
      </label>
    </section>
  );
}
