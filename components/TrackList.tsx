import { cover, formatTime } from "@/lib/api";
import type { Track } from "@/lib/youtube";
import { Icon } from "./Icon";

type Props = {
  tracks: Track[];
  currentId?: string;
  pending: ReadonlySet<string>;
  onPlay: (track: Track) => void;
  onRemove?: (track: Track) => void;
};

export function TrackList({ tracks, currentId, pending, onPlay, onRemove }: Props) {
  return (
    <ul className="tracks">
      {tracks.map((track) => {
        const isCurrent = track.id === currentId;
        const isPending = pending.has(track.id);
        return (
          <li key={track.id} className="track" data-current={isCurrent || undefined}>
            <button
              className="track-play"
              onClick={() => onPlay(track)}
              aria-current={isCurrent || undefined}
              aria-busy={isPending}
            >
              <img src={cover(track.id)} alt="" width={80} height={45} loading="lazy" />
              <span className="track-text">
                <span className="track-title">{track.title}</span>
                <span className="track-artist">{track.artist}</span>
              </span>
              <span className="track-time">
                {isPending ? "Đang tải…" : formatTime(track.duration)}
              </span>
            </button>
            {onRemove && (
              <button
                className="icon-button"
                onClick={() => onRemove(track)}
                aria-label={`Xoá ${track.title}`}
              >
                <Icon name="trash" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
