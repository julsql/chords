import { useCallback, useEffect, useRef } from 'react';

export const PLAYER = 'https://www.youtube-nocookie.com';
const PLAYING = 1;

/** `onProgress` is only called while the video plays. Drives an embedded player with its postMessage protocol, without loading YouTube scripts. */
export function useYoutube(
  onProgress: (time: number, progress: number) => void,
  onDuration: (seconds: number) => void,
) {
  const frame = useRef<HTMLIFrameElement>(null);
  const duration = useRef(0);
  const time = useRef(0);
  /** The player only reports its state when it changes. */
  const state = useRef<number>(undefined);

  const post = useCallback((message: object) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER);
  }, []);
  const send = useCallback(
    (func: string, ...args: unknown[]) => post({ event: 'command', func, args }),
    [post],
  );
  /** Asks the player to report its state; call once it has loaded. */
  const listen = useCallback(() => post({ event: 'listening' }), [post]);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== PLAYER || event.source !== frame.current?.contentWindow) return;
      let info: { currentTime?: number; duration?: number; playerState?: number } | undefined;
      try {
        info = JSON.parse(event.data as string).info;
      } catch {
        return;
      }
      if (info?.duration) {
        duration.current = info.duration;
        onDuration(info.duration);
      }
      if (info?.currentTime !== undefined) time.current = info.currentTime;
      if (info?.playerState !== undefined) state.current = info.playerState;
      if (state.current !== PLAYING) return;
      if (info?.currentTime !== undefined && duration.current) {
        onProgress(info.currentTime, Math.min(1, info.currentTime / duration.current));
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onProgress, onDuration]);

  return { frame, send, listen, time };
}
