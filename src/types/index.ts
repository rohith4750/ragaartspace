import type { Finish } from '@/lib/shop';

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
  stock: number;
  dimensions: string;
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
  amount: number;
  paymentStatus: string;
  orderStatus: string;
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
  finish: Finish;
  quantity: number;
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
