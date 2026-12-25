import type { VIDEO_TOPICS } from '@/lib/shop';

export interface WallVideo {
  youtubeId: string;
  title: string;
  topic: string;
  /** Only for the videos below. */
  views?: string;
}

/** Some of the Shorts on our YouTube channel, with the views they had in December 2026. */
export const VIDEOS: (WallVideo & { topic: (typeof VIDEO_TOPICS)[number] })[] = [
  { youtubeId: 'ZJBkU3bVH6Y', title: 'Paint your Ganesha, your way', topic: 'Little Ganesha', views: '4K' },
  { youtubeId: 'uow6gFoS3Pw', title: 'Another day, ready to dispatch', topic: 'Orders', views: '46K' },
  { youtubeId: 'c73oFEL9QOI', title: 'Little Ganesha came to life', topic: 'Little Ganesha', views: '35K' },
  { youtubeId: 'F1VtJwdjRBk', title: 'Shiva Parvathi', topic: 'Gods', views: '18K' },
  { youtubeId: 'cfLjytRiOSE', title: 'Your little Ganesha is ready to be yours', topic: 'Little Ganesha', views: '26K' },
  { youtubeId: 'MApjA7xHfNA', title: 'శ్రీ ఆంజనేయం', topic: 'Gods', views: '4.7K' },
  { youtubeId: 'hNORfxj5eF8', title: 'Cutest little Ganesha, right?', topic: 'Little Ganesha', views: '10K' },
  { youtubeId: 'eMTBQYgPYI4', title: 'Jai Durga Maa', topic: 'Gods', views: '15K' },
  { youtubeId: 'XrzAGunw9ZA', title: 'Golden hour magic', topic: 'Drawings', views: '10K' },
  { youtubeId: 'iB5KRQLESzc', title: 'And here it is…', topic: 'Little Ganesha', views: '23K' },
  { youtubeId: 'Odc8ZZznBCw', title: 'She is coming', topic: 'Gods', views: '7.1K' },
  { youtubeId: 'NF_7l0K6Vtk', title: 'Custom pieces always feel special', topic: 'Orders', views: '4.5K' },
  { youtubeId: '3TWO2HCml-8', title: 'Dear overthinkers, you are allowed to rest too', topic: 'Drawings', views: '11K' },
  { youtubeId: 'TdQ4A9Ddku4', title: 'Cute na?', topic: 'Little Ganesha', views: '7.9K' },
  { youtubeId: 'qkhKhNsscuU', title: 'Trust God’s plan', topic: 'Drawings', views: '8.5K' },
];
