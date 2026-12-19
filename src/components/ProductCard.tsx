import { Heart } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../lib/api';
import { CandleImage } from './CandleImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onSelect: (product: Product) => void;
  onAddToBag: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onSelect,
  onAddToBag,
  onToggleWishlist,
}: ProductCardProps) {
  const categoryLabel =
    product.category === 'edible'
      ? 'Edible · Dessert Candle'
      : product.category === 'gift'
      ? 'Gift Coffret'
      : 'Scented · Home Ambience';

  const outOfStock = product.stock <= 0;

  return (
    <article className="group flex flex-col bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-16px_rgba(48,40,32,0.18)]">
      <div className="relative aspect-[4/3] bg-[#F2E9DD] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#604A3D]"
          aria-label={`View ${product.name}`}
        >
          <CandleImage
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#FFFCF7]/90 backdrop-blur-sm flex items-center justify-center text-[#302820] border border-[#E9DDCC] hover:bg-[#FFFCF7] transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-[#604A3D] text-[#604A3D]' : 'text-[#604A3D]'
            }`}
            strokeWidth={1.6}
          />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center gap-2 text-xs tracking-wide text-[#85796E]">
          <span>{categoryLabel}</span>
          {product.isBestseller && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#604A3D] font-medium">Bestseller</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left focus-visible:outline-2 focus-visible:outline-[#604A3D] rounded"
        >
          <h3 className="font-serif text-[21px] leading-snug font-medium text-[#302820] group-hover:text-[#604A3D] transition-colors">
            {product.name}
          </h3>
          <p className="mt-1 text-sm text-[#85796E] line-clamp-2">
            {product.subtitle}
          </p>
        </button>

        <div className="mt-auto pt-3 border-t border-[#F2E9DD] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#302820]">
              {formatINR(product.priceInr)}
            </span>
            {product.compareAtInr && product.compareAtInr > product.priceInr && (
              <span className="text-xs text-[#85796E] line-through">
                {formatINR(product.compareAtInr)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToBag(product)}
            className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              outOfStock
                ? 'bg-[#E9DDCC] text-[#85796E] cursor-not-allowed'
                : 'bg-[#604A3D] text-[#FFFCF7] hover:bg-[#302820]'
            }`}
          >
            {outOfStock ? 'Sold Out' : 'Add to Bag'}
          </button>
        </div>
      </div>
    </article>
  );
}
