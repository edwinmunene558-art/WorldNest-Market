import React from 'react';

interface ProductIllustrationProps {
  productId: number;
  className?: string;
}

export const ProductIllustration: React.FC<ProductIllustrationProps> = ({
  productId,
  className = 'w-28 h-28',
}) => {
  const stroke = '#101827';
  const accent = '#5B4CE8';
  const soft = '#D8D4FF';
  const teal = '#0F9F8F';
  const softTeal = '#D4F3EE';

  switch (productId) {
    case 1: // Vegetable Chopper
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="26" y="48" width="68" height="44" rx="8" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <path d="M22 48h76l-6-16H28l-6 16z" fill={soft} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="42" y1="60" x2="78" y2="60" stroke={teal} strokeWidth="2" strokeLinecap="round" />
          <line x1="42" y1="70" x2="78" y2="70" stroke={teal} strokeWidth="2" strokeLinecap="round" />
          <line x1="54" y1="54" x2="54" y2="82" stroke={teal} strokeWidth="2" strokeLinecap="round" />
          <line x1="66" y1="54" x2="66" y2="82" stroke={teal} strokeWidth="2" strokeLinecap="round" />
          <rect x="44" y="24" width="32" height="8" rx="4" fill={accent} />
        </svg>
      );
    case 2: // Kitchen Storage Set
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="42" width="34" height="52" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="22" y="34" width="38" height="8" rx="3" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="62" y="28" width="34" height="66" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="60" y="20" width="38" height="8" rx="3" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <line x1="32" y1="62" x2="50" y2="62" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="70" y1="54" x2="88" y2="54" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 3: // Oil Dispenser
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path d="M46 42h28l8 50a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6l8-50z" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="52" y="26" width="16" height="16" rx="2" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <path d="M60 26l14-10" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M42 68h36" stroke={teal} strokeWidth="2" />
          <circle cx="60" cy="80" r="5" fill={soft} stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 4: // Adjustable Phone Stand
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="44" y="22" width="34" height="58" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="50" y="28" width="22" height="44" rx="2" fill={soft} />
          <path d="M56 80l-12 16h34" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="56" cy="80" r="4" fill={accent} />
        </svg>
      );
    case 5: // Charging Cable Set
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="24" stroke={stroke} strokeWidth="3" strokeDasharray="5 3" />
          <circle cx="60" cy="60" r="16" stroke={accent} strokeWidth="2.5" />
          <rect x="30" y="24" width="14" height="18" rx="3" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <line x1="37" y1="24" x2="37" y2="18" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="76" y="76" width="14" height="18" rx="3" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <path d="M37 42v18" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 6: // Protective Phone Case
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="38" y="18" width="44" height="84" rx="10" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="44" y="24" width="32" height="72" rx="6" fill={soft} />
          <rect x="48" y="28" width="16" height="18" rx="4" fill="#FFFFFF" stroke={stroke} strokeWidth="2" />
          <circle cx="53" cy="34" r="2.5" fill={accent} />
          <circle cx="59" cy="40" r="2.5" fill={teal} />
        </svg>
      );
    case 7: // Crossbody Bag
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path d="M38 46c0-18 44-18 44 0" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="28" y="46" width="64" height="48" rx="8" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <path d="M28 54l32 16 32-16" fill={soft} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="55" y="66" width="10" height="8" rx="2" fill={accent} />
        </svg>
      );
    case 8: // Classic Sunglasses
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="20" y="46" width="34" height="26" rx="8" fill={stroke} />
          <rect x="66" y="46" width="34" height="26" rx="8" fill={stroke} />
          <path d="M54 54c4-3 8-3 12 0" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <path d="M27 53l10 12" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
          <path d="M73 53l10 12" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
        </svg>
      );
    case 9: // Fashion Watch
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="50" y="16" width="20" height="22" rx="4" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="50" y="82" width="20" height="22" rx="4" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <circle cx="60" cy="60" r="24" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <circle cx="60" cy="60" r="18" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.25" />
          <path d="M60 48v12l8 6" stroke={accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="60" cy="60" r="2.5" fill={stroke} />
        </svg>
      );
    case 10: // Facial Roller
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="56" y="46" width="8" height="52" rx="4" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <path d="M60 46V32" stroke={stroke} strokeWidth="2.5" />
          <rect x="34" y="24" width="52" height="16" rx="8" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <circle cx="60" cy="96" r="6" fill={soft} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 11: // Makeup Organiser
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="54" width="72" height="40" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="32" y="34" width="12" height="20" rx="2" fill={soft} stroke={stroke} strokeWidth="2" />
          <rect x="50" y="28" width="14" height="26" rx="2" fill={softTeal} stroke={stroke} strokeWidth="2" />
          <circle cx="80" cy="44" r="10" fill={accent} fillOpacity="0.2" stroke={stroke} strokeWidth="2" />
          <line x1="34" y1="74" x2="86" y2="74" stroke={stroke} strokeWidth="2" strokeOpacity="0.25" />
        </svg>
      );
    case 12: // Pet Grooming Brush
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="34" y="24" width="52" height="36" rx="14" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="55" y="60" width="10" height="38" rx="5" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <circle cx="48" cy="38" r="2" fill={stroke} />
          <circle cx="60" cy="38" r="2" fill={stroke} />
          <circle cx="72" cy="38" r="2" fill={stroke} />
          <circle cx="54" cy="48" r="2" fill={stroke} />
          <circle cx="66" cy="48" r="2" fill={stroke} />
        </svg>
      );
    case 13: // Interactive Pet Toy
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="26" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <path d="M36 54c12 10 36 10 48 0" stroke={teal} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M44 38c8 14 8 30 0 44" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="66" cy="66" r="4" fill={soft} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 14: // Resistance Bands
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="26" y="34" width="68" height="16" rx="8" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="26" y="54" width="68" height="16" rx="8" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <rect x="26" y="74" width="68" height="16" rx="8" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <line x1="60" y1="34" x2="60" y2="90" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 15: // Yoga Mat
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="42" width="72" height="36" rx="18" fill={softTeal} stroke={stroke} strokeWidth="2.5" />
          <circle cx="42" cy="60" r="18" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <circle cx="42" cy="60" r="7" fill={teal} />
          <line x1="72" y1="42" x2="72" y2="78" stroke={stroke} strokeWidth="2.5" />
        </svg>
      );
    case 16: // RGB LED Room Light
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="52" y="22" width="16" height="66" rx="8" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="55" y="28" width="10" height="54" rx="5" fill={accent} fillOpacity="0.6" />
          <rect x="38" y="88" width="44" height="10" rx="5" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <path d="M36 42l8 4M84 42l-8 4M34 58h8M78 58h8" stroke={teal} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 17: // Decorative Table Lamp
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path d="M34 58c0-18 12-30 26-30s26 12 26 30H34z" fill={soft} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="56" y="58" width="8" height="28" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="38" y="86" width="44" height="10" rx="5" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <line x1="60" y1="58" x2="60" y2="74" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 18: // Baby Feeding Set
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path d="M26 56h50c0 18-11 30-25 30S26 74 26 56z" fill={softTeal} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="51" cy="56" rx="25" ry="7" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <ellipse cx="90" cy="40" rx="7" ry="11" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <line x1="90" y1="51" x2="90" y2="86" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 19: // Travel Packing Cubes
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="34" width="54" height="40" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="42" y="48" width="54" height="40" rx="6" fill={soft} stroke={stroke} strokeWidth="2.5" />
          <rect x="50" y="56" width="38" height="24" rx="3" fill="#FFFFFF" stroke={accent} strokeWidth="1.8" strokeDasharray="3 3" />
        </svg>
      );
    case 20: // Car Phone Holder
    default:
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="42" y="22" width="36" height="58" rx="6" fill="#FFFFFF" stroke={stroke} strokeWidth="2.5" />
          <rect x="48" y="29" width="24" height="44" rx="2" fill={soft} />
          <path d="M36 46h6M78 46h6" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <path d="M60 80v14m-16 0h32" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
};
