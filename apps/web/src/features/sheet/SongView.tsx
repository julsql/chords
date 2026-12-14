import { Progress } from './Progress.tsx';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import {
  offsetForLine,
  timeForLine,
  sheetChords,
  suggestCapo,
  tuningOf,
  renderChord,
  type Notation,
  type Song,
} from '@gratte/domain';
import { deleteSong, getSong, saveSong } from '../../storage/songs.ts';
import { ChordDialog } from './ChordDialog.tsx';
import { useChordPlayer } from './useChordPlayer.ts';
import { MissingSheet } from './MissingSheet.tsx';
import { Music } from './Music.tsx';
import { followPosition } from './follow.ts';
import { Sheet } from './Sheet.tsx';
import { useAutoscroll } from './useAutoscroll.ts';
import { useFollowVideo } from './useFollowVideo.ts';
import { useSyncedLyrics } from './useSyncedLyrics.ts';
import { useYoutube } from './useYoutube.ts';

export function SongView({ id }: { id: string }) {
  const song = useLiveQuery(async () => (await getSong(id)) ?? null, [id]);
  if (song === undefined) return null;
  if (song === null || song.deletedAt)
    return (
      <p>
        Morceau introuvable. <a href="#/">Retour</a>
      </p>
    );
  return <Player song={song} />;
}

function Player({ song }: { song: Song }) {
  const [chord, setChord] = useState<string>();
  const [speed, setSpeed] = useState(20);
  const [notation, setNotation] = useState<Notation>(
    () => (localStorage.getItem('notation') as Notation | null) ?? 'en',
  );
  const [following, setFollowing] = useState(true);
  const sheet = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useAutoscroll(speed, sheet);
  const [bpm, setBpm] = useState(80);
  const [beats, setBeats] = useState(4);
  const [strumming, setStrumming] = useChordPlayer(sheet, song.capo, { bpm, beats });

  const toggleStrumming = () => {
    if (!strumming) {
      setPlaying(false);
      player.send('pauseVideo');
    }
    setStrumming(!strumming);
  };
  const [videoDuration, setVideoDuration] = useState(0);
  const lyrics = useSyncedLyrics(song, videoDuration);
  const offset = song.syncOffset ?? 0;
  const [session, setSession] = useState(0);
  const [calibrating, setCalibrating] = useState(false);
  const player = useYoutube(
    useFollowVideo({
      active: following,
      sheet,
      anchors: lyrics.anchors,
      offset,
      session,
    }),
    setVideoDuration,
  );

  const playFrom = (index: number) => {
    setStrumming(false);
    const line = sheet.current?.querySelectorAll('.line')[index];
    if (!sheet.current || !line) return;
    const box = sheet.current.getBoundingClientRect();
    const top = line.getBoundingClientRect().top;
    if (!song.youtubeId) {
      window.scrollTo(0, followPosition(top + window.scrollY, window.innerHeight));
      setPlaying(true);
      return;
    }
    const time = lyrics.anchors.length
      ? timeForLine(lyrics.anchors, index, player.time.current + offset) - offset
      : ((top - box.top) / box.height) * videoDuration;
    // Start slightly early so the first word is not cut.
    player.send('seekTo', Math.max(0, time - 0.5), true);
    player.send('playVideo');
    setFollowing(true);
    setSession(session + 1);
  };

  const syncOnLine = (line: number) => {
    if (!calibrating || !player.time.current) return;
    const syncOffset = offsetForLine(lyrics.anchors, line, player.time.current, offset);
    if (syncOffset === undefined) return;
    update({ syncOffset });
    setCalibrating(false);
  };

  const { shift, transpose, sheetCapo } = tuningOf(song);
  const chords = sheetChords(song.content);
  const shapes = [...new Set(chords.map((c) => renderChord(c, shift)))];
  const capo = suggestCapo(chords.map((c) => renderChord(c, transpose + sheetCapo)));
  const update = (patch: Partial<Song>) =>
    void saveSong({ ...song, transpose, sheetCapo, ...patch });

  const toggleNotation = () => {
    const next = notation === 'en' ? 'fr' : 'en';
    localStorage.setItem('notation', next);
    setNotation(next);
  };
  const remove = () => {
    if (!confirm(`Supprimer « ${song.title} » ?`)) return;
    void deleteSong(song);
    location.hash = '#/';
  };

  return (
    <article className={song.youtubeId ? 'with-video' : undefined}>
      <nav className="row">
        <a href="#/">← Bibliothèque</a>
        <a href={`#/edit/${song.id}`}>Modifier</a>
        <button onClick={remove}>Supprimer</button>
      </nav>
      <h1>{song.title}</h1>
      <Progress song={song} update={update} />
      <p className="muted">{song.artist}</p>

      <Music
        song={song}
        player={player}
        onChange={(youtubeId) => {
          setVideoDuration(0);
          update({ youtubeId, syncOffset: undefined, syncedLyrics: undefined });
        }}
      />

      {song.youtubeId && song.content && (
        <div className="follow">
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={following}
              onChange={(e) => setFollowing(e.target.checked)}
            />
            Défiler avec la vidéo
          </label>
          {following && (
            <>
              <span className="muted" role="status">
                {calibrating ? 'Touche la ligne au moment précis où elle commence.' : lyrics.status}
                {offset !== 0 && ` Décalage : ${offset > 0 ? '+' : ''}${offset.toFixed(1)} s.`}
              </span>
              {lyrics.anchors.length > 0 && (
                <div className="nudge">
                  <button aria-pressed={calibrating} onClick={() => setCalibrating(!calibrating)}>
                    {calibrating ? 'Annuler' : 'Recaler'}
                  </button>
                  <button onClick={() => update({ syncOffset: offset - 1 })}>Retarder 1 s</button>
                  <button onClick={() => update({ syncOffset: offset + 1 })}>Avancer 1 s</button>
                  <button
                    onClick={() => update({ syncOffset: undefined, syncedLyrics: undefined })}
                  >
                    Réinitialiser
                  </button>
                </div>
              )}
              {!lyrics.anchors.length && song.syncedLyrics === '' && (
                <button onClick={() => update({ syncedLyrics: undefined })}>Réessayer</button>
              )}
            </>
          )}
        </div>
      )}

      <div className="toolbar">
        <Stepper
          label="Tonalité"
          value={transpose}
          min={-11}
          max={11}
          onChange={(transpose) => update({ transpose })}
        />
        <Stepper
          label="Capo"
          value={song.capo}
          min={0}
          max={11}
          onChange={(value) => update({ capo: value })}
        />
        {capo !== song.capo && chords.length > 0 && (
          <button onClick={() => update({ capo })}>
            {capo ? `Capo ${capo} conseillé` : 'Sans capo conseillé'}
          </button>
        )}
        <button onClick={toggleNotation}>{notation === 'en' ? 'C D E' : 'Do Ré Mi'}</button>
        {!song.youtubeId && (
          <>
            <button
              onClick={() => {
                setStrumming(false);
                setPlaying(!playing);
              }}
            >
              {playing ? '⏸ Stop' : '▶ Défiler'}
            </button>
            <input
              type="range"
              min="5"
              max="80"
              value={speed}
              aria-label="Vitesse de défilement"
              onChange={(e) => setSpeed(Number(e.target.value))}
            />
          </>
        )}
        {chords.length > 0 && (
          <>
            <button aria-pressed={strumming} onClick={toggleStrumming}>
              {strumming ? '⏹ Arrêter les accords' : '♪ Jouer les accords'}
            </button>
            {strumming && (
              <>
                <label>
                  Tempo {bpm}{' '}
                  <input
                    type="range"
                    min="40"
                    max="200"
                    step="5"
                    value={bpm}
                    onChange={(e) => setBpm(Number(e.target.value))}
                  />
                </label>
                <label>
                  Temps par accord{' '}
                  <select value={beats} onChange={(e) => setBeats(Number(e.target.value))}>
                    {[1, 2, 4, 8].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </>
        )}
      </div>

      <div className="row">
        {shapes.map((name) => (
          <button key={name} className="chip" onClick={() => setChord(name)}>
            {renderChord(name, 0, notation)}
          </button>
        ))}
      </div>

      {transpose !== 0 && song.content.includes('{sot}') && (
        <p className="muted">La tablature reste dans la tonalité d'origine : utilise le capo.</p>
      )}

      {!song.content && <MissingSheet song={song} />}

      <div ref={sheet}>
        <Sheet
          content={song.content}
          semitones={shift}
          capo={song.capo}
          notation={notation}
          onChord={setChord}
          onLine={syncOnLine}
          onPlay={playFrom}
        />
      </div>
      {chord && (
        <ChordDialog
          key={chord}
          chord={chord}
          notation={notation}
          capo={song.capo}
          onClose={() => setChord(undefined)}
        />
      )}
    </article>
  );
}

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ label, value, min, max, onChange }: StepperProps) {
  return (
    <span className="stepper">
      {label}
      <button
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        aria-label={`${label} : moins`}
      >
        −
      </button>
      <output>{value > 0 && min < 0 ? `+${value}` : value}</output>
      <button
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`${label} : plus`}
      >
        +
      </button>
    </span>
  );
}
