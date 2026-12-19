/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback } from 'react';
import type { Product, CartItem, User } from './types';
import { api } from './lib/api';
import { Navbar, type ActiveRoute } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { ShopPage } from './components/ShopPage';
import { ProductDetailPage } from './components/ProductDetailPage';
import { CandleFinderPage } from './components/CandleFinderPage';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import { AccountPage } from './components/AccountPage';
import { Footer } from './components/Footer';

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>('home');
  const [shopFilter, setShopFilter] = useState<string>('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const { products: fetched } = await api.getProducts();
      setProducts(fetched);
    } catch {
      // handled gracefully
    }
  }, []);

  const loadCartAndWishlist = useCallback(async () => {
    try {
      const [cartRes, wishRes] = await Promise.all([
        api.getCart(),
        api.getWishlist(),
      ]);
      setCartItems(cartRes.items);
      setWishlistIds(wishRes.productIds);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    Promise.all([loadProducts(), loadCartAndWishlist()]).finally(() =>
      setLoadingInitial(false)
    );
  }, [loadProducts, loadCartAndWishlist]);

  const navigate = (nextRoute: ActiveRoute, nextFilter?: string) => {
    if (nextFilter) {
      setShopFilter(nextFilter);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setRoute('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddToBag = async (product: Product) => {
    try {
      const defaultVariant = product.variants[0]?.label || 'Standard';
      const { items } = await api.addToCart({
        productId: product.id,
        variantLabel: defaultVariant,
        quantity: 1,
      });
      setCartItems(items);
      setBagOpen(true);
      showToast(`Added ${product.name} to your bag.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item.');
    }
  };

  const handleDetailedAddToBag = async (payload: {
    productId: number;
    variantLabel: string;
    quantity: number;
    customLabelText: string;
    customNote: string;
  }) => {
    const { items } = await api.addToCart(payload);
    setCartItems(items);
    setBagOpen(true);
  };

  const handleUpdateCartQty = async (id: number, qty: number) => {
    const { items } = await api.updateCartItem(id, qty);
    setCartItems(items);
  };

  const handleRemoveCartItem = async (id: number) => {
    const { items } = await api.removeCartItem(id);
    setCartItems(items);
  };

  const handleToggleWishlist = async (productId: number) => {
    try {
      const { productIds } = await api.toggleWishlist(productId);
      setWishlistIds(productIds);
      const savedNow = productIds.includes(productId);
      showToast(savedNow ? 'Saved to your wishlist.' : 'Removed from wishlist.');
    } catch {
      // ignore
    }
  };

  const handleAuthChange = async (nextUser: User | null) => {
    setUser(nextUser);
    await loadCartAndWishlist();
  };

  const bagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F2EA] text-[#302820]">
      <Navbar
        activeRoute={route}
        bagCount={bagCount}
        onNavigate={navigate}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {loadingInitial ? (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 text-center">
            <p className="font-serif text-2xl text-[#604A3D]">
              Preparing the SHRE&apos; Studio...
            </p>
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomePage
                products={products}
                wishlistIds={wishlistIds}
                onNavigate={navigate}
                onSelectProduct={handleSelectProduct}
                onAddToBag={handleQuickAddToBag}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {route === 'shop' && (
              <ShopPage
                products={products}
                wishlistIds={wishlistIds}
                initialFilter={shopFilter}
                onFilterChange={setShopFilter}
                onSelectProduct={handleSelectProduct}
                onAddToBag={handleQuickAddToBag}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {route === 'product' && selectedProduct && (
              <ProductDetailPage
                product={selectedProduct}
                isWishlisted={wishlistIds.includes(selectedProduct.id)}
                onBack={() => navigate('shop', shopFilter)}
                onAddToBag={handleDetailedAddToBag}
                onToggleWishlist={handleToggleWishlist}
              />
            )}

            {route === 'finder' && (
              <CandleFinderPage
                onSelectProduct={handleSelectProduct}
                onAddToBag={handleQuickAddToBag}
              />
            )}

            {route === 'checkout' && (
              <CheckoutPage
                items={cartItems}
                user={user}
                onBack={() => navigate('shop', shopFilter)}
                onOrderConfirmed={() => {
                  setCartItems([]);
                  loadProducts();
                }}
                onContinueShopping={() => navigate('home')}
              />
            )}

            {route === 'account' && (
              <AccountPage
                user={user}
                products={products}
                wishlistIds={wishlistIds}
                onAuthChange={handleAuthChange}
                onSelectProduct={handleSelectProduct}
                onAddToBag={handleQuickAddToBag}
                onToggleWishlist={handleToggleWishlist}
                onCatalogUpdated={loadProducts}
              />
            )}
          </>
        )}
      </main>

      <Footer onNavigate={navigate} />

      <CartDrawer
        open={bagOpen}
        items={cartItems}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={() => {
          setBagOpen(false);
          navigate('checkout');
        }}
        onExploreShop={() => navigate('shop', 'all')}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#302820] text-[#FFFCF7] text-xs px-4 py-3 rounded-lg shadow-lg border border-[#604A3D]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
