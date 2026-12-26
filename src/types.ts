export type AppView = 'owner' | 'customer';

export type DashboardSection =
  | 'ringkasan'
  | 'antrean'
  | 'menu'
  | 'meja'
  | 'promo'
  | 'laporan'
  | 'pengaturan';

export type OrderMode = 'dinein' | 'takeaway';

export type MenuCategory = string;

export interface CategoryItem {
  id: string;
  label: string;
  order: number;
  isDrink?: boolean;
  isDefault?: boolean;
}

export interface VariantOption {
  id: string;
  label: string;
  priceAdd: number;
}

export interface AddonOption {
  id: string;
  label: string;
  priceAdd: number;
}

export interface MenuItem {
  id: string;
  name: string;
  shortName: string;
  category: MenuCategory;
  price: number;
  description: string;
  shortMeta: string;
  allergen?: string;
  image?: string;
  available: boolean;
  tags: Array<'Best Seller' | 'Favorit' | 'Pedas' | 'Mengandung Telur'>;
  featured?: boolean;
  soldToday: number;
  variants: VariantOption[];
  spiceLevels: string[];
  addons: AddonOption[];
  quickNotes: string[];
}

export interface TableItem {
  docId?: string;
  id: number;
  name: string;
  code: string;
  area: string;
  seats: number;
  mode: OrderMode;
  active: boolean;
  occupied: boolean;
  orderId: string | null;
  scans: number;
}

export interface CartItem {
  cartKey: string;
  menuId: string;
  name: string;
  basePrice: number;
  image?: string;
  variantLabel: string;
  variantPrice: number;
  spiceLevel?: string;
  addons: AddonOption[];
  note: string;
  qty: number;
}

export type OrderStatus = 'baru' | 'diproses' | 'siap' | 'selesai';

export type PaymentMethod = 'QRIS' | 'Tunai di Outlet';

export interface OrderItemSummary {
  name: string;
  variantLabel: string;
  spiceLevel?: string;
  addons: string[];
  note?: string;
  qty: number;
  unitTotal: number;
}

export interface Order {
  docId?: string;
  id: string;
  tableCode: string;
  tableName: string;
  mode: OrderMode;
  customerName: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderItemSummary[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  tax: number;
  total: number;
  createdAt: string;
}

export interface PromoItem {
  id: string;
  code: string;
  title: string;
  description: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  active: boolean;
  usedCount: number;
}

export interface OutletSettings {
  outletName: string;
  brandName: string;
  ownerName: string;
  ownerRole: string;
  address: string;
  openHours: string;
  taxEnabled: boolean;
  taxRate: number;
  autoConfirmQr: boolean;
  darkMode: boolean;
  qrisImage?: string | null;
}

export type TeamRole = 'owner' | 'manajer' | 'kasir';

export interface TeamMember {
  email: string;
  name: string;
  role: TeamRole;
}

export interface AccessRequest {
  uid: string;
  email: string;
  displayName: string;
  status: 'pending';
}
