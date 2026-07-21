export type UserRole = 'admin' | 'customer';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Package {
  id: string;
  name: string;
  price: number;
  type: 'diamond' | 'membership';
  createdAt: string;
}

export type PaymentMethod = 'bkash' | 'nagad';
export type OrderStatus = 'Pending' | 'Delivered' | 'Rejected';

export interface Order {
  id: string;
  packageId: string;
  packageName: string;
  price: number;
  playerUid: string;
  quantity: number;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  transactionId: string;
  status: OrderStatus;
  createdAt: string;
  customerUid: string;
  customerEmail: string;
}
