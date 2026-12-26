import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

/** Short steps with their numbers. */
export default function Steps({ steps, className }: { steps: readonly string[]; className?: string }) {
  return (
    <Stack component="ol" spacing={1} className={className}>
      {steps.map((step, i) => (
        <Stack key={step} component="li" direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar
            sx={{ width: 36, height: 36, bgcolor: 'secondary.main', color: 'text.primary', typography: 'h6', fontWeight: 700 }}
          >
            {i + 1}
          </Avatar>
          <Typography component="span" sx={{ fontSize: '1.0625rem', fontWeight: 500, lineHeight: 1.375 }}>
            {step}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}
