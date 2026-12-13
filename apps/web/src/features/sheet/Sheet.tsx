import { parseChordPro, renderChord, type Notation, type SheetLine } from '@gratte/domain';
import { ScoreBlock } from './ScoreBlock.tsx';

/** Strings of a tablature must scroll together, so consecutive tab lines form one block. */
function groupTabs(lines: SheetLine[]): SheetLine[] {
  const grouped: SheetLine[] = [];
  for (const line of lines) {
    const last = grouped.at(-1);
    if (line.type === 'tab' && last?.type === 'tab') last.text += `\n${line.text}`;
    else grouped.push({ ...line });
  }
  return grouped;
}

interface Props {
  content: string;
  semitones?: number;
  capo?: number;
  notation?: Notation;
  onChord?: (chord: string) => void;
  /** Called with the index among lyric lines when a line is touched outside its chords. */
  onLine?: (line: number) => void;
  /** When given, each lyric line gets a button to play from there. */
  onPlay?: (line: number) => void;
}

export function Sheet({
  content,
  semitones = 0,
  capo = 0,
  notation = 'en',
  onChord,
  onLine,
  onPlay,
}: Props) {
  let lyricIndex = 0;
  return (
    <div className="sheet">
      {groupTabs(parseChordPro(content)).map((line, i) => {
        if (line.type === 'empty') return <div key={i} className="gap" />;
        if (line.type === 'comment') return <h3 key={i}>{line.text}</h3>;
        if (line.type === 'tab') return <pre key={i}>{line.text}</pre>;
        if (line.type === 'score') {
          return (
            <ScoreBlock
              key={i}
              source={line.text}
              semitones={semitones}
              capo={capo}
              notation={notation}
              onChord={onChord}
            />
          );
        }
        const hasChords = line.segments.some((s) => s.chord);
        const index = lyricIndex++;
        // Chords with only bars and repeats read best on a single row.
        const grid = hasChords && !line.segments.some((s) => /\p{L}{2}/u.test(s.text));
        const row = (
          <div
            className={grid ? 'line grid' : 'line'}
            onClick={(e) => {
              if (!(e.target as Element).closest('button')) onLine?.(index);
            }}
          >
            {line.segments.map((segment, j) => (
              <span key={j} className="segment">
                {hasChords &&
                  (segment.chord ? (
                    <button
                      className="chord"
                      data-chord={renderChord(segment.chord, semitones)}
                      onClick={() => onChord?.(renderChord(segment.chord!, semitones))}
                    >
                      {renderChord(segment.chord, semitones, notation)}
                    </button>
                  ) : (
                    <span className="chord">&nbsp;</span>
                  ))}
                <span className="lyrics">{segment.text || ' '}</span>
              </span>
            ))}
          </div>
        );
        return (
          <div key={i} className="playable">
            {onPlay && (
              <button
                className="play"
                aria-label={`Jouer à partir de la ligne ${index + 1}`}
                onClick={() => onPlay(index)}
              >
                ▶
              </button>
            )}
            {row}
          </div>
        );
      })}
    </div>
  );
}
