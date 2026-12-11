import { parseChordPro, renderChord, type Notation, type SheetLine } from '@gratte/domain';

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
  notation?: Notation;
  onChord?: (chord: string) => void;
}

export function Sheet({ content, semitones = 0, notation = 'en', onChord }: Props) {
  return (
    <div className="sheet">
      {groupTabs(parseChordPro(content)).map((line, i) => {
        if (line.type === 'empty') return <div key={i} className="gap" />;
        if (line.type === 'comment') return <h3 key={i}>{line.text}</h3>;
        if (line.type === 'tab') return <pre key={i}>{line.text}</pre>;
        const hasChords = line.segments.some((s) => s.chord);
        return (
          <div key={i} className="line">
            {line.segments.map((segment, j) => (
              <span key={j} className="segment">
                {hasChords &&
                  (segment.chord ? (
                    <button
                      className="chord"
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
      })}
    </div>
  );
}
