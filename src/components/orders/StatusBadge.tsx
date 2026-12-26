import Chip, { type ChipProps } from '@mui/material/Chip';
import {
  CUSTOM_ORDER_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  RETURN_STATUS,
} from '@/lib/order-status';

const GREEN = 'success';
const AMBER = 'warning';
const BLUE = 'info';
const RED = 'error';

const COLOURS: Record<string, ChipProps['color']> = {
  [ORDER_STATUS.AWAITING_PAYMENT]: AMBER,
  [ORDER_STATUS.PENDING]: AMBER,
  [ORDER_STATUS.PROCESSING]: BLUE,
  [ORDER_STATUS.SHIPPED]: BLUE,
  [ORDER_STATUS.DELIVERED]: GREEN,
  [ORDER_STATUS.CANCELLED]: RED,
  [PAYMENT_STATUS.PAID]: GREEN,
  Success: GREEN, // Orders placed before real payments were added.
  [PAYMENT_STATUS.REFUND_PENDING]: AMBER,
  [REFUND_STATUS.PROCESSED]: GREEN,
  [REFUND_STATUS.FAILED]: RED,
  [REFUND_STATUS.MANUAL]: AMBER,
  [RETURN_STATUS.REQUESTED]: AMBER,
  [RETURN_STATUS.APPROVED]: BLUE,
  [RETURN_STATUS.REJECTED]: RED,
  [RETURN_STATUS.COMPLETED]: GREEN,
  [CUSTOM_ORDER_STATUS.NEW]: AMBER,
  [CUSTOM_ORDER_STATUS.IN_PROGRESS]: BLUE,
  [CUSTOM_ORDER_STATUS.DONE]: GREEN,
  [CUSTOM_ORDER_STATUS.DECLINED]: RED,
};

/** A coloured label for any order, payment, refund, return or custom order status. */
export default function StatusBadge({ status }: { status: string }) {
  return <Chip size="small" label={status} color={COLOURS[status] ?? 'default'} />;
}
