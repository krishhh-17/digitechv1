import { useState } from 'react';
import { Package } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function StudioImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  priority = false,
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#181C25] text-[#8C96A8] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <span className="text-xs text-center px-4 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <div
      className={`studio-well flex items-center justify-center overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-200 ease-out ${imgClassName}`}
      />
    </div>
  );
}
