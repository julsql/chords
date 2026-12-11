import { describe, expect, it } from 'vitest';
import { parseYoutubeId } from '../src/youtube.ts';

describe('parseYoutubeId', () => {
  it.each([
    'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=10',
    'https://youtu.be/aqz-KE-bpKQ?si=x',
    'https://music.youtube.com/watch?v=aqz-KE-bpKQ',
    'https://www.youtube.com/shorts/aqz-KE-bpKQ',
  ])('reads %s', (url) => expect(parseYoutubeId(url)).toBe('aqz-KE-bpKQ'));
  it.each(['', 'aqz', 'https://example.org/watch?v=aqz-KE-bpKQ', 'https://youtu.be/"><x'])(
    'rejects %s',
    (url) => expect(parseYoutubeId(url)).toBeUndefined(),
  );
});
