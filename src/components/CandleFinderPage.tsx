import { useState, type FormEvent } from 'react';
import { ArrowRight, Send, RotateCcw } from 'lucide-react';
import type { ConsultantInput, ConsultantResult, Product } from '../types';
import { api, formatINR } from '../lib/api';
import { CandleImage } from './CandleImage';

interface CandleFinderPageProps {
  onSelectProduct: (product: Product) => void;
  onAddToBag: (product: Product) => void;
}

const DEFAULT_INPUT: ConsultantInput = {
  experienceType: 'both',
  mood: 'Warm & Cozy',
  flavorOrAroma: 'Creamy Vanilla & Comforting Woods',
  occasion: 'Quiet Evening at Home',
  budgetRange: '₹1,200 – ₹2,500',
  notes: '',
};

export function CandleFinderPage({
  onSelectProduct,
  onAddToBag,
}: CandleFinderPageProps) {
  const [form, setForm] = useState<ConsultantInput>(DEFAULT_INPUT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConsultantResult | null>(null);

  // Follow-up Consultant Question
  const [question, setQuestion] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatResponse, setChatResponse] = useState<{
    reply: string;
    suggestedProducts: Product[];
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api.recommendCandles(form);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to consult right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() || chatLoading) return;
    setChatLoading(true);
    setError(null);
    try {
      const res = await api.askConsultant(question.trim());
      setChatResponse(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to answer your question right now.'
      );
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-[#85796E]">
          AI Personal Candle Consultant
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl text-[#302820]">
          Tell Us Your Mood. We&apos;ll Find Your Candle.
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#604A3D] leading-relaxed">
          Skip technical fragrance pyramids. Answer in everyday words—whether you want a calm scented room or a warm edible chocolate dessert to share—and our consultant will curate matches from our studio.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Guided Consultation Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-7 space-y-6"
        >
          <div>
            <label className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2.5">
              1. What are you looking for?
            </label>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  id: 'scented',
                  label: 'Home Ambience (Scented Candle — Non-Edible)',
                },
                {
                  id: 'edible',
                  label: 'Edible Dessert Experience (Made to Be Eaten Warm)',
                },
                {
                  id: 'both',
                  label: 'Open to Both / Curated Gift Coffret',
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      experienceType: opt.id as ConsultantInput['experienceType'],
                    })
                  }
                  className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                    form.experienceType === opt.id
                      ? 'bg-[#F2E9DD] border-[#604A3D] text-[#302820] font-medium'
                      : 'bg-[#F7F2EA] border-[#E9DDCC] text-[#604A3D] hover:border-[#85796E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2.5">
              2. How should the moment feel?
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                'Calm & Grounded',
                'Warm & Cozy',
                'Fresh & Uplifting',
                'Romantic & Indulgent',
                'Festive Hosting',
              ].map((mood) => (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setForm({ ...form, mood })}
                  className={`px-3.5 py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    form.mood === mood
                      ? 'bg-[#604A3D] text-[#FFFCF7] border-[#604A3D]'
                      : 'bg-[#F7F2EA] text-[#302820] border-[#E9DDCC] hover:border-[#604A3D]'
                  }`}
                >
                  {mood}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="aroma-select"
              className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2"
            >
              3. Everyday tastes or aromas you love
            </label>
            <select
              id="aroma-select"
              value={form.flavorOrAroma}
              onChange={(e) => setForm({ ...form, flavorOrAroma: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
            >
              <option value="Creamy Vanilla & Comforting Woods">
                Creamy vanilla, warm milk &amp; soft woods
              </option>
              <option value="Chai Spices, Cardamom & Cedar">
                Warm chai spices, cardamom &amp; dry cedar
              </option>
              <option value="Fresh Rain, Sage & Herbal Calm">
                Fresh herbs, eucalyptus &amp; clean rain
              </option>
              <option value="Dark Chocolate, Hazelnut & Espresso">
                Rich dark chocolate, caramel &amp; roasted nuts
              </option>
              <option value="Saffron, Pistachio & Floral Mithai">
                Festive saffron, pistachio &amp; soft rose
              </option>
              <option value="Very Mild / Sensitive to Strong Scents">
                Very light &amp; subtle (sensitive to strong perfumes)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="occasion-select"
                className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2"
              >
                4. Setting / Occasion
              </label>
              <select
                id="occasion-select"
                value={form.occasion}
                onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
              >
                <option value="Quiet Evening at Home">Quiet Evening at Home</option>
                <option value="Dinner Hosting / Date Night">
                  Dinner Hosting / Date Night
                </option>
                <option value="Birthday or Anniversary Gift">
                  Birthday or Anniversary Gift
                </option>
                <option value="Housewarming / Festive Gift">
                  Housewarming / Festive Gift
                </option>
                <option value="Desk & Reading Focus">Desk &amp; Reading Focus</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="budget-select"
                className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2"
              >
                5. Budget (INR)
              </label>
              <select
                id="budget-select"
                value={form.budgetRange}
                onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                className="w-full px-3 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
              >
                <option value="Under ₹1,500">Under ₹1,500</option>
                <option value="₹1,200 – ₹2,500">₹1,200 – ₹2,500</option>
                <option value="₹2,500+ (Gift Coffrets)">₹2,500+ (Gift Coffrets)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="notes-input"
              className="block text-xs uppercase tracking-[0.15em] text-[#85796E] mb-2"
            >
              Anything else we should know? (Optional)
            </label>
            <textarea
              id="notes-input"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Dislikes heavy florals, gifting to a chocolate lover in Mumbai..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg text-[#302820] placeholder:text-[#85796E] focus:outline-none focus:border-[#604A3D]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>
              {loading ? 'Consulting the SHRE’ Studio...' : 'Reveal My Candle Matches'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {error && (
            <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              {error}
            </p>
          )}
        </form>

        {/* Right: AI Consultation Results + Direct Q&A */}
        <div className="lg:col-span-7 space-y-8">
          {!result && !loading && (
            <div className="bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] p-8 sm:p-10">
              <p className="font-serif text-2xl text-[#302820]">
                Your Personal Recommendations Will Appear Here
              </p>
              <p className="mt-2 text-sm text-[#604A3D] leading-relaxed">
                Select your mood and taste on the left. We&apos;ll translate your preferences into 2–3 real candles from our live studio inventory, explain how each one feels in plain words, and highlight whether it&apos;s meant to be savoured or burned for room ambience.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-[#302820]">
                Composing your personal curation...
              </p>
              <p className="text-sm text-[#85796E]">
                Matching your mood and taste across our edible and scented collections.
              </p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-6">
              <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                      Consultant&apos;s Note
                    </p>
                    <p className="mt-2 font-serif text-2xl text-[#302820] leading-snug">
                      {result.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="p-2 text-[#85796E] hover:text-[#302820] cursor-pointer"
                    title="Reset consultation"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
                <p className="mt-3 text-xs text-[#604A3D] pt-3 border-t border-[#F2E9DD]">
                  {result.careDistinctionTip}
                </p>
              </div>

              <div className="space-y-5">
                {result.matches.map((match) => {
                  const p = match.product;
                  if (!p) return null;
                  return (
                    <div
                      key={p.id}
                      className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] overflow-hidden grid grid-cols-1 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4 bg-[#F2E9DD] min-h-[180px]">
                        <CandleImage
                          src={p.images[0]}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="sm:col-span-8 p-6 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#85796E]">
                            <span>
                              {p.category === 'edible'
                                ? 'Edible Dessert Candle'
                                : p.category === 'gift'
                                ? 'Gift Coffret'
                                : 'Scented Home Candle'}
                            </span>
                            <span className="font-semibold text-[#302820] tabular-nums">
                              {formatINR(p.priceInr)}
                            </span>
                          </div>
                          <h3 className="mt-1 font-serif text-2xl text-[#302820]">
                            {p.name}
                          </h3>
                          <p className="mt-1 text-xs font-medium text-[#604A3D]">
                            {match.matchHeadline}
                          </p>
                          <p className="mt-2.5 text-sm text-[#302820] leading-relaxed">
                            {match.whyItSuitsYou}
                          </p>
                          <p className="mt-2 text-xs text-[#85796E]">
                            Sensory feel: {match.sensoryNote}
                          </p>
                          {p.isCustomizable && (
                            <p className="mt-1.5 text-xs text-[#604A3D]">
                              Label idea: &ldquo;{match.personalizationIdea}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#F2E9DD]">
                          <button
                            type="button"
                            onClick={() => onAddToBag(p)}
                            className="px-4 py-2 text-xs font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
                          >
                            Add to Bag
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(p)}
                            className="px-4 py-2 text-xs font-medium bg-[#F7F2EA] text-[#302820] border border-[#E9DDCC] rounded-lg hover:border-[#604A3D] cursor-pointer"
                          >
                            View Full Details
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Direct Q&A Consultant */}
          <div className="bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] p-6 space-y-4">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
                Ask a Direct Question
              </p>
              <p className="mt-1 text-sm text-[#302820]">
                Curious about nut allergens in our edible candles, burn times, or gifting combinations? Ask in plain English.
              </p>
            </div>

            <form onSubmit={handleAsk} className="flex gap-2.5">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Which candle works best for a small bedroom?"
                className="flex-1 px-4 py-2.5 text-sm bg-[#FFFCF7] border border-[#E9DDCC] rounded-lg text-[#302820] focus:outline-none focus:border-[#604A3D]"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-4 py-2.5 bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{chatLoading ? 'Thinking...' : 'Ask'}</span>
              </button>
            </form>

            {chatResponse && (
              <div className="bg-[#FFFCF7] rounded-xl border border-[#E9DDCC] p-4 space-y-3">
                <p className="text-sm text-[#302820] leading-relaxed">
                  {chatResponse.reply}
                </p>
                {chatResponse.suggestedProducts.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F2E9DD]">
                    {chatResponse.suggestedProducts.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onSelectProduct(sp)}
                        className="text-xs font-medium text-[#604A3D] hover:text-[#302820] underline underline-offset-4 cursor-pointer"
                      >
                        View {sp.name} ({formatINR(sp.priceInr)})
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
