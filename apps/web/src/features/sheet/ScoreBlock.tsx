import { useEffect, useRef, useState } from 'react';
import { formatChord, parseScore, renderChord, shiftTex, type Notation } from '@gratte/domain';

const VIEWS = { score: 'Partition', tab: 'Tablature', notes: 'Notes', chords: 'Accords' };
type View = keyof typeof VIEWS;

interface Props {
  source: string;
  /** Transposition minus capo: how much the shapes and the fret numbers move. */
  semitones: number;
  capo: number;
  notation: Notation;
  onChord?: (chord: string) => void;
}

/** A passage shown as staff notation, tablature, note names or chords. */
export function ScoreBlock({ source, semitones, capo, notation, onChord }: Props) {
  const [view, setView] = useState<View>('tab');
  const { tex, notes, chords } = parseScore(source);
  // Fret numbers count from the capo; the pitch is the written one plus the transposition.
  const shown = shiftTex(tex, semitones);
  const noteName = (midi: number) =>
    formatChord({ root: (midi + semitones + capo) % 12, quality: '', flat: false }, notation);
  const views = (Object.keys(VIEWS) as View[]).filter((key) => key !== 'chords' || chords.length);

  return (
    <section className="score">
      <div className="row" role="group" aria-label="Affichage du passage">
        {views.map((key) => (
          <button key={key} aria-pressed={view === key} onClick={() => setView(key)}>
            {VIEWS[key]}
          </button>
        ))}
      </div>
      {(view === 'score' || view === 'tab') && <Staff key={view} tex={shown} view={view} />}
      {view === 'notes' && (
        <ol className="bars">
          {notes.map((bar, i) => (
            <li key={i}>{bar.map(noteName).join('  ')}</li>
          ))}
        </ol>
      )}
      {view === 'chords' && (
        <ol className="bars">
          {chords.map((bar, i) => (
            <li key={i}>
              {bar.split(/\s+/).map((chord, j) => (
                <button
                  key={j}
                  className="chip"
                  onClick={() => onChord?.(renderChord(chord, semitones))}
                >
                  {renderChord(chord, semitones, notation)}
                </button>
              ))}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Engraving by alphaTab, loaded only when a sheet has a score. */
function Staff({ tex, view }: { tex: string; view: 'score' | 'tab' }) {
  const element = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let destroy: (() => void) | undefined;
    let cancelled = false;
    void import('@coderline/alphatab').then((alphaTab) => {
      if (cancelled || !element.current) return;
      const settings = new alphaTab.Settings();
      settings.core.fontDirectory = '/font/';
      settings.core.useWorkers = false;
      settings.display.scale = 0.8;
      settings.display.staveProfile =
        view === 'tab' ? alphaTab.StaveProfile.Tab : alphaTab.StaveProfile.Score;
      const { GuitarTuning, TrackNames, EffectDynamics } = alphaTab.NotationElement;
      for (const hidden of [GuitarTuning, TrackNames, EffectDynamics]) {
        settings.notation.elements.set(hidden, false);
      }
      const api = new alphaTab.AlphaTabApi(element.current, settings);
      api.error.on(() => setError(true));
      api.tex(tex);
      destroy = () => api.destroy();
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [tex, view]);

  return (
    <>
      {error && <p className="muted">Partition illisible.</p>}
      <div className="staff" ref={element} />
    </>
  );
}
