import { X, Minus, Plus, Trash2, ArrowRight } from 'lucide-react';
import type { CartItem } from '../types';
import { formatINR } from '../lib/api';
import { CandleImage } from './CandleImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: number, qty: number) => void;
  onRemoveItem: (id: number) => void;
  onCheckout: () => void;
  onExploreShop: () => void;
}

const FREE_SHIPPING_THRESHOLD = 1999;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onExploreShop,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPriceInr * item.quantity,
    0
  );
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#302820]/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        aria-label="Shopping Bag"
        className="relative z-10 w-full max-w-md bg-[#FFFCF7] h-full flex flex-col border-l border-[#E9DDCC] shadow-2xl"
      >
        <div className="px-6 py-5 border-b border-[#E9DDCC] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-[#302820]">Your Bag</h2>
            <p className="text-xs text-[#85796E] mt-0.5 tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)} items
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="p-2 text-[#604A3D] hover:text-[#302820] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        <div className="px-6 py-3 bg-[#F2E9DD] border-b border-[#E9DDCC] text-xs text-[#604A3D]">
          {subtotal === 0
            ? 'Complimentary pan-India shipping on orders above ₹1,999.'
            : remainingForFreeShipping === 0
            ? 'Your order qualifies for complimentary pan-India shipping.'
            : `Add ${formatINR(remainingForFreeShipping)} more for complimentary pan-India shipping.`}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-serif text-2xl text-[#302820]">
                Your bag is empty
              </p>
              <p className="text-sm text-[#85796E]">
                Explore our edible dessert candles and home scented vessels.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExploreShop();
                }}
                className="px-6 py-3 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
              >
                Explore Collections
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 pb-5 border-b border-[#F2E9DD] last:border-b-0"
              >
                <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F2E9DD] border border-[#E9DDCC] shrink-0">
                  <CandleImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg text-[#302820] leading-snug truncate">
                      {item.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#85796E] hover:text-red-800 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#85796E] mt-0.5">
                    {item.variantLabel}
                  </p>
                  {item.customLabelText && (
                    <p className="text-xs text-[#604A3D] mt-1">
                      Label: &ldquo;{item.customLabelText}&rdquo;
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E9DDCC] rounded-md bg-[#F7F2EA]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                        className="p-1.5 text-[#302820] hover:bg-[#E9DDCC] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          onUpdateQty(
                            item.id,
                            Math.min(item.maxStock, item.quantity + 1)
                          )
                        }
                        className="p-1.5 text-[#302820] hover:bg-[#E9DDCC] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#302820] tabular-nums">
                      {formatINR(item.unitPriceInr * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E9DDCC] bg-[#F7F2EA] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#604A3D]">Subtotal</span>
              <span className="font-semibold text-[#302820] tabular-nums">
                {formatINR(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#85796E]">
              Shipping &amp; payment options (UPI, Card, Cash on Delivery) calculated at checkout.
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full py-3.5 px-6 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
