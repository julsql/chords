/** Plucked guitar strings, synthesised with the Karplus-Strong algorithm (no audio files). */

export const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A burst of noise looping through a short delay line that dampens it into a note. */
export function pluck(
  hertz: number,
  sampleRate: number,
  seconds: number,
): Float32Array<ArrayBuffer> {
  const period = Math.round(sampleRate / hertz);
  const samples = new Float32Array(Math.floor(sampleRate * seconds));
  for (let i = 0; i < period; i++) samples[i] = Math.random() * 2 - 1;
  for (let i = period; i < samples.length; i++) {
    const previous = samples[i - period - 1] ?? 0;
    samples[i] = 0.498 * (samples[i - period]! + previous);
  }
  return samples;
}

let context: AudioContext | undefined;
let playing: AudioBufferSourceNode[] = [];

export function stopNotes() {
  playing.forEach((source) => source.stop());
  playing = [];
}

/** Plays the notes one after the other, `gap` seconds apart. Must follow a user gesture. */
export function playNotes(midi: number[], gap: number) {
  context ??= new AudioContext();
  void context.resume();
  stopNotes();
  const gain = context.createGain();
  gain.gain.value = 0.8 / Math.max(midi.length, 1);
  gain.connect(context.destination);

  playing = midi.map((note, i) => {
    const samples = pluck(frequency(note), context!.sampleRate, 2.5);
    const buffer = context!.createBuffer(1, samples.length, context!.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = context!.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.start(context!.currentTime + i * gap);
    return source;
  });
}
