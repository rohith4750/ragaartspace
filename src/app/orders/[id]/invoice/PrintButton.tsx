'use client';

import PrintIcon from '@mui/icons-material/Print';
import Button from '@mui/material/Button';

export default function PrintButton() {
  return (
    <Button variant="contained" startIcon={<PrintIcon />} onClick={() => window.print()}>
      Print or save as PDF
    </Button>
  );
}
