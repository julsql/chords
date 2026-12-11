/**
 * Converts the sheet of boiteachansons.net to ChordPro. Chord names are drawn by CSS from
 * data attributes and tablatures are HTML tables, so copying the page text loses both.
 *
 * This function is serialised into the bookmarklet with toString(): it must not use anything
 * declared outside its own body.
 */
export function extractBoiteAChansons(sheet: Element): string {
  const out: string[] = [];
  let strings: string[] = [];
  let chords = '';

  const line = (node: Node): string => {
    if (node.nodeType === 3) return node.textContent!.replace(/\n/g, '');
    if (node.nodeType !== 1) return '';
    const element = node as HTMLElement;
    if (element.matches('script, style, svg')) return '';
    if (element.matches('.a[data-aff]')) return '[' + element.dataset.aff + ']';
    return Array.from(element.childNodes, line).join('');
  };

  const flush = () => {
    if (!strings.length) return;
    if (chords.trim()) chords = chords.trimEnd();
    out.push('{sot}', ...(chords.trim() ? [chords] : []), ...strings, '{eot}');
    strings = [];
    chords = '';
  };

  /** Appends one table: first row holds chord names, the six others one string each. */
  const addTable = (table: Element) => {
    const [head, ...rows] = Array.from(table.children, (row) => Array.from(row.children));
    if (!head || rows.length !== 6) return;
    if (strings.length && strings[0]!.length > 64) flush();
    if (!strings.length) {
      strings = ['', '', '', '', '', ''];
      chords = '';
    }
    for (let col = 0; col < head.length; col++) {
      const cells = rows.map((row) => row[col]);
      const notes = cells.map((cell) => cell?.textContent?.trim() ?? '');
      if (notes.every((note) => /^[a-gA-G][#b]?$/.test(note))) {
        // Tuning labels, only wanted at the start of a system.
        if (!strings[0]) strings = notes.slice();
        continue;
      }
      if (cells.some((cell) => cell?.classList.contains('tabB'))) {
        strings = strings.map((s) => (s.endsWith('|') ? s : s + '|'));
      }
      const chord = head[col]?.querySelector<HTMLElement>('.a')?.dataset.aff;
      if (chord) chords = chords.padEnd(strings[0]!.length) + chord + ' ';
      const width = Math.max(...notes.map((note) => note.length));
      if (width) strings = strings.map((s, i) => s + notes[i]!.padEnd(width, '-') + '-');
    }
  };

  for (const child of Array.from(sheet.children)) {
    if (child.classList.contains('tabT')) {
      addTable(child);
      continue;
    }
    const text = line(child).replace(/ /g, ' ').trimEnd();
    // Spacers between tables of a same passage must not split the tablature.
    if (!text && !child.classList.contains('pLVV')) continue;
    flush();
    out.push(text);
  }
  flush();
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
