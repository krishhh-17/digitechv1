import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import { getOptimizedImageUrl } from '../../utils/storeUtils';

interface StudioImageProps {
  src: string;
  alt: string;
  width?: 400 | 800 | 1200;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export function StudioImage({
  src,
  alt,
  width,
  className = '',
  imgClassName = '',
  priority = false,
}: StudioImageProps) {
  const [failed, setFailed] = useState(false);
  const optimizedSrc = getOptimizedImageUrl(src, width);

  useEffect(() => {
    setFailed(false);
  }, [optimizedSrc]);

  if (failed || !optimizedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#F4F6F9] text-[#6B7280] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-8 w-8 stroke-[1.5]" aria-hidden="true" />
        <span className="line-clamp-2 px-4 text-center text-xs">{alt}</span>
      </div>
    );
  }

  return (
    <div
      className={`studio-well flex items-center justify-center overflow-hidden ${className}`}
    >
      <img
        src={optimizedSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-200 ease-out ${imgClassName}`}
      />
    </div>
  );
}
