import { useEffect, useRef, useState } from 'react';
import { renderChord, type Notation } from '@gratte/domain';
import { ChordDiagram } from './ChordDiagram.tsx';
import { findShapes } from './shapes.ts';
import { playNotes } from './sound.ts';

interface Props {
  chord: string;
  notation: Notation;
  /** Raises the sound: the diagram shows the shape played behind the capo. */
  capo: number;
  onClose: () => void;
}

export function ChordDialog({ chord, notation, capo, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const shapes = findShapes(chord);
  useEffect(() => ref.current?.showModal(), []);
  const play = (gap: number) =>
    playNotes(
      shapes[index]!.midi.map((note) => note + capo),
      gap,
    );

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dialog-body">
        <h2>{renderChord(chord, 0, notation)}</h2>
        {shapes.length ? <ChordDiagram shape={shapes[index]!} /> : <p>Doigté inconnu.</p>}
        {shapes.length > 0 && (
          <div className="row listen">
            <button onClick={() => play(0.03)}>▶ Écouter</button>
            <button onClick={() => play(0.35)}>Note par note</button>
          </div>
        )}
        <div className="row">
          {shapes.length > 1 && (
            <button onClick={() => setIndex((index + 1) % shapes.length)}>
              Autre position ({index + 1}/{shapes.length})
            </button>
          )}
          <button onClick={onClose}>Fermer</button>
        </div>
      </div>
    </dialog>
  );
}
