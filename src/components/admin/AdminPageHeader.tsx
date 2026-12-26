import React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

interface Props {
  title: string;
  text?: React.ReactNode;
  /** Buttons for the page. */
  children?: React.ReactNode;
}

/** The top of every page in the dashboard. */
export default function AdminPageHeader({ title, text, children }: Props) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}
    >
      <Box>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        {text && (
          <Typography component="div" sx={{ color: 'text.secondary' }}>
            {text}
          </Typography>
        )}
      </Box>
      {children && (
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', flexShrink: 0 }}>
          {children}
        </Stack>
      )}
    </Stack>
  );
}
