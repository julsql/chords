import { DIFFICULTY_LEVELS, MASTERY_LEVELS, masteryOf, type Song } from '@gratte/domain';

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: number | undefined;
  onChange: (index: number) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      <span className="muted">{label}</span>
      {options.map((option, index) => (
        <button key={option} aria-pressed={value === index} onClick={() => onChange(index)}>
          {option}
        </button>
      ))}
    </div>
  );
}

/** The player's own rating of a song: how well they know it, and how hard it is. */
export function Progress({ song, update }: { song: Song; update: (patch: Partial<Song>) => void }) {
  return (
    <div className="progress">
      <Choice
        label="Maîtrise"
        options={MASTERY_LEVELS}
        value={masteryOf(song)}
        onChange={(mastery) => update({ mastery })}
      />
      <Choice
        label="Difficulté"
        options={DIFFICULTY_LEVELS}
        // Difficulty levels start at 1.
        value={song.difficulty === undefined ? undefined : song.difficulty - 1}
        onChange={(index) =>
          update({ difficulty: song.difficulty === index + 1 ? undefined : index + 1 })
        }
      />
    </div>
  );
}
