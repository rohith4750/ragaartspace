'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Add from '@mui/icons-material/Add';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { useNotify } from '@/components/providers/NotifyProvider';
import { sendJson } from '@/lib/send-json';
import { VIDEO_TOPICS } from '@/lib/shop';
import { Reel } from '@/types';

const NEW_VIDEO = { title: '', youtubeId: '', category: VIDEO_TOPICS[0] as string, description: '' };
type Errors = Partial<Record<keyof typeof NEW_VIDEO, string>>;

const CARD = { xs: 12, sm: 6, lg: 4, xl: 3 };

export default function AdminReelsPage() {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [video, setVideo] = useState(NEW_VIDEO);
  const [errors, setErrors] = useState<Errors>({});

  const { data: reels = [], isLoading, error } = useQuery<Reel[]>({
    queryKey: ['admin-reels'],
    queryFn: async () => {
      const res = await fetch('/api/reels');
      if (!res.ok) throw new Error('Failed to fetch reels');
      return res.json();
    },
  });

  const postVideo = useMutation({
    mutationFn: () => sendJson('/api/reels', video),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reels'] });
      setIsFormOpen(false);
      setVideo(NEW_VIDEO);
      notify('Video published');
    },
  });

  const openForm = () => {
    setErrors({});
    postVideo.reset();
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    if (!video.title.trim()) found.title = 'Please enter a title.';
    if (!video.youtubeId.trim()) found.youtubeId = 'Please paste the link of the video.';
    if (!video.description.trim()) found.description = 'Please write what the video shows.';
    setErrors(found);
    if (Object.keys(found).length === 0) postVideo.mutate();
  };

  /** What every field of the form has in common. */
  const field = (name: keyof typeof NEW_VIDEO, hint?: string) => ({
    required: true,
    value: video[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setVideo({ ...video, [name]: e.target.value }),
    error: !!errors[name],
    helperText: errors[name] ?? hint,
  });

  return (
    <>
      <AdminPageHeader title="Videos" text="Show your YouTube Shorts on the Videos page.">
        <Button variant="contained" startIcon={<Add />} onClick={openForm}>
          Add video
        </Button>
      </AdminPageHeader>

      {error ? (
        <Alert severity="error">Failed to load videos. Please refresh the page.</Alert>
      ) : isLoading ? (
        <Grid container spacing={2}>
          {[0, 1, 2, 3].map((i) => (
            <Grid key={i} size={CARD}>
              <Skeleton variant="rounded" height={280} />
            </Grid>
          ))}
        </Grid>
      ) : reels.length === 0 ? (
        <Alert severity="info">No videos yet. Use “Add video” to show your first one.</Alert>
      ) : (
        <Grid container spacing={2}>
          {reels.map((reel) => (
            <Grid key={reel.id} size={CARD}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardMedia
                  component="img"
                  image={`https://i.ytimg.com/vi/${reel.youtubeId}/hqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  sx={{ height: 170 }}
                />
                <CardContent sx={{ flex: 1 }}>
                  <Typography variant="h6" component="h2">
                    {reel.title}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ my: 1, alignItems: 'center' }}>
                    <Chip size="small" label={reel.category} />
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {new Date(reel.createdAt).toLocaleDateString('en-IN')}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
                    YouTube ID: {reel.youtubeId}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    href={`https://youtube.com/shorts/${reel.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    startIcon={<PlayArrow />}
                  >
                    Watch
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog
        open={isFormOpen}
        onClose={() => !postVideo.isPending && setIsFormOpen(false)}
        fullWidth
        maxWidth="sm"
        aria-labelledby="video-title"
        slotProps={{ paper: { component: 'form', onSubmit: handleSubmit, noValidate: true } as object }}
      >
        <DialogTitle id="video-title">Add a YouTube Short</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {postVideo.error && <Alert severity="error">{postVideo.error.message}</Alert>}
            <TextField label="Title" placeholder="e.g. Trust God's Plan ✨" {...field('title')} />
            <TextField select label="Topic" {...field('category')}>
              {VIDEO_TOPICS.map((topic) => (
                <MenuItem key={topic} value={topic}>
                  {topic}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="YouTube link or ID"
              placeholder="e.g. https://youtube.com/shorts/aI3olODT-tk"
              {...field('youtubeId', 'Paste the whole link, or only the 11 characters of the video ID.')}
            />
            <TextField
              label="Description"
              multiline
              minRows={4}
              placeholder="What does the video show?"
              {...field('description')}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setIsFormOpen(false)} disabled={postVideo.isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={postVideo.isPending}>
            Publish
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
