import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export type PolicyType = 'shipping' | 'returns' | null;

interface InfoModalProps {
  policy: PolicyType;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ policy, onClose }) => {
  useEffect(() => {
    if (!policy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [policy, onClose]);

  if (!policy) return null;

  const isShipping = policy === 'shipping';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isShipping ? 'Shipping policy' : 'Returns policy'}
    >
      <div
        className="fixed inset-0 bg-[#101827]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B4CE8]">
              Customer service
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#101827]">
              {isShipping ? 'Shipping Policy' : 'Returns & Refunds Policy'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close policy details"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E8F0] text-[#101827] hover:bg-[#F1F3F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5C677D]">
          {isShipping ? (
            <>
              <p>
                WorldNest Market is structured to serve international customers across
                supported regions. Actual shipping destinations, courier services, and
                transit timeframes depend on supplier location and customs clearance.
              </p>
              <p>
                Before completing an order, every submitted bag enquiry is reviewed to
                confirm live stock availability, shipping charges, local taxes, and any
                applicable import duties for your delivery country.
              </p>
            </>
          ) : (
            <>
              <p>
                Clear return windows, condition requirements, and refund methods should
                be published prior to accepting paid customer orders.
              </p>
              <p>
                When an enquiry is confirmed with a supplier, we provide full return
                eligibility terms alongside your final shipping quote and payment link.
              </p>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end border-t border-[#E5E8F0] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#101827] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
