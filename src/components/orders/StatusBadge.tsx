import {
  CUSTOM_ORDER_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  REFUND_STATUS,
  RETURN_STATUS,
} from '@/lib/order-status';

const GREEN = 'bg-green-100 text-green-800';
const AMBER = 'bg-amber-100 text-amber-800';
const BLUE = 'bg-blue-100 text-blue-800';
const RED = 'bg-red-100 text-red-800';
const GREY = 'bg-gray-100 text-gray-700';

const COLOURS: Record<string, string> = {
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
  return (
    <span
      className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${COLOURS[status] ?? GREY}`}
    >
      {status}
    </span>
  );
}
