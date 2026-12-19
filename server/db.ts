import fs from 'fs';
import path from 'path';
import { getProjectRoot } from './paths.ts';
import type {
  Product,
  User,
  Order,
  CustomInquiry,
} from '../src/types.ts';

export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(getProjectRoot(), 'data');

export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

export interface StoredUser extends User {
  passwordHash: string;
  createdAt: string;
}

export interface StoredSession {
  token: string;
  userId: number;
  expiresAt: string;
  createdAt: string;
}

export interface StoredCartItem {
  id: number;
  sessionKey: string;
  productId: number;
  variantLabel: string;
  quantity: number;
  unitPriceInr: number;
  customLabelText: string;
  customNote: string;
  createdAt: string;
}

export interface StoredWishlistItem {
  id: number;
  ownerKey: string;
  productId: number;
  createdAt: string;
}

export interface StoredOrder extends Order {
  userId: number | null;
  sessionKey: string;
}

export interface StoredNewsletterSubscriber {
  id: number;
  email: string;
  createdAt: string;
}

export interface AdminTwoFactorRecord {
  enabled: boolean;
  secret: string;
  pendingSecret?: string;
  accountEmail: string;
  lastUsedStep?: number;
  enabledAt?: string;
}

function resolveDataFile(filename: string): string {
  const safeName = path.basename(filename);
  const resolved = path.resolve(DATA_DIR, safeName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid data file path');
  }
  return resolved;
}

export function readJsonCollection<T>(filename: string, fallback: T): T {
  const filePath = resolveDataFile(filename);
  if (!fs.existsSync(filePath)) {
    writeJsonCollection(filename, fallback);
    return fallback;
  }
  const raw = fs.readFileSync(filePath, 'utf-8').trim();
  if (!raw) return fallback;
  return JSON.parse(raw) as T;
}

export function writeJsonCollection<T>(filename: string, data: T): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const filePath = resolveDataFile(filename);
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export function nextId<T extends { id: number }>(items: T[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

export function initDatabase(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  readJsonCollection<Product[]>('products.json', []);
  readJsonCollection<StoredUser[]>('users.json', []);
  readJsonCollection<StoredSession[]>('sessions.json', []);
  readJsonCollection<StoredCartItem[]>('cart.json', []);
  readJsonCollection<StoredWishlistItem[]>('wishlist.json', []);
  readJsonCollection<StoredOrder[]>('orders.json', []);
  readJsonCollection<StoredNewsletterSubscriber[]>('newsletter.json', []);
  readJsonCollection<CustomInquiry[]>('inquiries.json', []);
  readJsonCollection<AdminTwoFactorRecord>('admin-2fa.json', {
    enabled: false,
    secret: '',
    accountEmail: 'studio@shrescents.com',
  });
}

export function getAllProducts(filters?: {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  bestsellerOnly?: boolean;
  customizableOnly?: boolean;
  sort?: string;
  includeInactive?: boolean;
}): Product[] {
  let list = readJsonCollection<Product[]>('products.json', []);

  if (!filters?.includeInactive) {
    list = list.filter((p) => p.active);
  }

  if (filters?.category && filters.category !== 'all') {
    if (filters.category === 'bestsellers') {
      list = list.filter((p) => p.isBestseller);
    } else if (filters.category === 'custom') {
      list = list.filter((p) => p.isCustomizable);
    } else {
      list = list.filter((p) => p.category === filters.category);
    }
  }

  if (filters?.bestsellerOnly) {
    list = list.filter((p) => p.isBestseller);
  }

  if (filters?.customizableOnly) {
    list = list.filter((p) => p.isCustomizable);
  }

  if (filters?.inStockOnly) {
    list = list.filter((p) => p.stock > 0);
  }

  if (typeof filters?.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
    list = list.filter((p) => p.priceInr >= filters.minPrice!);
  }

  if (typeof filters?.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
    list = list.filter((p) => p.priceInr <= filters.maxPrice!);
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.scentOrFlavorProfile.toLowerCase().includes(q) ||
        p.moodTags.some((m) => m.toLowerCase().includes(q))
    );
  }

  if (filters?.sort === 'price-asc') {
    list.sort((a, b) => a.priceInr - b.priceInr);
  } else if (filters?.sort === 'price-desc') {
    list.sort((a, b) => b.priceInr - a.priceInr);
  } else if (filters?.sort === 'newest') {
    list.sort((a, b) => b.id - a.id);
  } else {
    list.sort((a, b) => {
      if (a.isBestseller !== b.isBestseller) return a.isBestseller ? -1 : 1;
      return a.id - b.id;
    });
  }

  return list;
}

export function getProductBySlugOrId(slugOrId: string | number): Product | null {
  const list = readJsonCollection<Product[]>('products.json', []);
  if (typeof slugOrId === 'number' || /^\d+$/.test(String(slugOrId))) {
    const numId = Number(slugOrId);
    return list.find((p) => p.id === numId) || null;
  }
  return list.find((p) => p.slug === String(slugOrId)) || null;
}
