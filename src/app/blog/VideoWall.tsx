'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import PageHeader from '@/components/ui/PageHeader';
import VideoPlayer from '@/components/ui/VideoPlayer';
import { YOUTUBE_URL } from '@/lib/contact';
import type { WallVideo } from './videos';

export default function VideoWall({ videos }: { videos: WallVideo[] }) {
  const [topic, setTopic] = useState<string | null>(null);
  const [playing, setPlaying] = useState<WallVideo | null>(null);
  const topics = [...new Set(videos.map((video) => video.topic))];
  const shown = videos.filter((video) => topic === null || video.topic === topic);

  return (
    <div className="flex-1 bg-wood text-rice [--focus:var(--turmeric)]">
      <PageHeader
        title="Videos"
        text="Casting, painting and packing. Tap a video to watch it."
        color="text-rice"
        muggu={11}
      >
        <ul className="row-scroll -mx-4 mt-3 scroll-px-4 gap-2 px-4 md:mx-0 md:scroll-px-0 md:px-0">
          {[null, ...topics].map((name) => (
            <li key={name}>
              <Chip
                label={name ?? 'All'}
                onClick={() => setTopic(name)}
                aria-pressed={topic === name}
                color={topic === name ? 'secondary' : 'default'}
                sx={{
                  height: 44,
                  borderRadius: 999,
                  px: 0.75,
                  fontSize: '1rem',
                  ...(topic !== name && {
                    color: 'inherit',
                    bgcolor: 'rgb(255 246 230 / 0.15)',
                    '&:hover, &.Mui-focusVisible': { bgcolor: 'rgb(255 246 230 / 0.3)' },
                  }),
                }}
              />
            </li>
          ))}
        </ul>
      </PageHeader>

      <div className="wrap pb-8 lg:pb-12">
        {/* The key brings the videos in again when another topic is chosen. */}
        <ul key={topic} className="grid grid-cols-3 gap-2 md:grid-cols-6 md:gap-3 lg:gap-4">
          {shown.map((video, i) => {
            const isBig = topic === null && i === 0;
            return (
              <li
                key={video.youtubeId}
                className={`come-in ${isBig ? 'col-span-2 row-span-2' : ''}`}
                style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
              >
                <ButtonBase
                  focusRipple
                  onClick={() => setPlaying(video)}
                  className="group relative block aspect-[9/16] h-full w-full overflow-hidden rounded-2xl bg-ink text-left lg:rounded-3xl"
                >
                  <Cover youtubeId={video.youtubeId} isBig={isBig} isFirst={i < 7} />
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/55 to-transparent p-2 pt-10 md:p-3 md:pt-14">
                    <Typography
                      component="span"
                      className="line-clamp-3"
                      sx={{
                        fontWeight: 600,
                        lineHeight: 1.25,
                        fontSize: isBig ? { xs: '1.125rem', md: '1.5rem' } : { xs: '0.875rem', md: '1rem' },
                      }}
                    >
                      {video.title}
                    </Typography>
                    {video.views && <Typography variant="caption">{video.views}+ views</Typography>}
                  </span>
                  <span
                    className={`absolute right-2 top-2 flex items-center justify-center rounded-full bg-turmeric text-ink transition-transform group-hover:scale-115 ${isBig ? 'h-12 w-12 md:h-14 md:w-14' : 'h-8 w-8'}`}
                  >
                    <PlayArrowIcon sx={{ fontSize: isBig ? 32 : 22 }} />
                    <span className="sr-only">Play</span>
                  </span>
                </ButtonBase>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-center">
          <Button
            href={`${YOUTUBE_URL}/shorts`}
            target="_blank"
            rel="noopener noreferrer"
            variant="contained"
            color="secondary"
            endIcon={<ArrowOutwardIcon />}
          >
            More on YouTube
          </Button>
        </p>
      </div>
      <VideoPlayer video={playing} onClose={() => setPlaying(null)} />
    </div>
  );
}

function Cover({ youtubeId, isBig, isFirst }: { youtubeId: string; isBig: boolean; isFirst: boolean }) {
  // Shorts have a tall cover. Other videos only have a wide one.
  const [isTall, setIsTall] = useState(true);
  return (
    <Image
      src={`https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/${isTall ? 'oardefault' : '0'}.jpg`}
      alt=""
      fill
      sizes={isBig ? '(min-width: 44rem) 34vw, 67vw' : '(min-width: 44rem) 17vw, 34vw'}
      loading={isFirst ? 'eager' : 'lazy'}
      onError={() => setIsTall(false)}
      className="object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}
