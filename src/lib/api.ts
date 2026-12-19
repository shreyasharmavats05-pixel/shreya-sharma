import type {
  Product,
  CartItem,
  User,
  Order,
  ConsultantInput,
  ConsultantResult,
  CustomInquiry,
} from '../types';

// Auth bearer token is kept strictly in JS memory (never in localStorage/sessionStorage).
let inMemoryAuthToken: string | null = null;

// Non-secret guest cart identifier so guest shopping bags remain consistent across views.
let inMemoryCartSession: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

function getCartSessionId(): string {
  if (!inMemoryCartSession) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    inMemoryCartSession = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return inMemoryCartSession;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-cart-session': getCartSessionId(),
    ...((options.headers as Record<string, string>) || {}),
  };

  if (inMemoryAuthToken) {
    headers['Authorization'] = `Bearer ${inMemoryAuthToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Request failed (${res.status})`
    );
  }
  return data as T;
}

export const api = {
  getProducts: (params?: {
    category?: string;
    search?: string;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    bestseller?: boolean;
    customizable?: boolean;
    sort?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
    if (params?.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
    if (params?.inStock) qs.set('inStock', 'true');
    if (params?.bestseller) qs.set('bestseller', 'true');
    if (params?.customizable) qs.set('customizable', 'true');
    if (params?.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return request<{ products: Product[] }>(`/api/products${query ? `?${query}` : ''}`);
  },

  getProduct: (slugOrId: string | number) =>
    request<{ product: Product }>(`/api/products/${slugOrId}`),

  getCart: () => request<{ items: CartItem[] }>('/api/cart'),

  addToCart: (payload: {
    productId: number;
    variantLabel?: string;
    quantity?: number;
    customLabelText?: string;
    customNote?: string;
  }) =>
    request<{ items: CartItem[] }>('/api/cart', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCartItem: (id: number, quantity: number) =>
    request<{ items: CartItem[] }>(`/api/cart/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (id: number) =>
    request<{ items: CartItem[] }>(`/api/cart/${id}`, {
      method: 'DELETE',
    }),

  getWishlist: () => request<{ productIds: number[] }>('/api/wishlist'),

  toggleWishlist: (productId: number) =>
    request<{ productIds: number[] }>('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  me: () => request<{ user: User | null }>('/api/auth/me'),

  updateProfile: (payload: Partial<User>) =>
    request<{ user: User }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  placeOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: 'UPI' | 'Card' | 'COD';
    giftMessage?: string;
  }) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOrders: (lookup?: { orderNumber: string; email: string }) => {
    if (lookup) {
      const qs = new URLSearchParams(lookup).toString();
      return request<{ orders: Order[] }>(`/api/orders?${qs}`);
    }
    return request<{ orders: Order[] }>('/api/orders');
  },

  subscribeNewsletter: (email: string) =>
    request<{ ok: boolean; message: string }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  submitCustomInquiry: (payload: {
    name: string;
    email: string;
    phone: string;
    eventType: string;
    candleCategory: string;
    quantity: number;
    notes: string;
  }) =>
    request<{ ok: boolean; message: string }>('/api/custom-inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recommendCandles: (input: ConsultantInput) =>
    request<ConsultantResult>('/api/consultant/recommend', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  askConsultant: (question: string) =>
    request<{ reply: string; suggestedProducts: Product[] }>(
      '/api/consultant/chat',
      {
        method: 'POST',
        body: JSON.stringify({ question }),
      }
    ),

  getAdminStatus: () =>
    request<{
      hasAdmin: boolean;
      envPasscodeConfigured: boolean;
      totpEnabled: boolean;
    }>('/api/admin/status'),

  claimAdmin: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminLogin: (payload: {
    email?: string;
    password?: string;
    totpCode?: string;
    challengeToken?: string;
  }) =>
    request<{
      token?: string;
      user?: User;
      requiresTwoFactor?: boolean;
      challengeToken?: string;
    }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminGet2FAStatus: () =>
    request<{
      enabled: boolean;
      accountEmail: string;
      enabledAt: string | null;
    }>('/api/admin/2fa/status'),

  adminSetup2FA: (accountEmail?: string) =>
    request<{
      qrDataUrl: string;
      manualKey: string;
      accountLabel: string;
    }>('/api/admin/2fa/setup', {
      method: 'POST',
      body: JSON.stringify({ accountEmail }),
    }),

  adminVerify2FASetup: (code: string) =>
    request<{
      enabled: boolean;
      accountEmail: string;
      enabledAt: string;
    }>('/api/admin/2fa/verify-setup', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  adminDisable2FA: (code: string) =>
    request<{ enabled: boolean }>('/api/admin/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  adminUploadImage: (dataUrl: string) =>
    request<{ url: string }>('/api/admin/upload-image', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),

  adminGetProducts: () => request<{ products: Product[] }>('/api/admin/products'),

  adminCreateProduct: (payload: {
    name: string;
    subtitle: string;
    category: 'edible' | 'scented' | 'gift';
    priceInr: number;
    description: string;
    scentOrFlavorProfile: string;
    stock: number;
    isBestseller: boolean;
    isCustomizable: boolean;
    images?: string[];
  }) =>
    request<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminUpdateProduct: (
    id: number,
    payload: {
      priceInr?: number;
      stock?: number;
      active?: boolean;
      isBestseller?: boolean;
      images?: string[];
    }
  ) =>
    request<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminGetOrders: () => request<{ orders: Order[] }>('/api/admin/orders'),

  adminUpdateOrderStatus: (
    id: number,
    orderStatus: Order['orderStatus']
  ) =>
    request<{ order: Order }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ orderStatus }),
    }),

  adminGetInquiries: () =>
    request<{ inquiries: CustomInquiry[] }>('/api/admin/inquiries'),
};
