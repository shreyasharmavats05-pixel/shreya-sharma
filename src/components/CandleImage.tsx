import { useState } from 'react';
import { Flame } from 'lucide-react';

interface CandleImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function CandleImage({ src, alt, className = '' }: CandleImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F2E9DD] via-[#E9DDCC] to-[#DDD0BD] text-[#604A3D] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Flame className="w-7 h-7 opacity-70 mb-2" strokeWidth={1.3} />
        <span className="font-serif text-base text-[#302820] leading-snug max-w-[18ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
