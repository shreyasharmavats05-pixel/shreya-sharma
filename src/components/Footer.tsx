import { useState } from 'react';
import { X } from 'lucide-react';
import type { ActiveRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: ActiveRoute, shopFilter?: string) => void;
}

type PolicyKey = 'shipping' | 'edible-care' | 'scented-safety' | 'privacy';

const POLICY_COPY: Record<PolicyKey, { title: string; body: string[] }> = {
  shipping: {
    title: 'Pan-India Shipping & Insulated Delivery',
    body: [
      'Orders above ₹1,999 qualify for complimentary shipping across India. Standard shipping below ₹1,999 is ₹149.',
      'Edible candles are dispatched in insulated chilled sleeves to protect cultured butter and couverture chocolate during transit.',
      'Small-batch orders ship within 24–48 hours from our New Delhi studio.',
    ],
  },
  'edible-care': {
    title: 'Edible Candle Storage, Allergens & Serving Guide',
    body: [
      'SHRE’ edible candles are real culinary food products—not wax. Store refrigerated upon arrival and bring to room temperature 15 minutes before serving.',
      'Our edible candles use food-safe roasted almond sliver wicks. Always check individual product allergen advisories for dairy and tree nuts.',
      'Light for 5–8 minutes to warm the butter or ganache, blow out the flame completely, and enjoy with warm bread, rusks, or berries.',
    ],
  },
  'scented-safety': {
    title: 'Scented Candle Burn Care & Non-Edible Notice',
    body: [
      'SHRE’ scented candles are strictly decorative home fragrance vessels and are never intended for consumption.',
      'Trim the cotton wick to 5mm before each burn and allow the wax pool to reach the vessel edge on the first lighting to prevent tunnelling.',
      'Never leave a burning candle unattended and place vessels on a heat-safe surface away from drafts.',
    ],
  },
  privacy: {
    title: 'Privacy & Studio Terms',
    body: [
      'Your contact details and shipping addresses are used solely to fulfill your orders at shop.shrescents.com and communicate delivery updates.',
      'Because edible candles are fresh perishable foods and personalized vessels are made to order, returns are accepted only for transit damage reported within 24 hours of delivery.',
    ],
  },
};

export function Footer({ onNavigate }: FooterProps) {
  const [openPolicy, setOpenPolicy] = useState<PolicyKey | null>(null);

  return (
    <footer className="bg-[#302820] text-[#E9DDCC] pt-16 pb-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#604A3D]/50">
          <div className="md:col-span-5 space-y-3">
            <p className="font-serif text-3xl tracking-[0.06em] text-[#FFFCF7]">
              SHRE&apos;
            </p>
            <p className="text-sm text-[#E9DDCC]/90 max-w-sm leading-relaxed">
              Your Mood. Your Taste. Your Candle. Hand-crafted edible dessert candles and botanical home fragrance vessels from India.
            </p>
            <p className="text-xs text-[#A6A58A]">
              shop.shrescents.com · shrescents.com
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6A58A] mb-3">
              Collections
            </p>
            <button
              type="button"
              onClick={() => onNavigate('shop', 'edible')}
              className="block hover:text-[#FFFCF7] cursor-pointer"
            >
              Edible Candles
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop', 'scented')}
              className="block hover:text-[#FFFCF7] cursor-pointer"
            >
              Scented Candles
            </button>
            <button
              type="button"
              onClick={() => onNavigate('shop', 'gift')}
              className="block hover:text-[#FFFCF7] cursor-pointer"
            >
              Gift Coffrets
            </button>
            <button
              type="button"
              onClick={() => onNavigate('finder')}
              className="block hover:text-[#FFFCF7] cursor-pointer"
            >
              Candle Finder
            </button>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6A58A] mb-3">
              Studio Policies
            </p>
            <button
              type="button"
              onClick={() => setOpenPolicy('shipping')}
              className="block text-left hover:text-[#FFFCF7] cursor-pointer"
            >
              Shipping &amp; Delivery
            </button>
            <button
              type="button"
              onClick={() => setOpenPolicy('edible-care')}
              className="block text-left hover:text-[#FFFCF7] cursor-pointer"
            >
              Edible Care &amp; Allergens
            </button>
            <button
              type="button"
              onClick={() => setOpenPolicy('scented-safety')}
              className="block text-left hover:text-[#FFFCF7] cursor-pointer"
            >
              Scented Burn Safety
            </button>
            <button
              type="button"
              onClick={() => setOpenPolicy('privacy')}
              className="block text-left hover:text-[#FFFCF7] cursor-pointer"
            >
              Privacy &amp; Terms
            </button>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <p className="text-xs uppercase tracking-[0.16em] text-[#A6A58A] mb-3">
              Studio Concierge
            </p>
            <p className="text-[#FFFCF7]">concierge@shrescents.com</p>
            <p className="tabular-nums">+91 11 4108 2940</p>
            <p className="text-xs text-[#E9DDCC]/80 leading-relaxed pt-1">
              Mehrauli Design District, New Delhi 110030 · India
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A6A58A]">
          <p>© {new Date().getFullYear()} SHRE&apos; Scented Candles. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/api/export-project"
              download="shre-candle-studio-project.json"
              className="text-[#E9DDCC] hover:text-[#FFFCF7] underline underline-offset-4"
            >
              Download Project JSON
            </a>
            <span aria-hidden="true">·</span>
            <span>All prices inclusive of applicable Indian GST (INR ₹)</span>
          </div>
        </div>
      </div>

      {openPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#302820]/60">
          <div className="bg-[#FFFCF7] text-[#302820] rounded-2xl border border-[#E9DDCC] max-w-lg w-full p-7 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-serif text-2xl">
                {POLICY_COPY[openPolicy].title}
              </h3>
              <button
                type="button"
                onClick={() => setOpenPolicy(null)}
                aria-label="Close policy dialog"
                className="p-1 text-[#85796E] hover:text-[#302820] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-[#604A3D] leading-relaxed">
              {POLICY_COPY[openPolicy].body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
