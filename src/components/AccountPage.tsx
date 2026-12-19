import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ShieldCheck,
  QrCode,
  Upload,
  X,
  Copy,
  Check,
  ImagePlus,
} from 'lucide-react';
import type { Order, Product, User, CustomInquiry } from '../types';
import { api, formatINR, setAuthToken } from '../lib/api';
import { ProductCard } from './ProductCard';
import { CandleImage } from './CandleImage';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });
}

interface AccountPageProps {
  user: User | null;
  products: Product[];
  wishlistIds: number[];
  onAuthChange: (user: User | null) => void;
  onSelectProduct: (product: Product) => void;
  onAddToBag: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
  onCatalogUpdated: () => void;
}

export function AccountPage({
  user,
  products,
  wishlistIds,
  onAuthChange,
  onSelectProduct,
  onAddToBag,
  onToggleWishlist,
  onCatalogUpdated,
}: AccountPageProps) {
  const [activeTab, setActiveTab] = useState<'customer' | 'wishlist' | 'admin'>(
    'customer'
  );
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [lookupForm, setLookupForm] = useState({ orderNumber: '', email: '' });
  const [lookupOrders, setLookupOrders] = useState<Order[] | null>(null);

  // Profile state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
    pincode: user?.pincode || '',
  });
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  // Admin state
  const [adminStatus, setAdminStatus] = useState<{
    hasAdmin: boolean;
    envPasscodeConfigured: boolean;
    totpEnabled: boolean;
  } | null>(null);
  const [adminForm, setAdminForm] = useState({
    name: 'SHRE Studio Director',
    email: 'studio@shrescents.com',
    password: '',
  });
  const [twoFactorChallengeToken, setTwoFactorChallengeToken] = useState<string | null>(
    null
  );
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFaStatus, setTwoFaStatus] = useState<{
    enabled: boolean;
    accountEmail: string;
    enabledAt: string | null;
  } | null>(null);
  const [twoFaSetup, setTwoFaSetup] = useState<{
    qrDataUrl: string;
    manualKey: string;
    accountLabel: string;
  } | null>(null);
  const [twoFaSetupCode, setTwoFaSetupCode] = useState('');
  const [twoFaDisableCode, setTwoFaDisableCode] = useState('');
  const [showDisableTwoFa, setShowDisableTwoFa] = useState(false);
  const [twoFaMessage, setTwoFaMessage] = useState<string | null>(null);
  const [twoFaError, setTwoFaError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminInquiries, setAdminInquiries] = useState<CustomInquiry[]>([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    subtitle: '',
    category: 'scented' as 'edible' | 'scented' | 'gift',
    priceInr: 1550,
    description: '',
    scentOrFlavorProfile: '',
    stock: 15,
    isBestseller: false,
    isCustomizable: true,
    images: [] as string[],
  });
  const [manualImageUrl, setManualImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingProductId, setUploadingProductId] = useState<number | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      phone: user?.phone || '',
      address: user?.address || '',
      city: user?.city || '',
      pincode: user?.pincode || '',
    });
    if (user) {
      api.getOrders().then((res) => setOrders(res.orders)).catch(() => {});
    }
    if (user?.role === 'admin') {
      loadAdminWorkspace();
    }
  }, [user]);

  useEffect(() => {
    api.getAdminStatus().then(setAdminStatus).catch(() => {});
  }, []);

  const loadAdminWorkspace = async () => {
    try {
      const [pRes, oRes, iRes, tfaRes] = await Promise.all([
        api.adminGetProducts(),
        api.adminGetOrders(),
        api.adminGetInquiries(),
        api.adminGet2FAStatus(),
      ]);
      setAdminProducts(pRes.products);
      setAdminOrders(oRes.orders);
      setAdminInquiries(iRes.inquiries);
      setTwoFaStatus(tfaRes);
    } catch {
      // handled on auth
    }
  };

  const handleCustomerAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res =
        authMode === 'login'
          ? await api.login({
              email: authForm.email,
              password: authForm.password,
            })
          : await api.register(authForm);
      setAuthToken(res.token);
      onAuthChange(res.user);
      setAuthForm({ name: '', email: '', password: '', phone: '' });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    setAuthToken(null);
    onAuthChange(null);
    setOrders([]);
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);
    try {
      const { user: updated } = await api.updateProfile(profileForm);
      onAuthChange(updated);
      setProfileMessage('Saved delivery details.');
    } catch (err) {
      setProfileMessage(
        err instanceof Error ? err.message : 'Could not update profile.'
      );
    }
  };

  const handleOrderLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupForm.orderNumber.trim() || !lookupForm.email.trim()) return;
    const res = await api.getOrders(lookupForm);
    setLookupOrders(res.orders);
  };

  const handleAdminSetupOrLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    try {
      if (twoFactorChallengeToken) {
        const res = await api.adminLogin({
          challengeToken: twoFactorChallengeToken,
          totpCode: twoFactorCode,
        });
        if (res.token && res.user) {
          setAuthToken(res.token);
          onAuthChange(res.user);
          setTwoFactorChallengeToken(null);
          setTwoFactorCode('');
          setAdminForm({ ...adminForm, password: '' });
        }
        return;
      }

      const shouldClaim =
        adminStatus && !adminStatus.hasAdmin && !adminStatus.envPasscodeConfigured;
      const res = shouldClaim
        ? await api.claimAdmin(adminForm)
        : await api.adminLogin({
            email: adminForm.email,
            password: adminForm.password,
          });

      if ('requiresTwoFactor' in res && res.requiresTwoFactor && res.challengeToken) {
        setTwoFactorChallengeToken(res.challengeToken);
        setTwoFactorCode('');
        return;
      }

      if (res.token && res.user) {
        setAuthToken(res.token);
        onAuthChange(res.user);
        setAdminStatus((prev) => ({
          hasAdmin: true,
          envPasscodeConfigured: prev?.envPasscodeConfigured ?? false,
          totpEnabled: prev?.totpEnabled ?? false,
        }));
        setAdminForm({ ...adminForm, password: '' });
      }
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Studio admin login failed.'
      );
    }
  };

  const handleStart2FASetup = async () => {
    setTwoFaError(null);
    setTwoFaMessage(null);
    try {
      const setup = await api.adminSetup2FA(
        user?.email && user.email !== 'studio@shrescents.com'
          ? user.email
          : 'shreyasharmavats05@gmail.com'
      );
      setTwoFaSetup(setup);
      setTwoFaSetupCode('');
    } catch (err) {
      setTwoFaError(
        err instanceof Error ? err.message : 'Could not start Google Authenticator setup.'
      );
    }
  };

  const handleVerify2FASetup = async (e: FormEvent) => {
    e.preventDefault();
    setTwoFaError(null);
    setTwoFaMessage(null);
    try {
      const res = await api.adminVerify2FASetup(twoFaSetupCode);
      setTwoFaStatus({
        enabled: res.enabled,
        accountEmail: res.accountEmail,
        enabledAt: res.enabledAt,
      });
      setTwoFaSetup(null);
      setTwoFaSetupCode('');
      setTwoFaMessage(
        'Google Authenticator is now linked. Future studio admin sign-ins require your 6-digit Authenticator code.'
      );
      api.getAdminStatus().then(setAdminStatus).catch(() => {});
    } catch (err) {
      setTwoFaError(
        err instanceof Error ? err.message : 'Verification failed.'
      );
    }
  };

  const handleDisable2FA = async (e: FormEvent) => {
    e.preventDefault();
    setTwoFaError(null);
    setTwoFaMessage(null);
    try {
      await api.adminDisable2FA(twoFaDisableCode);
      setTwoFaStatus((prev) =>
        prev ? { ...prev, enabled: false, enabledAt: null } : null
      );
      setShowDisableTwoFa(false);
      setTwoFaDisableCode('');
      setTwoFaMessage('Google Authenticator has been unlinked from Studio Admin.');
      api.getAdminStatus().then(setAdminStatus).catch(() => {});
    } catch (err) {
      setTwoFaError(
        err instanceof Error ? err.message : 'Could not unlink Authenticator.'
      );
    }
  };

  const handleNewProductImageFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setAdminNotice(null);
    setUploadingImage(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, 6 - newProduct.images.length)) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error('Only JPG, PNG, and WebP photos are supported.');
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 5 MB limit.`);
        }
        const dataUrl = await readFileAsDataUrl(file);
        const { url } = await api.adminUploadImage(dataUrl);
        uploadedUrls.push(url);
      }
      setNewProduct((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls].slice(0, 6),
      }));
    } catch (err) {
      setAdminNotice(
        err instanceof Error ? err.message : 'Image upload failed.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleExistingProductImageUpload = async (
    product: Product,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAdminNotice(null);
    setUploadingProductId(product.id);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Only JPG, PNG, and WebP photos are supported.');
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error(`${file.name} exceeds the 5 MB limit.`);
      }
      const dataUrl = await readFileAsDataUrl(file);
      const { url } = await api.adminUploadImage(dataUrl);
      await api.adminUpdateProduct(product.id, {
        images: [url, ...product.images.filter((img) => img !== url)].slice(0, 6),
      });
      setAdminNotice(`Updated photo for "${product.name}".`);
      await loadAdminWorkspace();
      onCatalogUpdated();
    } catch (err) {
      setAdminNotice(
        err instanceof Error ? err.message : 'Could not update product photo.'
      );
    } finally {
      setUploadingProductId(null);
    }
  };

  const handleAddManualImageUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith('/uploads/') &&
      !trimmed.startsWith('/src/assets/') &&
      !trimmed.startsWith('https://') &&
      !trimmed.startsWith('http://')
    ) {
      setAdminNotice('Image URL must start with https://, http://, or /uploads/.');
      return;
    }
    setNewProduct((prev) => ({
      ...prev,
      images: [...prev.images, trimmed].slice(0, 6),
    }));
    setManualImageUrl('');
    setAdminNotice(null);
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setAdminNotice(null);
    try {
      await api.adminCreateProduct(newProduct);
      setNewProduct({
        name: '',
        subtitle: '',
        category: 'scented',
        priceInr: 1550,
        description: '',
        scentOrFlavorProfile: '',
        stock: 15,
        isBestseller: false,
        isCustomizable: true,
        images: [],
      });
      setAdminNotice('New candle added to live catalogue.');
      await loadAdminWorkspace();
      onCatalogUpdated();
    } catch (err) {
      setAdminNotice(
        err instanceof Error ? err.message : 'Unable to add candle.'
      );
    }
  };

  const handleQuickStockAdjust = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    await api.adminUpdateProduct(product.id, { stock: nextStock });
    await loadAdminWorkspace();
    onCatalogUpdated();
  };

  const handleOrderStatusChange = async (
    orderId: number,
    orderStatus: Order['orderStatus']
  ) => {
    await api.adminUpdateOrderStatus(orderId, orderStatus);
    await loadAdminWorkspace();
  };

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
            SHRE&apos; Client &amp; Studio Portal
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#302820]">
            {user ? `Welcome, ${user.name}` : 'Account, Orders & Studio Portal'}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2 p-1 bg-[#F2E9DD] rounded-xl border border-[#E9DDCC] w-fit">
          {[
            { id: 'customer', label: 'Orders & Profile' },
            { id: 'wishlist', label: `Wishlist (${savedProducts.length})` },
            { id: 'admin', label: 'Studio Admin' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#FFFCF7] text-[#302820] shadow-sm'
                  : 'text-[#604A3D] hover:text-[#302820]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Customer Account & Orders */}
      {activeTab === 'customer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            {!user ? (
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-7 space-y-5">
                <div className="flex gap-4 border-b border-[#F2E9DD] pb-3 text-sm font-medium">
                  <button
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={`cursor-pointer ${
                      authMode === 'login'
                        ? 'text-[#302820] underline underline-offset-8'
                        : 'text-[#85796E]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={`cursor-pointer ${
                      authMode === 'register'
                        ? 'text-[#302820] underline underline-offset-8'
                        : 'text-[#85796E]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <form onSubmit={handleCustomerAuth} className="space-y-3.5">
                  {authMode === 'register' && (
                    <>
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={authForm.name}
                        onChange={(e) =>
                          setAuthForm({ ...authForm, name: e.target.value })
                        }
                        className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                      />
                      <input
                        type="tel"
                        placeholder="Mobile Number (+91)"
                        value={authForm.phone}
                        onChange={(e) =>
                          setAuthForm({ ...authForm, phone: e.target.value })
                        }
                        className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                      />
                    </>
                  )}
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={authForm.email}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, email: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Password (min 6 characters)"
                    value={authForm.password}
                    onChange={(e) =>
                      setAuthForm({ ...authForm, password: e.target.value })
                    }
                    className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  {authError && (
                    <p className="text-xs text-red-800">{authError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                  >
                    {authMode === 'login' ? 'Sign In' : 'Create SHRE’ Account'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.15em] text-[#85796E]">
                      Signed In
                    </p>
                    <p className="text-sm text-[#302820] mt-0.5">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-3.5 py-1.5 text-xs border border-[#E9DDCC] rounded-lg text-[#604A3D] hover:text-[#302820] cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-3">
                  <input
                    type="text"
                    placeholder="Name"
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <input
                    type="tel"
                    placeholder="Mobile Number"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, phone: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Default Shipping Address"
                    value={profileForm.address}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, address: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="City"
                      value={profileForm.city}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, city: e.target.value })
                      }
                      className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="PIN Code"
                      value={profileForm.pincode}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          pincode: e.target.value,
                        })
                      }
                      className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                  >
                    Save Delivery Details
                  </button>
                  {profileMessage && (
                    <p className="text-xs text-[#604A3D]">{profileMessage}</p>
                  )}
                </form>
              </div>
            )}

            {/* Track Any Order */}
            <div className="bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] p-6 space-y-3">
              <p className="text-xs uppercase tracking-[0.15em] text-[#85796E]">
                Track Order by Number
              </p>
              <form onSubmit={handleOrderLookup} className="space-y-2.5">
                <input
                  type="text"
                  required
                  placeholder="Order Number (e.g. SHR-4210-123)"
                  value={lookupForm.orderNumber}
                  onChange={(e) =>
                    setLookupForm({ ...lookupForm, orderNumber: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg"
                />
                <input
                  type="email"
                  required
                  placeholder="Order Email"
                  value={lookupForm.email}
                  onChange={(e) =>
                    setLookupForm({ ...lookupForm, email: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg cursor-pointer"
                >
                  Find Order
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-serif text-2xl text-[#302820]">
              {lookupOrders !== null ? 'Order Lookup Results' : 'Your Order History'}
            </h2>
            {(lookupOrders ?? orders).length === 0 ? (
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-8 text-sm text-[#85796E]">
                {user
                  ? 'No orders placed under this account yet.'
                  : 'Sign in or look up an order number on the left to view order status.'}
              </div>
            ) : (
              (lookupOrders ?? orders).map((ord) => (
                <div
                  key={ord.id}
                  className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F2E9DD]">
                    <div>
                      <p className="font-serif text-xl text-[#302820]">
                        Order #{ord.orderNumber}
                      </p>
                      <p className="text-xs text-[#85796E]">
                        {ord.city}, {ord.state} · {ord.paymentMethod} ({ord.paymentStatus})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-[#302820] tabular-nums">
                        {formatINR(ord.totalInr)}
                      </p>
                      <p className="text-xs text-[#604A3D] font-medium">
                        Status: {ord.orderStatus}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span className="text-[#302820]">
                          {it.productName} ({it.variantLabel}) × {it.quantity}
                        </span>
                        <span className="tabular-nums text-[#604A3D]">
                          {formatINR(it.unitPriceInr * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Wishlist */}
      {activeTab === 'wishlist' && (
        <div>
          {savedProducts.length === 0 ? (
            <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-10 text-center">
              <p className="font-serif text-2xl text-[#302820]">
                No saved candles yet
              </p>
              <p className="mt-2 text-sm text-[#85796E]">
                Tap the heart icon on any edible or scented candle to save it here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {savedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted
                  onSelect={onSelectProduct}
                  onAddToBag={onAddToBag}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Studio Admin Portal */}
      {activeTab === 'admin' && (
        <div>
          {user?.role !== 'admin' ? (
            <div className="max-w-md bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-7 space-y-4">
              <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                Studio Management
              </p>
              <h2 className="font-serif text-2xl text-[#302820]">
                {twoFactorChallengeToken
                  ? 'Google Authenticator Verification'
                  : adminStatus &&
                    !adminStatus.hasAdmin &&
                    !adminStatus.envPasscodeConfigured
                  ? 'First-Run Studio Admin Setup'
                  : 'Studio Admin Sign In'}
              </h2>
              <p className="text-xs text-[#604A3D] leading-relaxed">
                {twoFactorChallengeToken
                  ? 'Enter the 6-digit verification code from your Google Authenticator app to unlock Studio Management.'
                  : adminStatus &&
                    !adminStatus.hasAdmin &&
                    !adminStatus.envPasscodeConfigured
                  ? 'Set up the studio director credentials once to manage SHRE’ products, stock, and order fulfillment.'
                  : 'Sign in with your studio director credentials to manage inventory and customer orders.'}
              </p>
              <form onSubmit={handleAdminSetupOrLogin} className="space-y-3">
                {twoFactorChallengeToken ? (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      autoFocus
                      autoComplete="one-time-code"
                      placeholder="6-digit Authenticator Code"
                      value={twoFactorCode}
                      onChange={(e) =>
                        setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      className="w-full px-3.5 py-2.5 text-base tracking-[0.28em] text-center font-mono bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                    />
                    {adminError && (
                      <p className="text-xs text-red-800">{adminError}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                    >
                      Verify &amp; Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTwoFactorChallengeToken(null);
                        setTwoFactorCode('');
                        setAdminError(null);
                      }}
                      className="w-full py-2 text-xs text-[#604A3D] hover:text-[#302820] cursor-pointer"
                    >
                      Back to password sign-in
                    </button>
                  </>
                ) : (
                  <>
                    {adminStatus &&
                      !adminStatus.hasAdmin &&
                      !adminStatus.envPasscodeConfigured && (
                        <input
                          type="text"
                          required
                          placeholder="Director Name"
                          value={adminForm.name}
                          onChange={(e) =>
                            setAdminForm({ ...adminForm, name: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                        />
                      )}
                    {!adminStatus?.envPasscodeConfigured && (
                      <input
                        type="email"
                        required
                        placeholder="Admin Email"
                        value={adminForm.email}
                        onChange={(e) =>
                          setAdminForm({ ...adminForm, email: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                      />
                    )}
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder={
                        adminStatus?.envPasscodeConfigured
                          ? 'Studio Admin Passcode'
                          : 'Password (min 6 chars)'
                      }
                      value={adminForm.password}
                      onChange={(e) =>
                        setAdminForm({ ...adminForm, password: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                    />
                    {adminError && (
                      <p className="text-xs text-red-800">{adminError}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                    >
                      {adminStatus &&
                      !adminStatus.hasAdmin &&
                      !adminStatus.envPasscodeConfigured
                        ? 'Claim Studio Admin Access'
                        : 'Sign In to Studio'}
                    </button>
                  </>
                )}
              </form>
            </div>
          ) : (
            <div className="space-y-10">
              {/* Google Authenticator (2FA) Card */}
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#F2E9DD] border border-[#E9DDCC] flex items-center justify-center shrink-0 text-[#604A3D]">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                        Studio Security · Two-Factor Authentication
                      </p>
                      <h2 className="font-serif text-2xl text-[#302820]">
                        Google Authenticator
                      </h2>
                      <p className="text-xs text-[#604A3D] mt-1">
                        {twoFaStatus?.enabled
                          ? `Active & linked (${twoFaStatus.accountEmail}). Every Studio Admin sign-in requires a 6-digit Authenticator code.`
                          : 'Protect your Studio Admin portal by linking Google Authenticator on your phone.'}
                      </p>
                    </div>
                  </div>

                  {!twoFaStatus?.enabled && !twoFaSetup && (
                    <button
                      type="button"
                      onClick={handleStart2FASetup}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer shrink-0 w-fit"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Link Google Authenticator</span>
                    </button>
                  )}

                  {twoFaStatus?.enabled && !showDisableTwoFa && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowDisableTwoFa(true);
                        setTwoFaError(null);
                      }}
                      className="px-4 py-2 text-xs font-medium border border-[#E9DDCC] text-[#604A3D] rounded-lg hover:bg-[#F2E9DD] cursor-pointer shrink-0 w-fit"
                    >
                      Unlink Authenticator
                    </button>
                  )}
                </div>

                {twoFaSetup && (
                  <div className="mt-6 pt-6 border-t border-[#E9DDCC] grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-4 flex flex-col items-center justify-center bg-[#F7F2EA] border border-[#E9DDCC] rounded-xl p-4">
                      <img
                        src={twoFaSetup.qrDataUrl}
                        alt="Scan with Google Authenticator"
                        className="w-44 h-44 rounded-lg border border-[#E9DDCC] bg-[#FFFCF7]"
                      />
                      <p className="text-[11px] text-[#85796E] mt-2 text-center">
                        Scan in Google Authenticator app
                      </p>
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      <div>
                        <p className="text-xs font-medium text-[#302820]">
                          1. Scan the QR code or enter this setup key manually:
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <code className="px-3 py-2 text-xs font-mono bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] break-all">
                            {twoFaSetup.manualKey}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(twoFaSetup.manualKey);
                              setCopiedKey(true);
                              setTimeout(() => setCopiedKey(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-[#E9DDCC] rounded-lg hover:bg-[#F2E9DD] cursor-pointer shrink-0"
                          >
                            {copiedKey ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <form onSubmit={handleVerify2FASetup} className="space-y-3">
                        <p className="text-xs font-medium text-[#302820]">
                          2. Enter the 6-digit code shown in Google Authenticator to confirm:
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            placeholder="000000"
                            value={twoFaSetupCode}
                            onChange={(e) =>
                              setTwoFaSetupCode(
                                e.target.value.replace(/\D/g, '').slice(0, 6)
                              )
                            }
                            className="w-40 px-3.5 py-2 text-sm font-mono tracking-[0.2em] text-center bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                          >
                            Confirm &amp; Activate 2FA
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTwoFaSetup(null);
                              setTwoFaSetupCode('');
                            }}
                            className="px-3 py-2 text-xs text-[#85796E] hover:text-[#302820] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {showDisableTwoFa && (
                  <form
                    onSubmit={handleDisable2FA}
                    className="mt-5 pt-5 border-t border-[#E9DDCC] flex flex-wrap items-center gap-3"
                  >
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      placeholder="Current 6-digit code"
                      value={twoFaDisableCode}
                      onChange={(e) =>
                        setTwoFaDisableCode(
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
                      className="w-44 px-3.5 py-2 text-sm font-mono tracking-[0.15em] text-center bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-red-900 text-[#FFFCF7] rounded-lg hover:bg-red-950 cursor-pointer"
                    >
                      Confirm Unlink
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowDisableTwoFa(false);
                        setTwoFaDisableCode('');
                      }}
                      className="px-3 py-2 text-xs text-[#85796E] hover:text-[#302820] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                )}

                {twoFaError && (
                  <p className="mt-3 text-xs text-red-800">{twoFaError}</p>
                )}
                {twoFaMessage && (
                  <p className="mt-3 text-xs text-[#604A3D]">{twoFaMessage}</p>
                )}
              </div>

              {/* Add Product Form */}
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-8">
                <h2 className="font-serif text-2xl text-[#302820] mb-4">
                  Add New Studio Candle
                </h2>
                <form
                  onSubmit={handleCreateProduct}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-4"
                >
                  <input
                    type="text"
                    required
                    placeholder="Candle Name"
                    value={newProduct.name}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, name: e.target.value })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Short Subtitle"
                    value={newProduct.subtitle}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, subtitle: e.target.value })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <select
                    value={newProduct.category}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        category: e.target.value as 'edible' | 'scented' | 'gift',
                      })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  >
                    <option value="scented">Scented Candle (Home)</option>
                    <option value="edible">Edible Candle (Food)</option>
                    <option value="gift">Gift Coffret</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={100}
                    placeholder="Price (INR)"
                    value={newProduct.priceInr}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        priceInr: Number(e.target.value),
                      })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg tabular-nums"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Initial Stock"
                    value={newProduct.stock}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        stock: Number(e.target.value),
                      })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg tabular-nums"
                  />
                  <input
                    type="text"
                    placeholder="Scent or Flavour Profile"
                    value={newProduct.scentOrFlavorProfile}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        scentOrFlavorProfile: e.target.value,
                      })
                    }
                    className="px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />
                  <textarea
                    rows={2}
                    placeholder="Editorial description..."
                    value={newProduct.description}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        description: e.target.value,
                      })
                    }
                    className="sm:col-span-3 px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg"
                  />

                  {/* Product Image Uploader */}
                  <div className="sm:col-span-3 rounded-xl bg-[#F7F2EA] border border-[#E9DDCC] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#302820]">
                          Product Photos (JPG, PNG, WebP · up to 6)
                        </p>
                        <p className="text-[11px] text-[#85796E]">
                          Upload product photographs directly or paste an image URL. If left empty, a category default photo is used.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#FFFCF7] border border-[#E9DDCC] text-[#302820] rounded-lg hover:bg-[#E9DDCC]/50 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? 'Uploading...' : 'Upload Photo(s)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={uploadingImage || newProduct.images.length >= 6}
                          onChange={handleNewProductImageFiles}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        placeholder="Or paste image URL (https://... or /uploads/...)"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleAddManualImageUrl}
                        className="px-3.5 py-2 text-xs font-medium border border-[#E9DDCC] bg-[#FFFCF7] text-[#302820] rounded-lg hover:bg-[#E9DDCC]/50 cursor-pointer"
                      >
                        Add URL
                      </button>
                    </div>

                    {newProduct.images.length > 0 && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        {newProduct.images.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className="relative w-20 h-20 rounded-lg overflow-hidden border border-[#E9DDCC] bg-[#FFFCF7]"
                          >
                            <CandleImage
                              src={imgUrl}
                              alt={`Candle preview ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              aria-label="Remove uploaded photo"
                              onClick={() =>
                                setNewProduct((prev) => ({
                                  ...prev,
                                  images: prev.images.filter((_, i) => i !== idx),
                                }))
                              }
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#302820]/85 text-[#FFFCF7] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-5 text-xs text-[#302820]">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newProduct.isBestseller}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              isBestseller: e.target.checked,
                            })
                          }
                        />
                        <span>Mark Bestseller</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newProduct.isCustomizable}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              isCustomizable: e.target.checked,
                            })
                          }
                        />
                        <span>Allow Custom Label</span>
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={uploadingImage}
                      className="px-5 py-2.5 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer disabled:opacity-60"
                    >
                      Add to Catalogue
                    </button>
                  </div>
                  {adminNotice && (
                    <p className="sm:col-span-3 text-xs text-[#604A3D]">
                      {adminNotice}
                    </p>
                  )}
                </form>
              </div>

              {/* Inventory Table */}
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 overflow-x-auto">
                <h2 className="font-serif text-2xl text-[#302820] mb-4">
                  Live Inventory ({adminProducts.length})
                </h2>
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E9DDCC] text-xs text-[#85796E]">
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">Photo</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2E9DD]">
                    {adminProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-medium text-[#302820]">
                          {p.name}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E9DDCC] bg-[#F7F2EA] shrink-0">
                              <CandleImage
                                src={p.images[0]}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border border-[#E9DDCC] rounded-md text-[#604A3D] hover:bg-[#F2E9DD] cursor-pointer whitespace-nowrap">
                              <ImagePlus className="w-3 h-3" />
                              <span>
                                {uploadingProductId === p.id ? 'Saving...' : 'Upload'}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={uploadingProductId === p.id}
                                onChange={(e) =>
                                  handleExistingProductImageUpload(p, e)
                                }
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs uppercase text-[#85796E]">
                          {p.category}
                        </td>
                        <td className="py-3 pr-4 tabular-nums">
                          {formatINR(p.priceInr)}
                        </td>
                        <td className="py-3 pr-4 tabular-nums">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(p, -1)}
                              className="px-2 py-0.5 border border-[#E9DDCC] rounded text-xs cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-8 text-center">{p.stock}</span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockAdjust(p, 1)}
                              className="px-2 py-0.5 border border-[#E9DDCC] rounded text-xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Orders Management */}
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 space-y-4">
                <h2 className="font-serif text-2xl text-[#302820]">
                  Customer Orders ({adminOrders.length})
                </h2>
                {adminOrders.length === 0 ? (
                  <p className="text-sm text-[#85796E]">No orders yet.</p>
                ) : (
                  <div className="space-y-3">
                    {adminOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 bg-[#F7F2EA] rounded-xl border border-[#E9DDCC] flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-medium text-sm text-[#302820]">
                            #{ord.orderNumber} · {ord.customerName} ({ord.city})
                          </p>
                          <p className="text-xs text-[#85796E] tabular-nums">
                            {formatINR(ord.totalInr)} · {ord.paymentMethod} (
                            {ord.paymentStatus})
                          </p>
                        </div>
                        <select
                          value={ord.orderStatus}
                          onChange={(e) =>
                            handleOrderStatusChange(
                              ord.id,
                              e.target.value as Order['orderStatus']
                            )
                          }
                          className="px-3 py-1.5 text-xs bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Hand-Pouring">Hand-Pouring</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Custom Inquiries */}
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 space-y-4">
                <h2 className="font-serif text-2xl text-[#302820]">
                  Custom Order Briefs ({adminInquiries.length})
                </h2>
                {adminInquiries.length === 0 ? (
                  <p className="text-sm text-[#85796E]">
                    No bespoke event inquiries submitted yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {adminInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-4 bg-[#F7F2EA] rounded-xl border border-[#E9DDCC] text-sm"
                      >
                        <p className="font-medium text-[#302820]">
                          {inq.name} · {inq.eventType} ({inq.quantity} pcs)
                        </p>
                        <p className="text-xs text-[#85796E] mt-0.5">
                          {inq.email} · {inq.phone} · {inq.candleCategory}
                        </p>
                        {inq.notes && (
                          <p className="text-xs text-[#604A3D] mt-2">
                            {inq.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
