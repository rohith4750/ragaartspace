import type { Metadata } from 'next';
import { connection } from 'next/server';
import { prisma } from '@/lib/prisma';
import { VIDEOS } from './videos';
import VideoWall from './VideoWall';

export const metadata: Metadata = {
  title: 'Videos | Raaga Artspace',
  description: 'Short videos from our table: casting, painting and packing.',
};

export default async function VideosPage() {
  // Made for every visit, so a video added in the control room shows at once.
  await connection();
  const added = await prisma.reel
    .findMany({ orderBy: { createdAt: 'desc' }, select: { youtubeId: true, title: true, category: true } })
    .catch((error) => {
      console.error('Error fetching the videos:', error);
      return [];
    });

  return (
    <VideoWall
      videos={[
        ...added.map(({ youtubeId, title, category }) => ({ youtubeId, title, topic: category })),
        ...VIDEOS.filter(({ youtubeId }) => !added.some((video) => video.youtubeId === youtubeId)),
      ]}
    />
  );
}
