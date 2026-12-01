import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, CreditCard, Lock, Calendar, ShieldCheck, Sparkles } from 'lucide-react';

export default function StripeModal({ isOpen, onClose, amount, onSuccess }) {
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [txnId, setTxnId] = useState('');

  // Handle automatic spacing for Card Number
  const handleCardNumberChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 16) value = value.slice(0, 16);
    const matches = value.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(' '));
    } else {
      setCardNumber(value);
    }
  };

  // Handle automatic slashes for Expiry
  const handleExpiryChange = (e) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.slice(0, 4);
    if (value.length > 2) {
      setExpiry(`${value.slice(0, 2)}/${value.slice(2)}`);
    } else {
      setExpiry(value);
    }
  };

  const handleCvcChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    if (value.length <= 4) setCvc(value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!cardName || cardNumber.length < 19 || expiry.length < 5 || cvc.length < 3) {
      alert('Please fill out all payment details correctly.');
      return;
    }

    setIsLoading(true);

    // Simulate Stripe Gateway API communication delay
    setTimeout(() => {
      setIsLoading(false);
      setIsSuccess(true);
      const generatedTxn = `ch_3M${Math.random().toString(36).substring(2, 16).toUpperCase()}`;
      setTxnId(generatedTxn);

      // Trigger Confetti Explosion!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });
    }, 2200);
  };

  const handleFinalize = () => {
    onSuccess();
    onClose();
    // Reset state
    setCardName('');
    setCardNumber('');
    setExpiry('');
    setCvc('');
    setIsSuccess(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 transition-all text-slate-900 dark:text-slate-100">
        
        {/* Header Banner */}
        <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white px-6 py-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Stripe Sandbox</h3>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase tracking-widest font-bold">Secure Checkout Gate</p>
            </div>
          </div>
          {!isLoading && !isSuccess && (
            <button 
              onClick={onClose}
              className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {isSuccess ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-10 h-10 animate-pulse" />
              </div>
              <h4 className="text-xl font-bold text-slate-900 dark:text-white">Payment Successful</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your payment of <strong className="text-slate-900 dark:text-white">${amount}.00</strong> has been completed through the Stripe Sandbox.
              </p>
              
              <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-left space-y-2">
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Charge ID:</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{txnId}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Method:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Visa ending in {cardNumber.slice(-4)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Status:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-100 dark:border-emerald-500/20">succeeded</span>
                </div>
              </div>

              <button
                onClick={handleFinalize}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-emerald-600/20 text-xs transition duration-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Confirm Booking
              </button>
            </div>
          ) : isLoading ? (
            <div className="text-center py-12 space-y-6">
              <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">Contacting Stripe Bank Gateway</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Authenticating details and settling funds securely...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Charge details indicator */}
              <div className="bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center mb-2">
                <div>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Consultation Summary</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">MediCare+ Secure Invoice</p>
                </div>
                <span className="text-xl font-extrabold text-slate-900 dark:text-white">${amount}.00</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Cardholder Name</label>
                <input
                  type="text"
                  required
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Alice Johnson"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Card Number</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    placeholder="4242 4242 4242 4242"
                    className="w-full pl-4 pr-10 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                  />
                  <span className="absolute inset-y-0 right-3 flex items-center text-slate-400">
                    <CreditCard className="w-5 h-5" />
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">Expiration</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={expiry}
                      onChange={handleExpiryChange}
                      placeholder="MM/YY"
                      className="w-full pl-4 pr-10 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-slate-400">
                      <Calendar className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">CVC / CVV</label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={cvc}
                      onChange={handleCvcChange}
                      placeholder="***"
                      className="w-full pl-4 pr-10 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white text-sm placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                    />
                    <span className="absolute inset-y-0 right-3 flex items-center text-slate-400">
                      <Lock className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 py-1">
                <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Test Mode. You can enter any credit card information to process.</span>
              </div>

              <button
                type="submit"
                className="w-full bg-slate-900 dark:bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl shadow-lg hover:shadow-emerald-700/20 text-xs transition duration-200 cursor-pointer"
              >
                Submit Payment of ${amount}.00
              </button>
            </form>
          )}
        </div>

        {/* Footer Info */}
        <div className="bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 p-4 text-center">
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
            Payments are not charged real money. This handles mock validation of transactional state flows.
          </p>
        </div>

      </div>
    </div>
  );
}
