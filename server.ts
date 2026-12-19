import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getProjectRoot } from './server/paths.ts';
import {
  UPLOADS_DIR,
  initDatabase,
  getAllProducts,
  getProductBySlugOrId,
  readJsonCollection,
  writeJsonCollection,
  nextId,
  type StoredUser,
  type StoredSession,
  type StoredCartItem,
  type StoredWishlistItem,
  type StoredOrder,
  type StoredNewsletterSubscriber,
  type AdminTwoFactorRecord,
} from './server/db.ts';
import {
  generateTotpSecret,
  verifyTotpCode,
  buildOtpAuthUri,
  buildTotpQrDataUrl,
} from './server/totp.ts';
import {
  generateCandleRecommendations,
  askCandleConsultant,
} from './server/ai.ts';
import {
  buildProjectBundle,
  writeProjectBundleFile,
} from './server/projectExport.ts';
import type {
  User,
  CartItem,
  Order,
  OrderItemRecord,
  Product,
  CustomInquiry,
} from './src/types.ts';

const PROJECT_ROOT = getProjectRoot();
dotenv.config();
dotenv.config({ path: path.join(PROJECT_ROOT, '.env') });

initDatabase();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const eqArg = process.argv.find((a) => a.startsWith(prefix));
  return eqArg ? eqArg.slice(prefix.length) : undefined;
}

const currentFile = fileURLToPath(import.meta.url);
const isCompiledServer = path.basename(currentFile) === 'server.js';
const isExplicitDev =
  process.env.NODE_ENV === 'development' ||
  process.env.npm_lifecycle_event === 'dev';
const isProduction =
  !isExplicitDev &&
  (process.env.NODE_ENV === 'production' ||
    isCompiledServer ||
    (Boolean(process.env.K_SERVICE) &&
      !String(process.env.K_SERVICE).startsWith('ais-dev-')));

const cliPort = getArgValue('--port');
const envPort = process.env.PORT;
const effectiveRawPort =
  cliPort ??
  (!isProduction && envPort === '8080' && Boolean(process.env.K_SERVICE)
    ? '3000'
    : envPort);

const PORT: number | string = effectiveRawPort
  ? /^\d+$/.test(effectiveRawPort)
    ? Number(effectiveRawPort)
    : effectiveRawPort
  : 3000;
const HOST = getArgValue('--host') || '0.0.0.0';
const FREE_SHIPPING_THRESHOLD_INR = 1999;
const FLAT_SHIPPING_INR = 149;

app.use('/api/admin/upload-image', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '1mb' }));

const pendingTwoFactorChallenges = new Map<
  string,
  { userId: number; expiresAt: number; attempts: number }
>();

function getAdminTwoFactor(): AdminTwoFactorRecord {
  return readJsonCollection<AdminTwoFactorRecord>('admin-2fa.json', {
    enabled: false,
    secret: '',
    accountEmail: 'studio@shrescents.com',
  });
}

function saveAdminTwoFactor(record: AdminTwoFactorRecord): void {
  writeJsonCollection('admin-2fa.json', record);
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('..')) return false;
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function detectImageExtension(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createSessionToken(userId: number): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString();
  const sessions = readJsonCollection<StoredSession[]>('sessions.json', []);
  sessions.push({
    token,
    userId,
    expiresAt,
    createdAt: new Date().toISOString(),
  });
  writeJsonCollection('sessions.json', sessions);
  return token;
}

function toPublicUser(u: StoredUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone,
    address: u.address,
    city: u.city,
    pincode: u.pincode,
  };
}

interface AuthenticatedRequest extends Request {
  user?: User;
  authToken?: string;
}

function attachUser(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const sessions = readJsonCollection<StoredSession[]>('sessions.json', []);
      const session = sessions.find((s) => s.token === token);
      if (session && new Date(session.expiresAt).getTime() > Date.now()) {
        const users = readJsonCollection<StoredUser[]>('users.json', []);
        const found = users.find((u) => u.id === session.userId);
        if (found) {
          req.user = toPublicUser(found);
          req.authToken = token;
        }
      }
    }
  }
  next();
}

app.use(attachUser);

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Studio admin authorization required.' });
    return;
  }
  next();
}

function getCartSessionKey(req: AuthenticatedRequest): string {
  if (req.user) {
    return `user:${req.user.id}`;
  }
  const headerKey = String(req.headers['x-cart-session'] || '').trim();
  if (headerKey && /^[a-zA-Z0-9_-]{8,80}$/.test(headerKey)) {
    return `guest:${headerKey}`;
  }
  return 'guest:default';
}

function getHydratedCart(sessionKey: string): CartItem[] {
  const cartRows = readJsonCollection<StoredCartItem[]>('cart.json', []).filter(
    (c) => c.sessionKey === sessionKey
  );
  const products = readJsonCollection<Product[]>('products.json', []);

  const hydrated: CartItem[] = [];
  for (const row of cartRows) {
    const product = products.find((p) => p.id === row.productId);
    if (!product) continue;
    hydrated.push({
      id: row.id,
      productId: row.productId,
      slug: product.slug,
      name: product.name,
      category: product.category,
      image: product.images[0] || '',
      variantLabel: row.variantLabel,
      quantity: row.quantity,
      unitPriceInr: row.unitPriceInr,
      customLabelText: row.customLabelText,
      customNote: row.customNote,
      maxStock: product.stock,
    });
  }
  return hydrated;
}

function toPublicOrder(ord: StoredOrder): Order {
  const { userId: _u, sessionKey: _s, ...rest } = ord;
  return rest;
}

// Health & Store Config
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'shre-candle-studio', storage: 'json' });
});

app.get('/api/config', (_req, res) => {
  const config = readJsonCollection<Record<string, unknown>>(
    'store-config.json',
    {}
  );
  res.json({ config });
});

app.get('/api/export-project', (_req, res) => {
  const bundle = buildProjectBundle();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="shre-candle-studio-project.json"'
  );
  res.send(JSON.stringify(bundle, null, 2) + '\n');
});

// Products Catalog
app.get('/api/products', (req, res) => {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    inStock,
    bestseller,
    customizable,
    sort,
  } = req.query;

  const products = getAllProducts({
    category: typeof category === 'string' ? category : undefined,
    search: typeof search === 'string' ? search : undefined,
    minPrice:
      typeof minPrice === 'string' && minPrice ? Number(minPrice) : undefined,
    maxPrice:
      typeof maxPrice === 'string' && maxPrice ? Number(maxPrice) : undefined,
    inStockOnly: inStock === 'true',
    bestsellerOnly: bestseller === 'true',
    customizableOnly: customizable === 'true',
    sort: typeof sort === 'string' ? sort : undefined,
  });

  res.json({ products });
});

app.get('/api/products/:slugOrId', (req, res) => {
  const product = getProductBySlugOrId(String(req.params.slugOrId));
  if (!product) {
    res.status(404).json({ error: 'Candle not found.' });
    return;
  }
  res.json({ product });
});

// Customer Auth
app.post('/api/auth/register', (req: AuthenticatedRequest, res) => {
  const { name, email, password, phone } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    phone?: string;
  };

  if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
    res.status(400).json({
      error: 'Name, valid email, and password (min 6 characters) are required.',
    });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const users = readJsonCollection<StoredUser[]>('users.json', []);
  if (users.some((u) => u.email === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const newUser: StoredUser = {
    id: nextId(users),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: 'customer',
    phone: (phone || '').trim(),
    address: '',
    city: '',
    pincode: '',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeJsonCollection('users.json', users);

  const guestHeader = String(req.headers['x-cart-session'] || '').trim();
  if (guestHeader && /^[a-zA-Z0-9_-]{8,80}$/.test(guestHeader)) {
    const cart = readJsonCollection<StoredCartItem[]>('cart.json', []);
    let changed = false;
    for (const item of cart) {
      if (item.sessionKey === `guest:${guestHeader}`) {
        item.sessionKey = `user:${newUser.id}`;
        changed = true;
      }
    }
    if (changed) writeJsonCollection('cart.json', cart);
  }

  const token = createSessionToken(newUser.id);
  res.status(201).json({ token, user: toPublicUser(newUser) });
});

app.post('/api/auth/login', (req: AuthenticatedRequest, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email?.trim() || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const users = readJsonCollection<StoredUser[]>('users.json', []);
  const found = users.find((u) => u.email === normalizedEmail);

  if (!found || !verifyPassword(password, found.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const guestHeader = String(req.headers['x-cart-session'] || '').trim();
  if (guestHeader && /^[a-zA-Z0-9_-]{8,80}$/.test(guestHeader)) {
    const cart = readJsonCollection<StoredCartItem[]>('cart.json', []);
    let changed = false;
    for (const item of cart) {
      if (item.sessionKey === `guest:${guestHeader}`) {
        item.sessionKey = `user:${found.id}`;
        changed = true;
      }
    }
    if (changed) writeJsonCollection('cart.json', cart);
  }

  const token = createSessionToken(found.id);
  res.json({ token, user: toPublicUser(found) });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
  if (req.authToken) {
    const sessions = readJsonCollection<StoredSession[]>('sessions.json', []);
    const remaining = sessions.filter((s) => s.token !== req.authToken);
    writeJsonCollection('sessions.json', remaining);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user || null });
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user) return;
  const { name, phone, address, city, pincode } = req.body as Partial<User>;
  const users = readJsonCollection<StoredUser[]>('users.json', []);
  const idx = users.findIndex((u) => u.id === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  users[idx] = {
    ...users[idx],
    name: (name ?? users[idx].name).trim(),
    phone: (phone ?? users[idx].phone).trim(),
    address: (address ?? users[idx].address).trim(),
    city: (city ?? users[idx].city).trim(),
    pincode: (pincode ?? users[idx].pincode).trim(),
  };

  writeJsonCollection('users.json', users);
  res.json({ user: toPublicUser(users[idx]) });
});

// Admin Setup / Claim & Auth
app.get('/api/admin/status', (_req, res) => {
  const users = readJsonCollection<StoredUser[]>('users.json', []);
  const hasAdmin = users.some((u) => u.role === 'admin');
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const twoFa = getAdminTwoFactor();
  res.json({
    hasAdmin,
    envPasscodeConfigured: envPasscode.length > 0,
    totpEnabled: Boolean(twoFa.enabled && twoFa.secret),
  });
});

app.post('/api/admin/claim', (req, res) => {
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({
      error:
        'Studio admin passcode is managed via environment configuration. Please sign in with the configured passcode.',
    });
    return;
  }

  const users = readJsonCollection<StoredUser[]>('users.json', []);
  if (users.some((u) => u.role === 'admin')) {
    res.status(409).json({
      error: 'Studio admin access has already been claimed. Please sign in.',
    });
    return;
  }

  if (!email?.trim() || !password || password.length < 6) {
    res.status(400).json({
      error: 'Admin email and password (min 6 characters) are required.',
    });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingIdx = users.findIndex((u) => u.email === normalizedEmail);
  const passwordHash = hashPassword(password);

  let adminUser: StoredUser;
  if (existingIdx !== -1) {
    users[existingIdx] = {
      ...users[existingIdx],
      role: 'admin',
      name: (name || 'Studio Director').trim(),
      passwordHash,
    };
    adminUser = users[existingIdx];
  } else {
    adminUser = {
      id: nextId(users),
      name: (name || 'Studio Director').trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
      phone: '',
      address: '',
      city: '',
      pincode: '',
      createdAt: new Date().toISOString(),
    };
    users.push(adminUser);
  }

  writeJsonCollection('users.json', users);
  const token = createSessionToken(adminUser.id);
  res.status(201).json({ token, user: toPublicUser(adminUser) });
});

app.post('/api/admin/login', (req, res) => {
  const { email, password, totpCode, challengeToken } = req.body as {
    email?: string;
    password?: string;
    totpCode?: string;
    challengeToken?: string;
  };
  const users = readJsonCollection<StoredUser[]>('users.json', []);
  const twoFa = getAdminTwoFactor();

  // Step 2: Verify Google Authenticator code against an issued challengeToken
  if (challengeToken) {
    const challenge = pendingTwoFactorChallenges.get(challengeToken);
    if (!challenge || challenge.expiresAt < Date.now()) {
      pendingTwoFactorChallenges.delete(challengeToken);
      res.status(401).json({
        error: 'Verification session expired. Please sign in with your password again.',
      });
      return;
    }
    if (!twoFa.enabled || !twoFa.secret) {
      pendingTwoFactorChallenges.delete(challengeToken);
      res.status(400).json({ error: 'Google Authenticator is not enabled.' });
      return;
    }
    if (!totpCode?.trim()) {
      res.status(400).json({ error: 'Enter the 6-digit Google Authenticator code.' });
      return;
    }
    const check = verifyTotpCode(twoFa.secret, totpCode, twoFa.lastUsedStep);
    if (!check.valid) {
      challenge.attempts += 1;
      if (challenge.attempts >= 5) {
        pendingTwoFactorChallenges.delete(challengeToken);
        res.status(429).json({
          error: 'Too many invalid Authenticator attempts. Please sign in again.',
        });
        return;
      }
      res.status(401).json({ error: 'Invalid 6-digit Google Authenticator code.' });
      return;
    }

    pendingTwoFactorChallenges.delete(challengeToken);
    saveAdminTwoFactor({ ...twoFa, lastUsedStep: check.matchedStep });

    const adminUser = users.find((u) => u.id === challenge.userId && u.role === 'admin');
    if (!adminUser) {
      res.status(401).json({ error: 'Studio admin account not found.' });
      return;
    }
    const token = createSessionToken(adminUser.id);
    res.json({ token, user: toPublicUser(adminUser) });
    return;
  }

  // Step 1: Verify Studio Admin password / passcode
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  let authenticatedAdmin: StoredUser | null = null;

  if (envPasscode.length > 0 && password) {
    const a = Buffer.from(password);
    const b = Buffer.from(envPasscode);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      let adminUser = users.find((u) => u.role === 'admin');
      if (!adminUser) {
        adminUser = {
          id: nextId(users),
          name: 'SHRE Studio Director',
          email: 'studio@shrescents.com',
          passwordHash: hashPassword(envPasscode),
          role: 'admin',
          phone: '',
          address: '',
          city: '',
          pincode: '',
          createdAt: new Date().toISOString(),
        };
        users.push(adminUser);
        writeJsonCollection('users.json', users);
      }
      authenticatedAdmin = adminUser;
    }
  }

  if (!authenticatedAdmin) {
    if (!email?.trim() || !password) {
      res.status(400).json({
        error:
          envPasscode.length > 0
            ? 'Invalid studio admin passcode.'
            : 'Admin email and password are required.',
      });
      return;
    }

    const found = users.find(
      (u) => u.email === email.trim().toLowerCase() && u.role === 'admin'
    );
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid studio admin credentials.' });
      return;
    }
    authenticatedAdmin = found;
  }

  // Enforce Google Authenticator 2FA when linked
  if (twoFa.enabled && twoFa.secret) {
    if (totpCode?.trim()) {
      const check = verifyTotpCode(twoFa.secret, totpCode, twoFa.lastUsedStep);
      if (!check.valid) {
        res.status(401).json({ error: 'Invalid 6-digit Google Authenticator code.' });
        return;
      }
      saveAdminTwoFactor({ ...twoFa, lastUsedStep: check.matchedStep });
      const token = createSessionToken(authenticatedAdmin.id);
      res.json({ token, user: toPublicUser(authenticatedAdmin) });
      return;
    }

    const newChallenge = crypto.randomBytes(24).toString('hex');
    pendingTwoFactorChallenges.set(newChallenge, {
      userId: authenticatedAdmin.id,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });
    res.json({
      requiresTwoFactor: true,
      challengeToken: newChallenge,
    });
    return;
  }

  const token = createSessionToken(authenticatedAdmin.id);
  res.json({ token, user: toPublicUser(authenticatedAdmin) });
});

app.get('/api/admin/2fa/status', requireAdmin, (_req, res) => {
  const twoFa = getAdminTwoFactor();
  res.json({
    enabled: Boolean(twoFa.enabled && twoFa.secret),
    accountEmail: twoFa.accountEmail,
    enabledAt: twoFa.enabledAt || null,
  });
});

app.post('/api/admin/2fa/setup', requireAdmin, async (req: AuthenticatedRequest, res) => {
  const requestedLabel = (req.body as { accountEmail?: string } | undefined)?.accountEmail?.trim();
  const twoFa = getAdminTwoFactor();
  const accountLabel =
    requestedLabel || twoFa.accountEmail || req.user?.email || 'studio@shrescents.com';
  const pendingSecret = generateTotpSecret(20);
  saveAdminTwoFactor({
    ...twoFa,
    pendingSecret,
    accountEmail: accountLabel,
  });

  const otpAuthUri = buildOtpAuthUri(accountLabel, pendingSecret);
  const qrDataUrl = await buildTotpQrDataUrl(otpAuthUri);

  res.json({
    qrDataUrl,
    manualKey: pendingSecret,
    accountLabel,
  });
});

app.post('/api/admin/2fa/verify-setup', requireAdmin, (req, res) => {
  const { code } = req.body as { code?: string };
  const twoFa = getAdminTwoFactor();
  if (!twoFa.pendingSecret) {
    res.status(400).json({ error: 'Start Google Authenticator setup first.' });
    return;
  }
  if (!code?.trim()) {
    res.status(400).json({ error: 'Enter the 6-digit code shown in Google Authenticator.' });
    return;
  }

  const check = verifyTotpCode(twoFa.pendingSecret, code);
  if (!check.valid) {
    res.status(400).json({ error: 'Code did not match. Check your device clock and try again.' });
    return;
  }

  const enabledAt = new Date().toISOString();
  saveAdminTwoFactor({
    enabled: true,
    secret: twoFa.pendingSecret,
    accountEmail: twoFa.accountEmail,
    lastUsedStep: check.matchedStep,
    enabledAt,
  });

  res.json({
    enabled: true,
    accountEmail: twoFa.accountEmail,
    enabledAt,
  });
});

app.post('/api/admin/2fa/disable', requireAdmin, (req, res) => {
  const { code } = req.body as { code?: string };
  const twoFa = getAdminTwoFactor();
  if (!twoFa.enabled || !twoFa.secret) {
    res.json({ enabled: false });
    return;
  }
  if (!code?.trim()) {
    res.status(400).json({
      error: 'Enter your current 6-digit Google Authenticator code to unlink 2FA.',
    });
    return;
  }
  const check = verifyTotpCode(twoFa.secret, code, twoFa.lastUsedStep);
  if (!check.valid) {
    res.status(401).json({ error: 'Invalid 6-digit Google Authenticator code.' });
    return;
  }

  saveAdminTwoFactor({
    enabled: false,
    secret: '',
    accountEmail: twoFa.accountEmail,
  });
  res.json({ enabled: false });
});

// Cart Routes
app.get('/api/cart', (req: AuthenticatedRequest, res) => {
  const sessionKey = getCartSessionKey(req);
  res.json({ items: getHydratedCart(sessionKey) });
});

app.post('/api/cart', (req: AuthenticatedRequest, res) => {
  const sessionKey = getCartSessionKey(req);
  const { productId, variantLabel, quantity, customLabelText, customNote } =
    req.body as {
      productId?: number;
      variantLabel?: string;
      quantity?: number;
      customLabelText?: string;
      customNote?: string;
    };

  if (!productId) {
    res.status(400).json({ error: 'Product ID is required.' });
    return;
  }

  const product = getProductBySlugOrId(productId);
  if (!product || !product.active) {
    res.status(404).json({ error: 'Product is not available.' });
    return;
  }

  const qty = Math.max(1, Math.min(20, Number(quantity || 1)));
  const selectedVariant =
    product.variants.find((v) => v.label === variantLabel) ||
    product.variants[0];

  if (!selectedVariant || selectedVariant.stock < qty || product.stock < qty) {
    res.status(400).json({ error: 'Requested quantity exceeds available stock.' });
    return;
  }

  const cleanLabel = (customLabelText || '').trim().slice(0, 60);
  const cleanNote = (customNote || '').trim().slice(0, 240);

  const cart = readJsonCollection<StoredCartItem[]>('cart.json', []);
  const existingIdx = cart.findIndex(
    (c) =>
      c.sessionKey === sessionKey &&
      c.productId === product.id &&
      c.variantLabel === selectedVariant.label &&
      c.customLabelText === cleanLabel &&
      c.customNote === cleanNote
  );

  if (existingIdx !== -1) {
    cart[existingIdx].quantity = Math.min(
      selectedVariant.stock,
      cart[existingIdx].quantity + qty
    );
  } else {
    cart.push({
      id: nextId(cart),
      sessionKey,
      productId: product.id,
      variantLabel: selectedVariant.label,
      quantity: qty,
      unitPriceInr: selectedVariant.priceInr,
      customLabelText: cleanLabel,
      customNote: cleanNote,
      createdAt: new Date().toISOString(),
    });
  }

  writeJsonCollection('cart.json', cart);
  res.status(201).json({ items: getHydratedCart(sessionKey) });
});

app.patch('/api/cart/:id', (req: AuthenticatedRequest, res) => {
  const sessionKey = getCartSessionKey(req);
  const itemId = Number(req.params.id);
  const { quantity } = req.body as { quantity?: number };

  const cart = readJsonCollection<StoredCartItem[]>('cart.json', []);
  const idx = cart.findIndex(
    (c) => c.id === itemId && c.sessionKey === sessionKey
  );

  if (idx === -1) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }

  const qty = Number(quantity || 0);
  if (qty <= 0) {
    cart.splice(idx, 1);
  } else {
    const product = getProductBySlugOrId(cart[idx].productId);
    cart[idx].quantity = product
      ? Math.min(qty, Math.max(1, product.stock))
      : qty;
  }

  writeJsonCollection('cart.json', cart);
  res.json({ items: getHydratedCart(sessionKey) });
});

app.delete('/api/cart/:id', (req: AuthenticatedRequest, res) => {
  const sessionKey = getCartSessionKey(req);
  const itemId = Number(req.params.id);
  const cart = readJsonCollection<StoredCartItem[]>('cart.json', []).filter(
    (c) => !(c.id === itemId && c.sessionKey === sessionKey)
  );
  writeJsonCollection('cart.json', cart);
  res.json({ items: getHydratedCart(sessionKey) });
});

// Wishlist Routes
app.get('/api/wishlist', (req: AuthenticatedRequest, res) => {
  const ownerKey = getCartSessionKey(req);
  const wishlist = readJsonCollection<StoredWishlistItem[]>(
    'wishlist.json',
    []
  ).filter((w) => w.ownerKey === ownerKey);
  res.json({ productIds: wishlist.map((w) => w.productId) });
});

app.post('/api/wishlist/toggle', (req: AuthenticatedRequest, res) => {
  const ownerKey = getCartSessionKey(req);
  const { productId } = req.body as { productId?: number };
  if (!productId) {
    res.status(400).json({ error: 'Product ID is required.' });
    return;
  }

  const wishlist = readJsonCollection<StoredWishlistItem[]>('wishlist.json', []);
  const idx = wishlist.findIndex(
    (w) => w.ownerKey === ownerKey && w.productId === productId
  );

  if (idx !== -1) {
    wishlist.splice(idx, 1);
  } else {
    wishlist.push({
      id: nextId(wishlist),
      ownerKey,
      productId,
      createdAt: new Date().toISOString(),
    });
  }

  writeJsonCollection('wishlist.json', wishlist);
  res.json({
    productIds: wishlist
      .filter((w) => w.ownerKey === ownerKey)
      .map((w) => w.productId),
  });
});

// Orders & Checkout
app.post('/api/orders', (req: AuthenticatedRequest, res) => {
  const sessionKey = getCartSessionKey(req);
  const {
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    city,
    state,
    pincode,
    paymentMethod,
    giftMessage,
  } = req.body as {
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    shippingAddress?: string;
    city?: string;
    state?: string;
    pincode?: string;
    paymentMethod?: 'UPI' | 'Card' | 'COD';
    giftMessage?: string;
  };

  if (
    !customerName?.trim() ||
    !customerEmail?.trim() ||
    !customerPhone?.trim() ||
    !shippingAddress?.trim() ||
    !city?.trim() ||
    !state?.trim() ||
    !pincode?.trim()
  ) {
    res
      .status(400)
      .json({ error: 'All shipping and contact fields are required.' });
    return;
  }

  if (!/^\d{6}$/.test(pincode.trim())) {
    res
      .status(400)
      .json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
    return;
  }

  const cartItems = getHydratedCart(sessionKey);
  if (cartItems.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  const method: 'UPI' | 'Card' | 'COD' =
    paymentMethod === 'Card' || paymentMethod === 'COD' ? paymentMethod : 'UPI';

  const products = readJsonCollection<Product[]>('products.json', []);
  let subtotal = 0;
  const orderItems: OrderItemRecord[] = [];
  let itemIdCounter = 1;

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.active || product.stock < item.quantity) {
      res
        .status(400)
        .json({ error: `Insufficient stock for ${item.name}.` });
      return;
    }

    const variant =
      product.variants.find((v) => v.label === item.variantLabel) ||
      product.variants[0];
    const authoritativePrice = variant ? variant.priceInr : product.priceInr;
    subtotal += authoritativePrice * item.quantity;

    product.stock -= item.quantity;
    if (variant) {
      variant.stock = Math.max(0, variant.stock - item.quantity);
    }

    orderItems.push({
      id: itemIdCounter++,
      productId: product.id,
      productName: product.name,
      category: product.category,
      variantLabel: item.variantLabel,
      quantity: item.quantity,
      unitPriceInr: authoritativePrice,
      customLabelText: item.customLabelText,
      customNote: item.customNote,
    });
  }

  const shippingInr =
    subtotal >= FREE_SHIPPING_THRESHOLD_INR ? 0 : FLAT_SHIPPING_INR;
  const totalInr = subtotal + shippingInr;
  const orderNumber = `SHR-${Math.floor(1000 + Math.random() * 9000)}-${Date.now()
    .toString()
    .slice(-3)}`;

  const orders = readJsonCollection<StoredOrder[]>('orders.json', []);
  const newOrder: StoredOrder = {
    id: nextId(orders),
    orderNumber,
    userId: req.user?.id ?? null,
    sessionKey,
    customerName: customerName.trim(),
    customerEmail: customerEmail.trim().toLowerCase(),
    customerPhone: customerPhone.trim(),
    shippingAddress: shippingAddress.trim(),
    city: city.trim(),
    state: state.trim(),
    pincode: pincode.trim(),
    paymentMethod: method,
    paymentStatus: method === 'COD' ? 'Pay on Delivery' : 'Paid',
    orderStatus: 'Confirmed',
    subtotalInr: subtotal,
    shippingInr,
    totalInr,
    giftMessage: (giftMessage || '').trim(),
    createdAt: new Date().toISOString(),
    items: orderItems,
  };

  orders.unshift(newOrder);
  writeJsonCollection('products.json', products);
  writeJsonCollection('orders.json', orders);

  const remainingCart = readJsonCollection<StoredCartItem[]>(
    'cart.json',
    []
  ).filter((c) => c.sessionKey !== sessionKey);
  writeJsonCollection('cart.json', remainingCart);

  res.status(201).json({ order: toPublicOrder(newOrder) });
});

app.get('/api/orders', (req: AuthenticatedRequest, res) => {
  const { orderNumber, email } = req.query;
  const orders = readJsonCollection<StoredOrder[]>('orders.json', []);

  if (typeof orderNumber === 'string' && typeof email === 'string') {
    const matched = orders.filter(
      (o) =>
        o.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase() &&
        o.customerEmail.toLowerCase() === email.trim().toLowerCase()
    );
    res.json({ orders: matched.map(toPublicOrder) });
    return;
  }

  if (req.user) {
    const matched = orders.filter(
      (o) =>
        o.userId === req.user!.id ||
        o.customerEmail.toLowerCase() === req.user!.email.toLowerCase()
    );
    res.json({ orders: matched.map(toPublicOrder) });
    return;
  }

  const sessionKey = getCartSessionKey(req);
  const matched = orders.filter((o) => o.sessionKey === sessionKey);
  res.json({ orders: matched.map(toPublicOrder) });
});

// Newsletter & Custom Gifting Inquiries
app.post('/api/newsletter', (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const normalized = email.trim().toLowerCase();
  const list = readJsonCollection<StoredNewsletterSubscriber[]>(
    'newsletter.json',
    []
  );
  if (!list.some((s) => s.email === normalized)) {
    list.push({
      id: nextId(list),
      email: normalized,
      createdAt: new Date().toISOString(),
    });
    writeJsonCollection('newsletter.json', list);
  }

  res.status(201).json({
    ok: true,
    message:
      'Welcome to the SHRE’ Studio Journal. You will hear from us on small-batch releases.',
  });
});

app.post('/api/custom-inquiries', (req, res) => {
  const { name, email, phone, eventType, candleCategory, quantity, notes } =
    req.body as {
      name?: string;
      email?: string;
      phone?: string;
      eventType?: string;
      candleCategory?: string;
      quantity?: number;
      notes?: string;
    };

  if (!name?.trim() || !email?.trim() || !phone?.trim() || !eventType?.trim()) {
    res
      .status(400)
      .json({ error: 'Please complete your contact and event details.' });
    return;
  }

  const inquiries = readJsonCollection<CustomInquiry[]>('inquiries.json', []);
  inquiries.unshift({
    id: nextId(inquiries),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    eventType: eventType.trim(),
    candleCategory: (candleCategory || 'Both Edible & Scented').trim(),
    quantity: Math.max(1, Number(quantity || 10)),
    notes: (notes || '').trim(),
    status: 'New',
    createdAt: new Date().toISOString(),
  });
  writeJsonCollection('inquiries.json', inquiries);

  res.status(201).json({
    ok: true,
    message:
      'Your bespoke candle brief has been received. Our concierge will respond within 24 hours.',
  });
});

// AI Candle Consultant Routes
app.post('/api/consultant/recommend', async (req, res) => {
  try {
    const catalog = getAllProducts();
    const result = await generateCandleRecommendations(req.body, catalog);
    const enrichedMatches = result.matches
      .map((m) => ({
        ...m,
        product: catalog.find((p) => p.id === m.productId),
      }))
      .filter((m) => Boolean(m.product));

    res.json({
      ...result,
      matches: enrichedMatches,
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Unable to reach the Candle Consultant right now.',
    });
  }
});

app.post('/api/consultant/chat', async (req, res) => {
  const { question } = req.body as { question?: string };
  if (!question?.trim()) {
    res.status(400).json({ error: 'Please enter a question for our consultant.' });
    return;
  }
  try {
    const catalog = getAllProducts();
    const response = await askCandleConsultant(question.trim(), catalog);
    const suggestedProducts = response.suggestedProductIds
      .map((id) => catalog.find((p) => p.id === id))
      .filter(Boolean);
    res.json({
      reply: response.reply,
      suggestedProducts,
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Unable to reach the Candle Consultant right now.',
    });
  }
});

// Admin Studio Management Routes
app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  const { dataUrl, dataBase64 } = req.body as {
    dataUrl?: string;
    dataBase64?: string;
  };

  let rawBase64 = (dataBase64 || '').trim();
  if (!rawBase64 && dataUrl) {
    const match = /^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl.trim()
    );
    if (!match) {
      res.status(400).json({
        error: 'Please upload a valid JPG, PNG, or WebP image file.',
      });
      return;
    }
    rawBase64 = match[1];
  }

  if (!rawBase64) {
    res.status(400).json({ error: 'Image file data is required.' });
    return;
  }

  const buf = Buffer.from(rawBase64, 'base64');
  if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
    res.status(400).json({
      error: 'Image must be non-empty and under 5 MB.',
    });
    return;
  }

  const detected = detectImageExtension(buf);
  if (!detected) {
    res.status(400).json({
      error: 'Unsupported image format. Please use JPG, PNG, or WebP.',
    });
    return;
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeFileName = `candle-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload destination.' });
    return;
  }

  fs.writeFileSync(targetPath, buf);
  res.status(201).json({ url: `/uploads/${safeFileName}` });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const products = getAllProducts({ includeInactive: true });
  res.json({ products });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    name,
    subtitle,
    category,
    priceInr,
    description,
    scentOrFlavorProfile,
    stock,
    isBestseller,
    isCustomizable,
    images,
  } = req.body as {
    name?: string;
    subtitle?: string;
    category?: 'edible' | 'scented' | 'gift';
    priceInr?: number;
    description?: string;
    scentOrFlavorProfile?: string;
    stock?: number;
    isBestseller?: boolean;
    isCustomizable?: boolean;
    images?: string[];
  };

  if (!name?.trim() || !category || !priceInr) {
    res
      .status(400)
      .json({ error: 'Product name, category, and INR price are required.' });
    return;
  }

  const products = readJsonCollection<Product[]>('products.json', []);
  const slug =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const defaultImage =
    category === 'edible'
      ? '/src/assets/images/collection_edible_candles_1795845613555.jpg'
      : category === 'gift'
      ? '/src/assets/images/collection_gift_coffret_1795845614223.jpg'
      : '/src/assets/images/collection_scented_candles_1795845613672.jpg';

  const validImages = Array.isArray(images)
    ? images.filter((u) => typeof u === 'string' && isSafeImageUrl(u)).slice(0, 6)
    : [];

  const details: Product['details'] =
    category === 'edible'
      ? {
          kind: 'edible',
          flavorProfile: scentOrFlavorProfile || 'Artisanal Dessert Butter',
          ingredients: [
            'Cultured Dairy Butter',
            'Organic Cocoa Butter',
            'Edible Almond Wick',
          ],
          allergens: ['Contains Dairy and Tree Nuts'],
          shelfLife: '14 days refrigerated',
          servingGuide:
            'Light for 6 minutes, blow out, and enjoy warm with toasted bread.',
          wickType: 'Food-Safe Roasted Almond Wick',
          dietaryNotes: 'Vegetarian · Eggless',
        }
      : category === 'gift'
      ? {
          kind: 'gift',
          includedItems: [
            'Curated SHRE’ Candles',
            'Printed Care Stationery',
            'Cotton Ribbon Box',
          ],
          boxDimensions: '26 cm × 18 cm × 10 cm',
          occasions: ['Celebration', 'Gifting'],
          careGuide: 'Refer to individual vessel cards for care.',
        }
      : {
          kind: 'scented',
          fragranceFamily: scentOrFlavorProfile || 'Botanical Studio Blend',
          topNotes: ['Warm Botanicals'],
          heartNotes: ['Artisanal Accord'],
          baseNotes: ['Natural Woods'],
          burnTime: '45 hours',
          waxBlend: 'Soy & Beeswax Blend',
          vesselMaterial: 'Matte Ceramic',
          safetyNotice: 'Decorative home fragrance product. Not for consumption.',
        };

  const newProduct: Product = {
    id: nextId(products),
    slug,
    name: name.trim(),
    subtitle: (subtitle || 'Small-batch studio release').trim(),
    category,
    isBestseller: Boolean(isBestseller),
    isCustomizable: Boolean(isCustomizable),
    priceInr: Number(priceInr),
    compareAtInr: null,
    description: (
      description || 'Hand-crafted in small batches at the SHRE’ studio.'
    ).trim(),
    scentOrFlavorProfile: (scentOrFlavorProfile || 'Warm & balanced').trim(),
    moodTags: ['Small-Batch Release'],
    variants: [
      {
        label: 'Standard Edition',
        weight: category === 'edible' ? '160g' : '220g',
        priceInr: Number(priceInr),
        stock: Number(stock ?? 15),
      },
    ],
    details,
    images: validImages.length > 0 ? validImages : [defaultImage],
    stock: Number(stock ?? 15),
    active: true,
  };

  products.push(newProduct);
  writeJsonCollection('products.json', products);
  res.status(201).json({ product: newProduct });
});

app.patch('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const products = readJsonCollection<Product[]>('products.json', []);
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const { priceInr, stock, active, isBestseller, images } = req.body as {
    priceInr?: number;
    stock?: number;
    active?: boolean;
    isBestseller?: boolean;
    images?: string[];
  };

  const existing = products[idx];
  const newPrice =
    typeof priceInr === 'number' && priceInr > 0 ? priceInr : existing.priceInr;
  const newStock =
    typeof stock === 'number' && stock >= 0 ? stock : existing.stock;

  let nextImages = existing.images;
  if (Array.isArray(images)) {
    const cleaned = images
      .filter((u) => typeof u === 'string' && isSafeImageUrl(u))
      .slice(0, 6);
    if (cleaned.length > 0) {
      nextImages = cleaned;
    }
  }

  products[idx] = {
    ...existing,
    priceInr: newPrice,
    stock: newStock,
    active: typeof active === 'boolean' ? active : existing.active,
    isBestseller:
      typeof isBestseller === 'boolean' ? isBestseller : existing.isBestseller,
    images: nextImages,
    variants: existing.variants.map((v, vIdx) =>
      vIdx === 0 ? { ...v, priceInr: newPrice, stock: newStock } : v
    ),
  };

  writeJsonCollection('products.json', products);
  res.json({ product: products[idx] });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = readJsonCollection<StoredOrder[]>('orders.json', []);
  res.json({ orders: orders.map(toPublicOrder) });
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const { orderStatus } = req.body as { orderStatus?: Order['orderStatus'] };
  const allowed = ['Confirmed', 'Hand-Pouring', 'Dispatched', 'Delivered'];
  if (!orderStatus || !allowed.includes(orderStatus)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const orders = readJsonCollection<StoredOrder[]>('orders.json', []);
  const idx = orders.findIndex((o) => o.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  orders[idx].orderStatus = orderStatus;
  writeJsonCollection('orders.json', orders);
  res.json({ order: toPublicOrder(orders[idx]) });
});

app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
  const inquiries = readJsonCollection<CustomInquiry[]>('inquiries.json', []);
  res.json({ inquiries });
});

async function startServer() {
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '30d',
      index: false,
    })
  );

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(PROJECT_ROOT, 'dist');
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '30d',
        immutable: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res
          .status(404)
          .send('Production build not found. Run "npm run build" first.');
      }
    });
  }

  const onListening = () => {
    console.log(
      `SHRE' Candle Studio server running on ${
        typeof PORT === 'string' ? PORT : `http://localhost:${PORT}`
      } (${isProduction ? 'production' : 'development'}, JSON persistence)`
    );
    setImmediate(() => {
      try {
        writeProjectBundleFile();
      } catch (err) {
        console.warn('Skipping static project bundle write:', err);
      }
    });
  };

  if (typeof PORT === 'string') {
    httpServer.listen(PORT, onListening);
  } else {
    httpServer.listen(PORT, HOST, onListening);
  }
}

startServer();
