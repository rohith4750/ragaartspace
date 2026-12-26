'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Close from '@mui/icons-material/Close';
import MusicNote from '@mui/icons-material/MusicNote';
import Pause from '@mui/icons-material/Pause';
import PlayArrow from '@mui/icons-material/PlayArrow';
import VolumeOff from '@mui/icons-material/VolumeOff';
import VolumeUp from '@mui/icons-material/VolumeUp';
import Card from '@mui/material/Card';
import Fab from '@mui/material/Fab';
import Grow from '@mui/material/Grow';
import IconButton from '@mui/material/IconButton';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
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
      <Grow in={isOpen} unmountOnExit style={{ transformOrigin: 'bottom right' }}>
        <Card elevation={12} variant="elevation" sx={{ width: '17rem', p: 2 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" component="h2">
              Music
            </Typography>
            <IconButton size="small" edge="end" onClick={() => setIsOpen(false)} aria-label="Close music">
              <Close />
            </IconButton>
          </Stack>

          <ToggleButtonGroup
            exclusive
            fullWidth
            color="primary"
            size="small"
            value={sound}
            // Choosing the sound that is already on gives null, and starts it again.
            onChange={(_, id: string | null) => {
              if (id) setSound(id);
              setIsPlaying(true);
            }}
            aria-label="Sound"
            sx={{ mt: 1 }}
          >
            {SOUNDSCAPES.map(({ id, name }) => (
              <ToggleButton key={id} value={id}>
                {name}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Stack direction="row" spacing={1} sx={{ mt: 1.5, pr: 1, alignItems: 'center' }}>
            <Fab
              size="small"
              color="primary"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'Pause music' : 'Play music'}
              sx={{ flexShrink: 0, boxShadow: 'none' }}
            >
              {isPlaying ? <Pause /> : <PlayArrow />}
            </Fab>
            <IconButton onClick={() => setIsMuted(!isMuted)} aria-label={isSilent ? 'Sound on' : 'Sound off'}>
              {isSilent ? <VolumeOff /> : <VolumeUp />}
            </IconButton>
            <Slider
              size="small"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(_, value) => {
                setVolume(value as number);
                setIsMuted(false);
              }}
              aria-label="Volume"
            />
          </Stack>
        </Card>
      </Grow>

      <Fab
        color={isPlaying ? 'success' : 'secondary'}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="Music"
        sx={{ width: 48, height: 48 }}
      >
        <MusicNote />
      </Fab>
    </div>
  );
}
