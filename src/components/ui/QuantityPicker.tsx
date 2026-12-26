import Add from '@mui/icons-material/Add';
import Remove from '@mui/icons-material/Remove';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

interface Props {
  quantity: number;
  canAdd: boolean;
  onChange: (quantity: number) => void;
}

export default function QuantityPicker({ quantity, canAdd, onChange }: Props) {
  return (
    <Paper variant="outlined" sx={{ display: 'inline-flex', alignItems: 'center', borderRadius: 999 }}>
      <IconButton
        color="inherit"
        onClick={() => onChange(quantity - 1)}
        disabled={quantity <= 1}
        aria-label="Decrease quantity"
      >
        <Remove fontSize="small" />
      </IconButton>
      <Typography component="span" sx={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}>
        {quantity}
      </Typography>
      <IconButton
        color="inherit"
        onClick={() => onChange(quantity + 1)}
        disabled={!canAdd}
        aria-label="Increase quantity"
      >
        <Add fontSize="small" />
      </IconButton>
    </Paper>
  );
}
