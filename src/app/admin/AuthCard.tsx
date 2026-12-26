import React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

interface Props {
  title: string;
  text?: string;
  children: React.ReactNode;
}

/** The card in the middle of the pages for logging in and for a new password. */
export default function AuthCard({ title, text, children }: Props) {
  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '85vh',
        px: 2,
        py: 5,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 }, '&:last-child': { pb: { xs: 3, sm: 4 } } }}>
          <Typography variant="h4" component="h1" align="center">
            {title}
          </Typography>
          {text && (
            <Typography align="center" sx={{ mt: 1, color: 'text.secondary' }}>
              {text}
            </Typography>
          )}
          <Box sx={{ mt: 3 }}>{children}</Box>
        </CardContent>
      </Card>
    </Box>
  );
}
