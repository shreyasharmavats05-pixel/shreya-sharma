import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import type { CartItem, Order, User } from '../types';
import { api, formatINR } from '../lib/api';

interface CheckoutPageProps {
  items: CartItem[];
  user: User | null;
  onBack: () => void;
  onOrderConfirmed: (order: Order) => void;
  onContinueShopping: () => void;
}

const INDIAN_STATES = [
  'Delhi',
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Gujarat',
  'Rajasthan',
  'Uttar Pradesh',
  'West Bengal',
  'Kerala',
  'Punjab',
  'Haryana',
  'Goa',
  'Other',
];

export function CheckoutPage({
  items,
  user,
  onBack,
  onOrderConfirmed,
  onContinueShopping,
}: CheckoutPageProps) {
  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    customerPhone: user?.phone || '',
    shippingAddress: user?.address || '',
    city: user?.city || '',
    state: 'Delhi',
    pincode: user?.pincode || '',
    paymentMethod: 'UPI' as 'UPI' | 'Card' | 'COD',
    giftMessage: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPriceInr * item.quantity,
    0
  );
  const shipping = subtotal >= 1999 || subtotal === 0 ? 0 : 149;
  const total = subtotal + shipping;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const { order } = await api.placeOrder(form);
      setConfirmedOrder(order);
      onOrderConfirmed(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
        <div className="bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-[#604A3D] shrink-0 mt-1" />
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#85796E]">
                Order Confirmed · SHRE&apos; Studio
              </p>
              <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-[#302820]">
                Order #{confirmedOrder.orderNumber} Confirmed — Preparing Shipment
              </h1>
              <p className="mt-2 text-sm text-[#604A3D]">
                Thank you, {confirmedOrder.customerName}. A copy of your order details has been logged for {confirmedOrder.customerEmail}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F7F2EA] rounded-xl border border-[#E9DDCC] p-5 text-sm">
            <div>
              <p className="text-xs text-[#85796E]">Delivery Address</p>
              <p className="text-[#302820] mt-1">
                {confirmedOrder.shippingAddress}
                <br />
                {confirmedOrder.city}, {confirmedOrder.state} —{' '}
                {confirmedOrder.pincode}
              </p>
              <p className="text-xs text-[#85796E] mt-1 tabular-nums">
                {confirmedOrder.customerPhone}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#85796E]">Payment &amp; Fulfillment</p>
              <p className="text-[#302820] mt-1">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </p>
              <p className="text-xs text-[#604A3D] mt-1">
                Status: {confirmedOrder.orderStatus}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-[#E9DDCC] pt-5">
            <p className="text-xs uppercase tracking-[0.16em] text-[#85796E]">
              Receipt Summary
            </p>
            {confirmedOrder.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-sm text-[#302820]"
              >
                <div>
                  <span className="font-medium">{item.productName}</span>
                  <span className="text-[#85796E]">
                    {' '}
                    · {item.variantLabel} × {item.quantity}
                  </span>
                  {item.customLabelText && (
                    <span className="block text-xs text-[#604A3D]">
                      Custom Label: &ldquo;{item.customLabelText}&rdquo;
                    </span>
                  )}
                </div>
                <span className="tabular-nums font-medium">
                  {formatINR(item.unitPriceInr * item.quantity)}
                </span>
              </div>
            ))}
            <div className="border-t border-[#F2E9DD] pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#604A3D]">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {formatINR(confirmedOrder.subtotalInr)}
                </span>
              </div>
              <div className="flex justify-between text-[#604A3D]">
                <span>Pan-India Shipping</span>
                <span className="tabular-nums">
                  {confirmedOrder.shippingInr === 0
                    ? 'Complimentary'
                    : formatINR(confirmedOrder.shippingInr)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#302820] pt-1">
                <span>Total</span>
                <span className="tabular-nums">
                  {formatINR(confirmedOrder.totalInr)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinueShopping}
            className="px-6 py-3 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] cursor-pointer"
          >
            Return to Studio
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 lg:py-16">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#604A3D] hover:text-[#302820] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Shop</span>
      </button>

      <h1 className="font-serif text-4xl text-[#302820] mb-8">
        Checkout · Pan-India Delivery
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-[#FFFCF7] rounded-2xl border border-[#E9DDCC] p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#85796E] mb-1.5">
                Recipient Full Name
              </label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) =>
                  setForm({ ...form, customerName: e.target.value })
                }
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={form.customerEmail}
                onChange={(e) =>
                  setForm({ ...form, customerEmail: e.target.value })
                }
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                Mobile Number (+91)
              </label>
              <input
                type="tel"
                required
                value={form.customerPhone}
                onChange={(e) =>
                  setForm({ ...form, customerPhone: e.target.value })
                }
                placeholder="10-digit mobile number"
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs text-[#85796E] mb-1.5">
                Street Address, Flat / Building, Landmark
              </label>
              <input
                type="text"
                required
                value={form.shippingAddress}
                onChange={(e) =>
                  setForm({ ...form, shippingAddress: e.target.value })
                }
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                City
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                State
              </label>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                6-Digit PIN Code
              </label>
              <input
                type="text"
                required
                pattern="\d{6}"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="110030"
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D] tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs text-[#85796E] mb-1.5">
                Gift Note (Optional)
              </label>
              <input
                type="text"
                value={form.giftMessage}
                onChange={(e) =>
                  setForm({ ...form, giftMessage: e.target.value })
                }
                placeholder="Printed on cream stationery"
                className="w-full px-4 py-2.5 text-sm bg-[#F7F2EA] border border-[#E9DDCC] rounded-lg focus:outline-none focus:border-[#604A3D]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E9DDCC]">
            <p className="text-xs uppercase tracking-[0.15em] text-[#85796E] mb-3">
              Payment Method
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'UPI', label: 'UPI (GPay / PhonePe)' },
                { id: 'Card', label: 'Credit / Debit Card' },
                { id: 'COD', label: 'Cash on Delivery' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      paymentMethod: pm.id as 'UPI' | 'Card' | 'COD',
                    })
                  }
                  className={`px-4 py-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                    form.paymentMethod === pm.id
                      ? 'bg-[#F2E9DD] border-[#604A3D] text-[#302820]'
                      : 'bg-[#F7F2EA] border-[#E9DDCC] text-[#604A3D]'
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
            {form.paymentMethod === 'COD' && (
              <p className="mt-2.5 text-xs text-[#604A3D]">
                Cash on Delivery is available across serviceable Indian PIN codes. Please keep {formatINR(total)} ready at delivery.
              </p>
            )}
          </div>

          {error && (
            <p className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full py-3.5 px-6 text-sm font-medium bg-[#604A3D] text-[#FFFCF7] rounded-lg hover:bg-[#302820] transition-colors cursor-pointer"
          >
            {submitting
              ? 'Confirming Order...'
              : `Place Order · ${formatINR(total)}`}
          </button>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-[#F2E9DD] rounded-2xl border border-[#E9DDCC] p-6 sm:p-7 space-y-5">
          <h2 className="font-serif text-2xl text-[#302820]">Order Summary</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-medium text-[#302820]">{item.name}</p>
                  <p className="text-xs text-[#85796E]">
                    {item.variantLabel} × {item.quantity}
                  </p>
                </div>
                <span className="font-medium text-[#302820] tabular-nums">
                  {formatINR(item.unitPriceInr * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E9DDCC] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#604A3D]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#604A3D]">
              <span>Pan-India Shipping (Free above ₹1,999)</span>
              <span className="tabular-nums">
                {shipping === 0 ? 'Complimentary' : formatINR(shipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#302820] pt-2 border-t border-[#E9DDCC]">
              <span>Total Payable</span>
              <span className="tabular-nums">{formatINR(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
