import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { getSafeDisplayImageUrl } from '../utils/format.ts';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  categoria?: 'doce' | 'salgado';
  compact?: boolean;
  className?: string;
}

export function ProductImage({
  src,
  alt,
  categoria = 'doce',
  compact = false,
  className = '',
}: ProductImageProps) {
  const safeSrc = getSafeDisplayImageUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showFallback = !safeSrc || failedSrc === safeSrc;

  if (showFallback) {
    if (compact) {
      return (
        <div
          className={`flex items-center justify-center bg-[#F3EFEA] text-[#3B1F2B] select-none ${className}`}
          role="img"
          aria-label={alt}
        >
          <UtensilsCrossed className="w-4 h-4" aria-hidden="true" />
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F3EFEA] text-[#5C4B51] select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-full bg-white/80 border border-zinc-200 flex items-center justify-center mb-2.5">
          <UtensilsCrossed className="w-5 h-5 text-[#3B1F2B]" aria-hidden="true" />
        </div>
        <span className="text-xs font-medium tracking-wide text-zinc-600 px-4 text-center line-clamp-1">
          {categoria === 'doce' ? 'Confeitaria Artesanal' : 'Salgados Artesanais'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(safeSrc)}
      className={`object-cover ${className}`}
    />
  );
}
