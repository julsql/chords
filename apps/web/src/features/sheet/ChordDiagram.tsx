import type { Shape } from './shapes.ts';

const X = (string: number) => 20 + string * 20;
const Y = (fret: number) => 15 + fret * 28;

export function ChordDiagram({ shape }: { shape: Shape }) {
  return (
    <svg viewBox="0 0 140 165" className="diagram" role="img" aria-label="Doigté de l'accord">
      {[0, 1, 2, 3, 4].map((f) => (
        <line
          key={f}
          x1={X(0)}
          x2={X(5)}
          y1={Y(f)}
          y2={Y(f)}
          stroke="currentColor"
          strokeWidth={f === 0 && shape.baseFret === 1 ? 4 : 1}
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <line key={s} x1={X(s)} x2={X(s)} y1={Y(0)} y2={Y(4)} stroke="currentColor" />
      ))}
      {shape.baseFret > 1 && (
        <text x="0" y={Y(0.6)} fontSize="11" fill="currentColor">
          {shape.baseFret}
        </text>
      )}
      {shape.barres.map((fret) => {
        const strings = shape.frets.flatMap((f, s) => (f >= fret ? [s] : []));
        return (
          <line
            key={fret}
            x1={X(strings[0]!)}
            x2={X(strings.at(-1)!)}
            y1={Y(fret - 0.5)}
            y2={Y(fret - 0.5)}
            stroke="currentColor"
            strokeWidth="14"
            strokeLinecap="round"
          />
        );
      })}
      {shape.frets.map((fret, s) =>
        fret <= 0 ? (
          <text key={s} x={X(s)} y="10" fontSize="11" textAnchor="middle" fill="currentColor">
            {fret === 0 ? 'o' : '×'}
          </text>
        ) : (
          <g key={s}>
            <circle cx={X(s)} cy={Y(fret - 0.5)} r="8" fill="currentColor" />
            <text
              x={X(s)}
              y={Y(fret - 0.5) + 4}
              fontSize="11"
              textAnchor="middle"
              className="finger"
            >
              {shape.fingers[s] || ''}
            </text>
          </g>
        ),
      )}
      {['E', 'A', 'D', 'G', 'B', 'E'].map((n, s) => (
        <text key={s} x={X(s)} y="150" fontSize="10" textAnchor="middle" fill="currentColor">
          {n}
        </text>
      ))}
    </svg>
  );
}
