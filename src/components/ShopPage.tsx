import { useState, useMemo, type FormEvent } from 'react';
import { Search, SlidersHorizontal, Heart } from 'lucide-react';
import type { Product } from '../types';
import { api } from '../lib/api';
import { ProductCard } from './ProductCard';

interface ShopPageProps {
  products: Product[];
  wishlistIds: number[];
  initialFilter: string;
  onFilterChange: (filter: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToBag: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

const CATEGORY_TABS = [
  { id: 'all', label: 'All Products' },
  { id: 'edible', label: 'Edible Candles' },
  { id: 'scented', label: 'Scented Candles' },
  { id: 'gift', label: 'Gift Collection' },
  { id: 'bestsellers', label: 'Bestsellers' },
  { id: 'custom', label: 'Custom Orders' },
];

export function ShopPage({
  products,
  wishlistIds,
  initialFilter,
  onFilterChange,
  onSelectProduct,
  onAddToBag,
  onToggleWishlist,
}: ShopPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priceRange, setPriceRange] = useState<'all' | 'under-1500' | '1500-2500' | 'above-2500'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'newest'>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [wishlistOnly, setWishlistOnly] = useState(false);

  // Custom Order Brief form state
  const [inquiryForm, setInquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    eventType: 'Wedding / Trousseau',
    candleCategory: 'Both Edible & Scented',
    quantity: 25,
    notes: '',
  });
  const [inquiryState, setInquiryState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    message?: string;
  }>({ status: 'idle' });

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (initialFilter === 'edible') {
      list = list.filter((p) => p.category === 'edible');
    } else if (initialFilter === 'scented') {
      list = list.filter((p) => p.category === 'scented');
    } else if (initialFilter === 'gift') {
      list = list.filter((p) => p.category === 'gift');
    } else if (initialFilter === 'bestsellers') {
      list = list.filter((p) => p.isBestseller);
    } else if (initialFilter === 'custom') {
      list = list.filter((p) => p.isCustomizable);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.scentOrFlavorProfile.toLowerCase().includes(q) ||
          p.moodTags.some((m) => m.toLowerCase().includes(q))
      );
    }

    if (priceRange === 'under-1500') {
      list = list.filter((p) => p.priceInr < 1500);
    } else if (priceRange === '1500-2500') {
      list = list.filter((p) => p.priceInr >= 1500 && p.priceInr <= 2500);
    } else if (priceRange === 'above-2500') {
      list = list.filter((p) => p.priceInr > 2500);
    }

    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0);
    }

    if (wishlistOnly) {
      list = list.filter((p) => wishlistIds.includes(p.id));
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.priceInr - b.priceInr);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.priceInr - a.priceInr);
    } else if (sortBy === 'newest') {
      list.sort((a, b) => b.id - a.id);
    }

    return list;
  }, [
    products,
    initialFilter,
    searchQuery,
    priceRange,
    inStockOnly,
    wishlistOnly,
    wishlistIds,
    sortBy,
  ]);

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setInquiryState({ status: 'submitting' });
    try {
      const res = await api.submitCustomInquiry(inquiryForm);
      setInquiryState({ status: 'success', message: res.message });
      setInquiryForm({
        name: '',
        email: '',
        phone: '',
        eventType: 'Wedding / Trousseau',
        candleCategory: 'Both Edible & Scented',
        quantity: 25,
        notes: '',
      });
    } catch (err) {
      setInquiryState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unable to send inquiry.',
      });
    }
  };

  const activeDescription =
    initialFilter === 'edible'
      ? 'Culinary dessert candles made with real couverture chocolate, cultured butter, and roasted almond wicks—meant to be lit briefly and enjoyed warm.'
      : initialFilter === 'scented'
      ? 'Decorative home fragrance candles hand-poured in stoneware and amber glass. Crafted solely for ambience and never intended for consumption.'
      : initialFilter === 'gift'
      ? 'Curated keepsake boxes pairing SHRE’ signatures with brushed brass wick tools and custom printed stationery.'
      : initialFilter === 'custom'
      ? 'Candles eligible for personalized vessel labels, custom ribbons, or bespoke bulk commissions for weddings and corporate gifting.'
      : 'Browse our complete studio collection across edible dessert candles, decorative scented candles, and curated gift coffrets.';

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
          SHRE&apos; Studio Catalogue
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-[#302820]">
          {CATEGORY_TABS.find((t) => t.id === initialFilter)?.label || 'All Products'}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#604A3D] leading-relaxed">
          {activeDescription}
        </p>
      </div>

      {/* Category Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 p-1.5 bg-[#F2E9DD] rounded-xl border border-[#E9DDCC] w-fit max-w-full">
        {CATEGORY_TABS.map((tab) => {
          const active = initialFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#FFFCF7] text-[#302820] shadow-sm'
                  : 'text-[#604A3D] hover:text-[#302820]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-6 bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#85796E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by mood, flavour, sandalwood, chocolate..."
            aria-label="Search candles"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] placeholder:text-[#85796E] focus:outline-none focus:border-[#604A3D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#85796E]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <select
              aria-label="Filter by INR price"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
              className="px-3 py-2 bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
            >
              <option value="all">All Prices (INR)</option>
              <option value="under-1500">Under ₹1,500</option>
              <option value="1500-2500">₹1,500 – ₹2,500</option>
              <option value="above-2500">Above ₹2,500</option>
            </select>
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest Batch</option>
          </select>

          <button
            type="button"
            onClick={() => setInStockOnly((v) => !v)}
            className={`px-3 py-2 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              inStockOnly
                ? 'bg-[#604A3D] text-[#FFFCF7] border-[#604A3D]'
                : 'bg-[#F7F2EA] text-[#302820] border-[#E9DDCC]'
            }`}
          >
            In Stock Only
          </button>

          <button
            type="button"
            onClick={() => setWishlistOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              wishlistOnly
                ? 'bg-[#604A3D] text-[#FFFCF7] border-[#604A3D]'
                : 'bg-[#F7F2EA] text-[#302820] border-[#E9DDCC]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Saved ({wishlistIds.length})</span>
          </button>
        </div>
      </div>

      {/* Product Grid */}
      <div className="mt-8">
        {filteredProducts.length === 0 ? (
          <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-12 text-center">
            <h3 className="font-serif text-2xl text-[#302820]">
              No matching candles found
            </h3>
            <p className="mt-2 text-sm text-[#85796E]">
              Try clearing a price filter or exploring all collections.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPriceRange('all');
                setInStockOnly(false);
                setWishlistOnly(false);
                onFilterChange('all');
              }}
              className="mt-5 px-5 py-2.5 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                onSelect={onSelectProduct}
                onAddToBag={onAddToBag}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bespoke / Custom Orders Section */}
      {initialFilter === 'custom' && (
        <section className="mt-16 bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] p-8 sm:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
                Bespoke Studio Commissions
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#302820]">
                Request Custom Labels &amp; Event Favours
              </h2>
              <p className="mt-3 text-sm text-[#604A3D] leading-relaxed">
                Planning wedding hampers, festive Diwali gifting, or corporate client boxes? Share your quantity and timeline—our studio team prepares custom vessel typography, ribbon colours, and curated edible or scented pairings.
              </p>
            </div>

            <form
              onSubmit={handleInquirySubmit}
              className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                placeholder="Your Full Name"
                value={inquiryForm.name}
                onChange={(e) =>
                  setInquiryForm({ ...inquiryForm, name: e.target.value })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={inquiryForm.email}
                onChange={(e) =>
                  setInquiryForm({ ...inquiryForm, email: e.target.value })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
              <input
                type="tel"
                required
                placeholder="Phone / WhatsApp (+91)"
                value={inquiryForm.phone}
                onChange={(e) =>
                  setInquiryForm({ ...inquiryForm, phone: e.target.value })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
              <select
                value={inquiryForm.eventType}
                onChange={(e) =>
                  setInquiryForm({ ...inquiryForm, eventType: e.target.value })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              >
                <option value="Wedding / Trousseau">Wedding / Trousseau</option>
                <option value="Corporate Gifting">Corporate Gifting</option>
                <option value="Diwali / Festive Hamper">Diwali / Festive Hamper</option>
                <option value="Private Dinner / Birthday">Private Dinner / Birthday</option>
              </select>
              <select
                value={inquiryForm.candleCategory}
                onChange={(e) =>
                  setInquiryForm({
                    ...inquiryForm,
                    candleCategory: e.target.value,
                  })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              >
                <option value="Both Edible & Scented">Both Edible &amp; Scented</option>
                <option value="Scented Candles Only">Scented Candles Only</option>
                <option value="Edible Dessert Candles Only">
                  Edible Dessert Candles Only
                </option>
              </select>
              <input
                type="number"
                min={5}
                required
                placeholder="Estimated Quantity"
                value={inquiryForm.quantity}
                onChange={(e) =>
                  setInquiryForm({
                    ...inquiryForm,
                    quantity: Number(e.target.value),
                  })
                }
                className="px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D] tabular-nums"
              />
              <textarea
                rows={3}
                placeholder="Tell us about your custom label text, preferred flavours/scents, or delivery city..."
                value={inquiryForm.notes}
                onChange={(e) =>
                  setInquiryForm({ ...inquiryForm, notes: e.target.value })
                }
                className="sm:col-span-2 px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={inquiryState.status === 'submitting'}
                  className="px-6 py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer"
                >
                  {inquiryState.status === 'submitting'
                    ? 'Sending Brief...'
                    : 'Submit Custom Inquiry'}
                </button>
                {inquiryState.message && (
                  <p
                    className={`text-xs ${
                      inquiryState.status === 'error'
                        ? 'text-red-800'
                        : 'text-[#604A3D]'
                    }`}
                  >
                    {inquiryState.message}
                  </p>
                )}
              </div>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
