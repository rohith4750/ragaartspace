export interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
}

export interface Artwork {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  images: string[];
  stock: number;
  dimensions: string;
  material: string;
  choices: string[];
  boxContents: string;
  createdAt: string | Date;
}

export interface Shipment {
  id: string;
  orderId: string;
  courierPartner: string;
  trackingId: string;
  trackingUrl?: string | null;
  shippedAt?: string | Date | null;
  deliveredAt?: string | Date | null;
  estimatedDate?: string | Date | null;
  currentStatus: string;
}

export interface Order {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  state?: string | null;
  source?: string | null;
  amount: number;
  paymentStatus: string;
  orderStatus: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | Date | null;
  cancelReason: string | null;
  createdAt: string | Date;
  items: OrderItem[];
  shipments: Shipment[];
  refunds: Refund[];
  returnRequests: ReturnRequest[];
  invoice: { number: string } | null;
}

export interface OrderItem {
  id: string;
  title: string;
  category: string;
  dimensions: string;
  imageUrl: string;
  finish: string | null;
  unitPrice: number;
  quantity: number;
}

export interface Refund {
  id: string;
  amount: number;
  reason: string;
  status: string;
  razorpayRefundId: string | null;
  failureReason: string | null;
}

export interface ReturnRequest {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  adminNote: string | null;
  createdAt: string | Date;
  items: { orderItemId: string; quantity: number }[];
}

export interface CartItem {
  artwork: Artwork;
  /** The one of the artwork's choices the customer picked, or null if it has none. */
  finish: string | null;
  quantity: number;
}

export interface CustomOrder {
  id: string;
  kind: string;
  idea: string;
  quantity: number;
  size: string | null;
  neededBy: string | null;
  similarTo: string | null;
  customerName: string;
  phone: string;
  email: string | null;
  status: string;
  note: string | null;
  createdAt: string;
  photos: { id: string }[];
}

export interface AnalyticsData {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  pendingOrders: number;
  totalArtworks: number;
}

export interface Reel {
  id: string;
  youtubeId: string;
  title: string;
  description: string;
  category: string;
  views: string;
  createdAt: string | Date;
}
