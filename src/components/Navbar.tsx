import { useState } from 'react';
import { X, Menu, ShoppingBag } from 'lucide-react';

export type ActiveRoute =
  | 'home'
  | 'shop'
  | 'product'
  | 'finder'
  | 'checkout'
  | 'account';

interface NavbarProps {
  activeRoute: ActiveRoute;
  bagCount: number;
  onNavigate: (route: ActiveRoute, shopFilter?: string) => void;
  onOpenBag: () => void;
}

export function Navbar({
  activeRoute,
  bagCount,
  onNavigate,
  onOpenBag,
}: NavbarProps) {
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ label: string; route: ActiveRoute; filter?: string }> = [
    { label: 'Shop', route: 'shop', filter: 'all' },
    { label: 'Candle Finder', route: 'finder' },
    { label: 'Gifting', route: 'shop', filter: 'gift' },
    { label: 'Custom Orders', route: 'shop', filter: 'custom' },
    { label: 'Account', route: 'account' },
  ];

  const handleNav = (route: ActiveRoute, filter?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, filter);
  };

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#302820] text-[#F7F2EA] text-xs px-4 py-2 flex items-center justify-center relative">
          <p className="text-center pr-6 truncate">
            Complimentary shipping across India above ₹1,999 · Small-batch edible & scented candles
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#E9DDCC] hover:text-[#FFFCF7] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FFFCF7]/95 backdrop-blur-md border-b border-[#E9DDCC]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="font-serif text-2xl sm:text-[26px] font-medium tracking-[0.06em] text-[#302820] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#604A3D] rounded"
          >
            SHRE&apos;
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#604A3D]"
          >
            {navItems.map((item) => {
              const isActive = activeRoute === item.route && !item.filter;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNav(item.route, item.filter)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#302820] border-[#604A3D]'
                      : 'border-transparent hover:text-[#302820] hover:border-[#E9DDCC]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenBag}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.7} />
              <span>Bag ({bagCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-[#302820] rounded-lg border border-[#E9DDCC] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E9DDCC] bg-[#FFFCF7] px-5 py-4 flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.route, item.filter)}
                className="text-left py-2.5 text-sm font-medium text-[#302820] border-b border-[#F2E9DD] last:border-b-0"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>
    </div>
  );
}
