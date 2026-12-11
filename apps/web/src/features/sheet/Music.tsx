import { useRef, useState } from 'react';
import { parseYoutubeId, type Song } from '@gratte/domain';

const PLAYER = 'https://www.youtube-nocookie.com';
/** YouTube only plays at multiples of 25 %. */
const SPEEDS = [0.5, 0.75, 1];

interface Props {
  song: Song;
  onChange: (youtubeId: string | undefined) => void;
}

/** The recording to play along with, kept in a corner while the sheet scrolls. */
export function Music({ song, onChange }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [speed, setSpeed] = useState(1);

  const applySpeed = (rate: number) => {
    setSpeed(rate);
    const command = { event: 'command', func: 'setPlaybackRate', args: [rate] };
    frame.current?.contentWindow?.postMessage(JSON.stringify(command), PLAYER);
  };

  if (song.youtubeId) {
    return (
      <>
        <div className="row">
          {song.transpose !== 0 && <span className="muted">La vidéo n’est pas transposée.</span>}
          <button onClick={() => onChange(undefined)}>Changer de vidéo</button>
        </div>
        <div className="video">
          <div className="speeds" role="group" aria-label="Vitesse de la vidéo">
            {SPEEDS.map((rate) => (
              <button key={rate} aria-pressed={speed === rate} onClick={() => applySpeed(rate)}>
                {rate * 100} %
              </button>
            ))}
          </div>
          <iframe
            ref={frame}
            title={`Vidéo de ${song.title}`}
            src={`${PLAYER}/embed/${encodeURIComponent(song.youtubeId)}?enablejsapi=1`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => applySpeed(speed)}
          />
        </div>
      </>
    );
  }
  const search = new URLSearchParams({ search_query: `${song.title} ${song.artist}`.trim() });
  return (
    <div className="music">
      <a href={`https://www.youtube.com/results?${search}`} target="_blank" rel="noreferrer">
        Chercher la musique sur YouTube
      </a>
      <input
        type="url"
        placeholder="puis colle le lien de la vidéo ici"
        aria-label="Lien YouTube"
        onChange={(e) => {
          const id = parseYoutubeId(e.target.value);
          if (id) onChange(id);
        }}
      />
    </div>
  );
}
