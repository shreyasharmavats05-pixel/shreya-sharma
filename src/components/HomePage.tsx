import { useState, type FormEvent } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { Product } from '../types';
import { api } from '../lib/api';
import { CandleImage } from './CandleImage';
import { ProductCard } from './ProductCard';
import type { ActiveRoute } from './Navbar';

interface HomePageProps {
  products: Product[];
  wishlistIds: number[];
  onNavigate: (route: ActiveRoute, shopFilter?: string) => void;
  onSelectProduct: (product: Product) => void;
  onAddToBag: (product: Product) => void;
  onToggleWishlist: (productId: number) => void;
}

export function HomePage({
  products,
  wishlistIds,
  onNavigate,
  onSelectProduct,
  onAddToBag,
  onToggleWishlist,
}: HomePageProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'idle' | 'loading' | 'success' | 'error';
    message?: string;
  }>({ type: 'idle' });

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 3);

  const handleNewsletterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterStatus({ type: 'loading' });
    try {
      const res = await api.subscribeNewsletter(newsletterEmail.trim());
      setNewsletterStatus({ type: 'success', message: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        message: err instanceof Error ? err.message : 'Subscription failed.',
      });
    }
  };

  return (
    <div className="bg-[#F7F2EA] text-[#302820]">
      {/* 1. Editorial Split Hero */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 pb-16 lg:pt-12 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#85796E] mb-4">
              SHRE&apos; Studio · Hand-Poured in India
            </p>
            <h1 className="font-serif text-[42px] sm:text-[54px] lg:text-[60px] leading-[1.06] font-normal text-[#302820] max-w-xl">
              Find the Candle That Feels Like You.
            </h1>
            <p className="mt-6 text-base sm:text-lg leading-relaxed text-[#604A3D] max-w-lg">
              Discover candles made around your mood, taste and preferences.
            </p>
            <p className="mt-3 text-sm text-[#85796E] italic font-serif text-[19px]">
              Your Mood. Your Taste. Your Candle.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('finder')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Find My Perfect Candle</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('shop', 'all')}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-medium bg-[#FFFCF7] text-[#302820] border border-[#E9DDCC] rounded-lg hover:border-[#604A3D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Collections
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E9DDCC] grid grid-cols-3 gap-6 text-xs text-[#85796E]">
              <div>
                <p className="font-serif text-lg text-[#302820]">Two Worlds</p>
                <p className="mt-0.5">Edible Dessert &amp; Home Scented</p>
              </div>
              <div>
                <p className="font-serif text-lg text-[#302820]">Plain Language</p>
                <p className="mt-0.5">Guided around mood, zero jargon</p>
              </div>
              <div>
                <p className="font-serif text-lg text-[#302820]">Pan-India</p>
                <p className="mt-0.5">Insulated small-batch dispatch</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[340px] lg:min-h-[520px] rounded-2xl overflow-hidden bg-[#F2E9DD] border border-[#E9DDCC]">
              <CandleImage
                src="/src/assets/images/hero_shre_atelier_1795845613377.jpg"
                alt="SHRE' Scented Candles hand-poured stoneware and amber vessels"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Two Distinct Worlds: Edible vs Scented */}
      <section className="bg-[#F2E9DD] border-y border-[#E9DDCC] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
              Two Distinct Craft Disciplines
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820]">
              Edible Dessert Candles &amp; Decorative Scented Candles
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#604A3D] leading-relaxed">
              At SHRE&apos;, edible and scented creations live in separate kitchens and studios. Each product clearly marks whether it is crafted to be savoured at the table or lit purely for home ambience.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#E9DDCC]">
                <CandleImage
                  src="/src/assets/images/collection_edible_candles_1795845613555.jpg"
                  alt="Artisanal chocolate and vanilla edible dessert candle served with sourdough"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                  Food Product · Made to Be Consumed
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-3xl text-[#302820]">
                  Edible Candles
                </h3>
                <p className="mt-3 text-sm text-[#604A3D] leading-relaxed flex-1">
                  Sculpted from single-origin Belgian couverture chocolate, cultured grass-fed butter, Kashmiri saffron, and toasted almond sliver wicks. Light for 6–8 minutes and dip warm sourdough or strawberries into the molten pool.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('shop', 'edible')}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#604A3D] hover:text-[#302820] border-b border-[#604A3D] pb-0.5 cursor-pointer"
                  >
                    <span>Shop Edible Candles</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#E9DDCC]">
                <CandleImage
                  src="/src/assets/images/collection_scented_candles_1795845613672.jpg"
                  alt="Minimalist matte cream stoneware scented soy candle with cedar and cardamom"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-7 flex flex-col flex-1">
                <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                  Decorative Fragrance · Home Ambience Only
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-3xl text-[#302820]">
                  Scented Candles
                </h3>
                <p className="mt-3 text-sm text-[#604A3D] leading-relaxed flex-1">
                  Poured in small batches using clean soy-beeswax blends, phthalate-free botanical oils, and reusable stoneware or amber glass vessels. Designed strictly to scent your space and never intended for consumption.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => onNavigate('shop', 'scented')}
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#604A3D] hover:text-[#302820] border-b border-[#604A3D] pb-0.5 cursor-pointer"
                  >
                    <span>Shop Scented Candles</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Bestselling Products */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
              Most Loved Across India
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820]">
              Bestselling Studio Editions
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop', 'bestsellers')}
            className="text-sm font-medium text-[#604A3D] hover:text-[#302820] border-b border-[#E9DDCC] hover:border-[#604A3D] pb-1 self-start sm:self-auto cursor-pointer"
          >
            View All Bestsellers
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {bestsellers.map((product) => (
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
      </section>

      {/* 4. How Our Candle Finder Works */}
      <section className="bg-[#FFFCF7] border-y border-[#E9DDCC] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
                Personal Candle Consultant
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820]">
                No Scent Jargon Required. Just Tell Us How You Want to Feel.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#604A3D] leading-relaxed">
                You shouldn&apos;t have to decode terms like &ldquo;chypre&rdquo; or &ldquo;labdanum&rdquo; to buy a candle you love. Answer five everyday questions and our consultant pairs you with the right edible or scented creation.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('finder')}
                className="mt-7 inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer"
              >
                <span>Start the Candle Finder</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'Choose Your Ritual',
                  body: 'Decide if you want lingering room ambience, a warm edible dessert centerpiece, or a curated gift.',
                },
                {
                  step: '02',
                  title: 'Share Everyday Tastes',
                  body: 'Pick familiar comforts—creamy vanilla, fresh rain, dark chocolate, cardamom chai, or soft woods.',
                },
                {
                  step: '03',
                  title: 'Receive Tailored Picks',
                  body: 'Get 2–3 specific SHRE’ recommendations with plain-language sensory notes and custom label ideas.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="bg-[#F7F2EA] rounded-xl border border-[#E9DDCC] p-6"
                >
                  <span className="font-serif text-2xl text-[#A6A58A]">
                    {item.step}.
                  </span>
                  <h3 className="mt-3 font-serif text-xl text-[#302820]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#604A3D] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Personalization & Gift Collection */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] overflow-hidden">
          <div className="lg:col-span-6 min-h-[300px]">
            <CandleImage
              src="/src/assets/images/collection_gift_coffret_1795845614223.jpg"
              alt="SHRE' rigid cocoa and cream gift coffret with brass wick trimmer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center">
            <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
              Gifting &amp; Custom Orders
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820]">
              Personalized Labels, Brass Tools &amp; Keepsake Coffrets
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#604A3D] leading-relaxed">
              Add a custom name or date directly on eligible vessels, compose a wax-sealed note card, or commission bespoke wedding favours and Diwali corporate hampers tailored to your guest list.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#302820]">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#604A3D] shrink-0" />
                <span>Custom vessel labels &amp; cotton-ribbon keepsake boxes</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#604A3D] shrink-0" />
                <span>Chilled insulated packaging for pan-India edible gifting</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#604A3D] shrink-0" />
                <span>Dedicated concierge for bespoke event orders (10+ pieces)</span>
              </li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('shop', 'gift')}
                className="px-6 py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer"
              >
                Explore Gift Collection
              </button>
              <button
                type="button"
                onClick={() => onNavigate('shop', 'custom')}
                className="px-6 py-3 text-sm font-medium bg-[#FFFCF7] text-[#302820] border border-[#E9DDCC] rounded-lg hover:border-[#604A3D] transition-colors cursor-pointer"
              >
                Request Custom Order
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Brand Story & Customer Testimonials */}
      <section className="bg-[#FFFCF7] border-t border-[#E9DDCC] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-[#E9DDCC]">
            <div className="lg:col-span-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
                Our Story
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#302820]">
                Quiet Luxury, Poured Slowly in New Delhi.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-[#604A3D] leading-relaxed">
              <p>
                SHRE&apos; began with a simple frustration: walking into candle boutiques and leaving overwhelmed by technical fragrance charts. We wanted buying a candle to feel like speaking with a thoughtful friend—someone who asks about your evening, your table, and the mood you want to invite in.
              </p>
              <p>
                Today, our New Delhi studio runs two dedicated ateliers: a culinary room crafting pure Belgian couverture and cultured butter edible candles, and a fragrance studio pouring clean soy-beeswax vessels with Mysore sandalwood, Indian cardamom, and wild sage.
              </p>
            </div>
          </div>

          <div className="pt-14">
            <p className="text-xs uppercase tracking-[0.2em] text-[#85796E] mb-8">
              From Our Collectors
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {[
                {
                  quote:
                    'I never know how to describe scents, so I used the Candle Finder. It recommended Aarya and Soma—both are warm and gentle without giving me a headache.',
                  name: 'Ananya Deshmukh',
                  context: 'Architect, Bengaluru · Ordered Aarya Stoneware',
                },
                {
                  quote:
                    'Lighting the Noir Velours edible candle after dinner was the highlight of our anniversary. Dipping warm sourdough into melted vanilla-chocolate butter felt effortless and memorable.',
                  name: 'Rohan & Meera Kapoor',
                  context: 'Mumbai · Ordered Tasting & Ambience Box',
                },
                {
                  quote:
                    'We commissioned 40 custom-labeled Studio Duo coffrets for a family wedding. Every box arrived intact with handwritten cotton cards and crisp cardamom aroma.',
                  name: 'Kavita Singhania',
                  context: 'Creative Producer, New Delhi · Custom Gifting',
                },
              ].map((t) => (
                <figure
                  key={t.name}
                  className="bg-[#F7F2EA] rounded-xl border border-[#E9DDCC] p-6 flex flex-col justify-between"
                >
                  <blockquote className="text-sm text-[#302820] leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-5 pt-4 border-t border-[#E9DDCC]">
                    <p className="font-serif text-lg text-[#302820]">{t.name}</p>
                    <p className="text-xs text-[#85796E] mt-0.5">{t.context}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Newsletter Subscription */}
      <section className="bg-[#F2E9DD] border-t border-[#E9DDCC] py-14">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
            The SHRE&apos; Journal
          </p>
          <h2 className="mt-2 font-serif text-3xl text-[#302820]">
            Receive Small-Batch Releases &amp; Seasonal Tasting Menus
          </h2>
          <p className="mt-2 text-sm text-[#604A3D]">
            Occasional studio notes when fresh edible flavours or seasonal scented vessels are poured.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
          >
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for newsletter"
              className="flex-1 px-4 py-3 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg text-[#302820] placeholder:text-[#85796E] focus:outline-none focus:border-[#604A3D]"
            />
            <button
              type="submit"
              disabled={newsletterStatus.type === 'loading'}
              className="px-6 py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer whitespace-nowrap"
            >
              {newsletterStatus.type === 'loading' ? 'Joining...' : 'Subscribe'}
            </button>
          </form>

          {newsletterStatus.message && (
            <p
              className={`mt-3 text-xs ${
                newsletterStatus.type === 'error'
                  ? 'text-red-800'
                  : 'text-[#604A3D]'
              }`}
            >
              {newsletterStatus.message}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
