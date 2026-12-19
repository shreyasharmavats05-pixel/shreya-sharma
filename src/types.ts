export type CandleCategory = 'edible' | 'scented' | 'gift';

export interface ProductVariant {
  label: string;
  weight: string;
  priceInr: number;
  stock: number;
}

export interface ScentedDetails {
  kind: 'scented';
  fragranceFamily: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  burnTime: string;
  waxBlend: string;
  vesselMaterial: string;
  safetyNotice: string;
}

export interface EdibleDetails {
  kind: 'edible';
  flavorProfile: string;
  ingredients: string[];
  allergens: string[];
  shelfLife: string;
  servingGuide: string;
  wickType: string;
  dietaryNotes: string;
}

export interface GiftDetails {
  kind: 'gift';
  includedItems: string[];
  boxDimensions: string;
  occasions: string[];
  careGuide: string;
}

export type ProductDetails = ScentedDetails | EdibleDetails | GiftDetails;

export interface Product {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  category: CandleCategory;
  isBestseller: boolean;
  isCustomizable: boolean;
  priceInr: number;
  compareAtInr: number | null;
  description: string;
  scentOrFlavorProfile: string;
  moodTags: string[];
  variants: ProductVariant[];
  details: ProductDetails;
  images: string[];
  stock: number;
  active: boolean;
}

export interface CartItem {
  id: number;
  productId: number;
  slug: string;
  name: string;
  category: CandleCategory;
  image: string;
  variantLabel: string;
  quantity: number;
  unitPriceInr: number;
  customLabelText: string;
  customNote: string;
  maxStock: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string;
  address: string;
  city: string;
  pincode: string;
}

export interface OrderItemRecord {
  id: number;
  productId: number;
  productName: string;
  category: CandleCategory;
  variantLabel: string;
  quantity: number;
  unitPriceInr: number;
  customLabelText: string;
  customNote: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: 'UPI' | 'Card' | 'COD';
  paymentStatus: string;
  orderStatus: 'Confirmed' | 'Hand-Pouring' | 'Dispatched' | 'Delivered';
  subtotalInr: number;
  shippingInr: number;
  totalInr: number;
  giftMessage: string;
  createdAt: string;
  items: OrderItemRecord[];
}

export interface CustomInquiry {
  id: number;
  name: string;
  email: string;
  phone: string;
  eventType: string;
  candleCategory: string;
  quantity: number;
  notes: string;
  status: string;
  createdAt: string;
}

export interface ConsultantInput {
  experienceType: 'scented' | 'edible' | 'both';
  mood: string;
  flavorOrAroma: string;
  occasion: string;
  budgetRange: string;
  notes: string;
}

export interface ConsultantMatch {
  productId: number;
  matchHeadline: string;
  whyItSuitsYou: string;
  sensoryNote: string;
  personalizationIdea: string;
  product?: Product;
}

export interface ConsultantResult {
  summary: string;
  careDistinctionTip: string;
  matches: ConsultantMatch[];
}
