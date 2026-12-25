'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Play } from 'lucide-react';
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
              <button
                type="button"
                onClick={() => setTopic(name)}
                aria-pressed={topic === name}
                className={`min-h-11 cursor-pointer whitespace-nowrap rounded-full px-4 font-semibold transition-colors ${topic === name ? 'bg-turmeric text-ink' : 'bg-rice/15 hover:bg-rice/30'}`}
              >
                {name ?? 'All'}
              </button>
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
                <button
                  type="button"
                  onClick={() => setPlaying(video)}
                  className="group relative block aspect-[9/16] h-full w-full cursor-pointer overflow-hidden rounded-2xl bg-ink text-left lg:rounded-3xl"
                >
                  <Cover youtubeId={video.youtubeId} isBig={isBig} isFirst={i < 7} />
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/55 to-transparent p-2 pt-10 md:p-3 md:pt-14">
                    <span
                      className={`line-clamp-3 font-semibold leading-tight ${isBig ? 'text-lg md:text-2xl' : 'text-sm md:text-base'}`}
                    >
                      {video.title}
                    </span>
                    {video.views && <span className="text-[0.8125rem]">{video.views}+ views</span>}
                  </span>
                  <span
                    className={`absolute right-2 top-2 flex items-center justify-center rounded-full bg-turmeric text-ink transition-transform group-hover:scale-115 ${isBig ? 'h-12 w-12 md:h-14 md:w-14' : 'h-8 w-8'}`}
                  >
                    <Play className={`translate-x-px fill-current ${isBig ? 'h-6 w-6' : 'h-4 w-4'}`} aria-hidden="true" />
                    <span className="sr-only">Play</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-5 text-center">
          <a href={`${YOUTUBE_URL}/shorts`} target="_blank" rel="noopener noreferrer" className="btn btn-sun">
            More on YouTube
            <ArrowUpRight className="h-5 w-5" />
          </a>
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
