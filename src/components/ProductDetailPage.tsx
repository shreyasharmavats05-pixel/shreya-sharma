import { useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, Check, AlertCircle } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/api';
import { CandleImage } from './CandleImage';

interface ProductDetailPageProps {
  product: Product;
  isWishlisted: boolean;
  onBack: () => void;
  onAddToBag: (payload: {
    productId: number;
    variantLabel: string;
    quantity: number;
    customLabelText: string;
    customNote: string;
  }) => Promise<void>;
  onToggleWishlist: (productId: number) => void;
}

export function ProductDetailPage({
  product,
  isWishlisted,
  onBack,
  onAddToBag,
  onToggleWishlist,
}: ProductDetailPageProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [customLabelText, setCustomLabelText] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const selectedVariant = product.variants[selectedVariantIdx] || product.variants[0];
  const displayPrice = selectedVariant ? selectedVariant.priceInr : product.priceInr;
  const maxAvailable = Math.min(product.stock, selectedVariant?.stock ?? product.stock);
  const outOfStock = maxAvailable <= 0;

  const categoryBanner =
    product.category === 'edible'
      ? 'Edible Dessert Candle · Consumable Food Product'
      : product.category === 'gift'
      ? 'Curated Studio Gift Coffret'
      : 'Scented Home Candle · Decorative Ambience Only';

  const handleAdd = async () => {
    if (outOfStock || adding) return;
    setAdding(true);
    try {
      await onAddToBag({
        productId: product.id,
        variantLabel: selectedVariant?.label || 'Standard',
        quantity,
        customLabelText,
        customNote,
      });
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 2200);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#604A3D] hover:text-[#302820] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Collection</span>
      </button>

      {/* Contiguous Gallery + Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Multi-Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F2E9DD] border border-[#E9DDCC]">
            <CandleImage
              src={product.images[activeImageIdx] || product.images[0]}
              alt={`${product.name} view ${activeImageIdx + 1}`}
              className="w-full h-full object-cover"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                    activeImageIdx === idx
                      ? 'border-[#604A3D] ring-1 ring-[#604A3D]'
                      : 'border-[#E9DDCC] opacity-75 hover:opacity-100'
                  }`}
                >
                  <CandleImage
                    src={img}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[#85796E]">
              {categoryBanner}
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820] leading-tight">
              {product.name}
            </h1>
            <p className="mt-2 text-base text-[#604A3D]">{product.subtitle}</p>
          </div>

          <div className="flex items-baseline gap-3 tabular-nums pb-5 border-b border-[#E9DDCC]">
            <span className="text-2xl font-semibold text-[#302820]">
              {formatINR(displayPrice)}
            </span>
            {product.compareAtInr && product.compareAtInr > displayPrice && (
              <span className="text-sm text-[#85796E] line-through">
                {formatINR(product.compareAtInr)}
              </span>
            )}
            <span className="ml-auto text-xs text-[#604A3D]">
              {outOfStock
                ? 'Currently Out of Stock'
                : maxAvailable <= 5
                ? `In Stock · Only ${maxAvailable} left in batch`
                : `In Stock · Ready to dispatch`}
            </span>
          </div>

          <p className="text-sm sm:text-base text-[#302820] leading-relaxed">
            {product.description}
          </p>

          {/* Clear Edible vs Scented Advisory */}
          <div className="bg-[#F2E9DD] rounded-xl border border-[#E9DDCC] p-4 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-[#604A3D] mt-0.5 shrink-0" />
            <p className="text-xs text-[#604A3D] leading-relaxed">
              {product.category === 'edible'
                ? 'Edible Culinary Candle: Crafted with food-grade chocolate, butter, and a roasted almond wick. Light briefly, extinguish, and enjoy warm.'
                : product.category === 'scented'
                ? 'Decorative Home Fragrance: Hand-poured with soy-beeswax and botanical fragrance oils. Never intended for consumption.'
                : product.details.kind === 'gift'
                ? product.details.careGuide
                : ''}
            </p>
          </div>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2.5">
                Select Size &amp; Vessel
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {product.variants.map((variant, idx) => {
                  const active = idx === selectedVariantIdx;
                  return (
                    <button
                      key={variant.label}
                      type="button"
                      onClick={() => {
                        setSelectedVariantIdx(idx);
                        setQuantity(1);
                      }}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFFCF7] border-[#604A3D] ring-1 ring-[#604A3D]'
                          : 'bg-[#FFFCF7]/60 border-[#E9DDCC] hover:border-[#85796E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#302820]">
                          {variant.label}
                        </span>
                        <span className="text-sm font-semibold text-[#604A3D] tabular-nums">
                          {formatINR(variant.priceInr)}
                        </span>
                      </div>
                      <p className="text-xs text-[#85796E] mt-1">{variant.weight}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Personalization */}
          {product.isCustomizable && (
            <div className="bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-4 space-y-3">
              <p className="text-xs uppercase tracking-[0.15em] text-[#85796E]">
                Complimentary Personalization (Optional)
              </p>
              <input
                type="text"
                maxLength={50}
                value={customLabelText}
                onChange={(e) => setCustomLabelText(e.target.value)}
                placeholder="Custom label or monogram (e.g. 'For Meera · Nov 2026')"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
              <input
                type="text"
                maxLength={180}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Handwritten gift card message (optional)"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>
          )}

          {/* Quantity + Primary CTA */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#E9DDCC] bg-[#FFFCF7] rounded-lg">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-3 text-[#302820] hover:bg-[#F2E9DD] rounded-l-lg cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-medium tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQuantity((q) => Math.min(Math.max(1, maxAvailable), q + 1))
                }
                className="p-3 text-[#302820] hover:bg-[#F2E9DD] rounded-r-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock || adding}
              onClick={handleAdd}
              className={`flex-1 min-w-[180px] py-3.5 px-6 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                outOfStock
                  ? 'bg-[#E9DDCC] text-[#85796E] cursor-not-allowed'
                  : 'bg-[#604A3D] text-[#FFFCF7] hover:bg-[#302820]'
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag</span>
                </>
              ) : outOfStock ? (
                <span>Out of Stock</span>
              ) : adding ? (
                <span>Adding...</span>
              ) : (
                <span>Add to Bag · {formatINR(displayPrice * quantity)}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="p-3.5 rounded-lg border border-[#E9DDCC] bg-[#FFFCF7] text-[#604A3D] hover:border-[#604A3D] cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${isWishlisted ? 'fill-[#604A3D]' : ''}`}
                strokeWidth={1.6}
              />
            </button>
          </div>

          {/* Detailed Specifications */}
          <div className="pt-6 border-t border-[#E9DDCC] space-y-5">
            {product.details.kind === 'scented' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-4">
                  <div>
                    <p className="text-xs text-[#85796E]">First Impression</p>
                    <p className="text-sm font-medium text-[#302820] mt-1">
                      {product.details.topNotes.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#85796E]">Heart of the Room</p>
                    <p className="text-sm font-medium text-[#302820] mt-1">
                      {product.details.heartNotes.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#85796E]">Lingering Warmth</p>
                    <p className="text-sm font-medium text-[#302820] mt-1">
                      {product.details.baseNotes.join(', ')}
                    </p>
                  </div>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#FFFCF7] p-3.5 rounded-lg border border-[#E9DDCC]">
                    <dt className="text-xs text-[#85796E]">Burn Time</dt>
                    <dd className="text-[#302820] mt-0.5">{product.details.burnTime}</dd>
                  </div>
                  <div className="bg-[#FFFCF7] p-3.5 rounded-lg border border-[#E9DDCC]">
                    <dt className="text-xs text-[#85796E]">Wax &amp; Wick</dt>
                    <dd className="text-[#302820] mt-0.5">{product.details.waxBlend}</dd>
                  </div>
                </dl>
              </>
            )}

            {product.details.kind === 'edible' && (
              <div className="space-y-4">
                <div className="bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-4">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#85796E]">
                    How to Serve &amp; Enjoy
                  </p>
                  <p className="mt-1.5 text-sm text-[#302820] leading-relaxed">
                    {product.details.servingGuide}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="bg-[#FFFCF7] p-4 rounded-xl border border-[#E9DDCC]">
                    <p className="text-xs text-[#85796E]">Culinary Ingredients</p>
                    <ul className="mt-1.5 space-y-1 text-[#302820] text-xs leading-relaxed">
                      {product.details.ingredients.map((ing) => (
                        <li key={ing}>· {ing}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-[#FFFCF7] p-4 rounded-xl border border-[#E9DDCC] space-y-2.5">
                    <div>
                      <p className="text-xs text-[#85796E]">Edible Wick</p>
                      <p className="text-xs text-[#302820] mt-0.5">
                        {product.details.wickType}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#85796E]">Shelf Life &amp; Allergens</p>
                      <p className="text-xs text-[#302820] mt-0.5">
                        {product.details.shelfLife}. {product.details.allergens.join(' ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {product.details.kind === 'gift' && (
              <div className="bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-5 space-y-3">
                <p className="text-xs uppercase tracking-[0.14em] text-[#85796E]">
                  Inside This Coffret
                </p>
                <ul className="space-y-1.5 text-sm text-[#302820]">
                  {product.details.includedItems.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
                <p className="text-xs text-[#85796E] pt-2 border-t border-[#F2E9DD]">
                  Dimensions: {product.details.boxDimensions} · Ideal for{' '}
                  {product.details.occasions.join(', ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
