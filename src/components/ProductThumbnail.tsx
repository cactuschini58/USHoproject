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
  const [retryCount, setRetryCount] = useState(0);

  const resolvedSrc =
    src && retryCount > 0 ? `${src}${src.includes('?') ? '&' : '?'}r=${retryCount}` : src;

  useLayoutEffect(() => {
    setFailed(false);
    setRetryCount(0);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  const dims =
    size === 'lg'
      ? 'w-20 h-20 rounded-xl'
      : size === 'md'
        ? 'w-16 h-16 rounded-xl'
        : 'w-12 h-12 rounded-lg';

  const hasValidImg = Boolean(
    resolvedSrc &&
      (resolvedSrc.startsWith('http') ||
        resolvedSrc.startsWith('/') ||
        resolvedSrc.startsWith('./') ||
        resolvedSrc.startsWith('data:image/')) &&
      !failed
  );

  const inner = hasValidImg ? (
    <div className="relative w-full h-full">
      {!loaded && <div className="absolute inset-0 bg-[#DCDCD6] animate-flat-skeleton" />}
      <img
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (retryCount < 1) {
            setRetryCount((c) => c + 1);
          } else {
            setFailed(true);
          }
        }}
        className={`w-full h-full object-contain mix-blend-multiply p-1.5 transition-transform duration-200 group-hover:scale-108 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  ) : (
    <div className="w-full h-full flex items-center justify-center bg-[#141418] text-[#71717A]">
      <ImageIcon className="w-4 h-4" aria-hidden="true" />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Quick view ${alt}`}
        className={`${dims} group shrink-0 border border-[#2A2A32] bg-[#EFEFEB] overflow-hidden hover:border-white focus:outline-none focus-visible:ring-1 focus-visible:ring-white transition-colors cursor-pointer`}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className={`${dims} shrink-0 border border-[#2A2A32] bg-[#EFEFEB] overflow-hidden`}>
      {inner}
    </div>
  );
};
