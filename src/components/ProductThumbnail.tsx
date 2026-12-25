import React, { useLayoutEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ProductThumbnailProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

export const ProductThumbnail: React.FC<ProductThumbnailProps> = ({
  src,
  alt,
  size = 'sm',
  onClick,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useLayoutEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const dims =
    size === 'lg'
      ? 'w-20 h-20'
      : size === 'md'
        ? 'w-14 h-14'
        : 'w-12 h-12';

  const hasValidImg = Boolean(
    src &&
      (src.startsWith('http') ||
        src.startsWith('/') ||
        src.startsWith('./') ||
        src.startsWith('data:image/')) &&
      !failed
  );

  const inner = hasValidImg ? (
    <div className="relative w-full h-full">
      {!loaded && <div className="absolute inset-0 bg-[#EFE6DA] animate-skeleton" />}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`w-full h-full object-contain mix-blend-multiply p-1.5 transition-all duration-300 group-hover:scale-110 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  ) : (
    <div className="w-full h-full flex items-center justify-center bg-[#F4EDE3] text-[#A68E7A]">
      <ImageIcon className="w-4 h-4" aria-hidden="true" />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Quick view ${alt}`}
        className={`${dims} group shrink-0 rounded-xl border border-[#E8DEC9] bg-[#F4EDE3] overflow-hidden hover:border-[#B68B64] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6341] transition-colors cursor-pointer`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      className={`${dims} shrink-0 rounded-xl border border-[#E8DEC9] bg-[#F4EDE3] overflow-hidden`}
    >
      {inner}
    </div>
  );
};
