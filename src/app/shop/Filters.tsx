'use client';

import React, { useState } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormLabel from '@mui/material/FormLabel';
import Popover from '@mui/material/Popover';

interface ChecksProps {
  title: string;
  options: string[];
  chosen: string[];
  onChange: (chosen: string[]) => void;
}

export function Checks({ title, options, chosen, onChange }: ChecksProps) {
  return (
    <FormControl component="fieldset" variant="standard" fullWidth>
      <FormLabel component="legend" sx={{ typography: 'h3', color: 'text.primary', '&.Mui-focused': { color: 'text.primary' } }}>
        {title}
      </FormLabel>
      <FormGroup>
        {options.map((option) => (
          <FormControlLabel
            key={option}
            label={option}
            control={
              <Checkbox
                checked={chosen.includes(option)}
                onChange={(e) =>
                  onChange(e.target.checked ? [...chosen, option] : chosen.filter((other) => other !== option))
                }
              />
            }
          />
        ))}
      </FormGroup>
    </FormControl>
  );
}

/** A button with a small panel below it. */
export function Dropdown({ label, count, children }: { label: string; count: number; children: React.ReactNode }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        variant="outlined"
        color="inherit"
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        endIcon={<ExpandMoreIcon sx={{ transition: 'rotate 0.2s', rotate: anchor ? '180deg' : '0deg' }} />}
      >
        {label}{count > 0 && ` (${count})`}
      </Button>
      <Popover
        open={anchor !== null}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { role: 'dialog', 'aria-label': label, sx: { mt: 1, p: 2, width: 250 } } }}
      >
        {children}
      </Popover>
    </>
  );
}
