import { useEffect, useRef, useState } from 'react';
import { renderChord, type Notation } from '@gratte/domain';
import { ChordDiagram } from './ChordDiagram.tsx';
import { findShapes } from './shapes.ts';

interface Props {
  chord: string;
  notation: Notation;
  onClose: () => void;
}

export function ChordDialog({ chord, notation, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const shapes = findShapes(chord);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="dialog-body">
        <h2>{renderChord(chord, 0, notation)}</h2>
        {shapes.length ? <ChordDiagram shape={shapes[index]!} /> : <p>Doigté inconnu.</p>}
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
