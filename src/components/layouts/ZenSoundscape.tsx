'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Music, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useMusic } from '@/store/useMusic';

const SOUNDSCAPES = [
  { id: 'flute', name: 'Lotus Flute', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 'bowls', name: 'Singing Bowls', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

/** Music while you look around. On phones and tablets it is in the menu, without this button. */
export default function ZenSoundscape() {
  const { isPlaying, sound, volume, setIsPlaying, setSound, setVolume } = useMusic();
  const [isOpen, setIsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    // Each track is several MB, so only fetch it when someone presses play. This works as long
    // as nothing calls load().
    audio.preload = 'none';
    audio.loop = true;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    const { url } = SOUNDSCAPES.find(({ id }) => id === sound) ?? SOUNDSCAPES[0];
    if (!audio) return;
    if (audio.src !== url) audio.src = url;
    // Choosing the other sound stops the first one, which is not a problem.
    if (isPlaying) audio.play().catch((error) => error.name !== 'AbortError' && setIsPlaying(false));
    else audio.pause();
  }, [sound, isPlaying, setIsPlaying]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const isSilent = isMuted || volume === 0;
  // In the dashboard the button would cover other things.
  if (usePathname().startsWith('/dashboard')) return null;

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3 max-lg:hidden">
      {isOpen && (
        <div className="card w-64 p-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h2 className="title-small">Music</h2>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close music"
              className="-mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full hover:bg-rice"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            {SOUNDSCAPES.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSound(id);
                  setIsPlaying(true);
                }}
                aria-pressed={sound === id}
                className={`cursor-pointer rounded-2xl border-[1.5px] px-2 py-2.5 text-[0.9375rem] font-medium leading-tight ${sound === id ? 'border-kumkum bg-rice' : 'border-edge hover:border-kumkum'}`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-kumkum text-rice hover:bg-floor"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              aria-label={isSilent ? 'Sound on' : 'Sound off'}
              className="flex h-11 w-9 shrink-0 cursor-pointer items-center justify-center"
            >
              {isSilent ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              aria-label="Volume"
              className="w-full cursor-pointer accent-kumkum"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Music"
        className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-lg transition-colors [--focus:var(--ink)] ${isPlaying ? 'bg-leaf text-rice' : 'bg-turmeric text-ink hover:bg-rice'}`}
      >
        <Music className="h-5 w-5" />
      </button>
    </div>
  );
}
