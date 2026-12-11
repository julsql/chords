import { parseYoutubeId, type Song } from '@gratte/domain';

interface Props {
  song: Song;
  onChange: (youtubeId: string | undefined) => void;
}

/** The recording to play along with, kept in a corner while the sheet scrolls. */
export function Music({ song, onChange }: Props) {
  if (song.youtubeId) {
    return (
      <>
        <div className="row">
          <span className="muted">
            Vitesse : réglage ⚙ de la vidéo.{' '}
            {song.transpose !== 0 && 'La vidéo n’est pas transposée.'}
          </span>
          <button onClick={() => onChange(undefined)}>Changer de vidéo</button>
        </div>
        <iframe
          className="video"
          title={`Vidéo de ${song.title}`}
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(song.youtubeId)}`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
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
