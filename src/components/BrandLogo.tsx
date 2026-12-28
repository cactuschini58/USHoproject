import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showMonogram?: boolean;
  className?: string;
  onMonogramPress?: () => void;
}

/**
 * Brutalist luxury archive wordmark:
 * Sharp square acid-volt / bone-white monogram paired with condensed Oswald "USHOP" mark.
 * Preserves data-brand-glyph="u" / "u-char" and onMonogramPress for the 5-tap access trigger.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showMonogram = true,
  className = '',
  onMonogramPress,
}) => {
  const handleGlyphClick = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (!onMonogramPress) return;
    event.stopPropagation();
    onMonogramPress();
  };

  const monogramDims =
    size === 'sm' ? 'w-7 h-7 rounded-lg' : size === 'lg' ? 'w-10 h-10 rounded-xl' : 'w-8 h-8 rounded-lg';

  const titleClasses =
    size === 'sm'
      ? 'text-[18px] leading-none tracking-[-0.02em]'
      : size === 'lg'
        ? 'text-[26px] leading-none tracking-[-0.02em]'
        : 'text-[20px] leading-none tracking-[-0.02em]';

  const subClasses =
    size === 'sm'
      ? 'text-[8px] tracking-[0.24em]'
      : size === 'lg'
        ? 'text-[10px] tracking-[0.28em]'
        : 'text-[8.5px] tracking-[0.26em]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      {showMonogram && (
        <span
          data-brand-glyph="u"
          onClick={handleGlyphClick}
          className={`${monogramDims} relative inline-flex items-center justify-center shrink-0 bg-white text-black border border-white transition-colors duration-150 group-hover:bg-[#E4E4E7] group-hover:border-[#E4E4E7]`}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 36 36"
            className="w-full h-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M11 8.5H14.8V20.4C14.8 22.8 16.1 24.2 18 24.2C19.9 24.2 21.2 22.8 21.2 20.4V8.5H25V20.6C25 25 22.2 27.6 18 27.6C13.8 27.6 11 25 11 20.6V8.5Z"
              fill="currentColor"
            />
          </svg>
        </span>
      )}

      <span className="inline-flex flex-col items-start justify-center">
        <span className={`font-display font-semibold whitespace-nowrap text-white ${titleClasses}`}>
          <span data-brand-glyph="u-char" onClick={handleGlyphClick}>
            U
          </span>
          <span>Shop</span>
        </span>
        <span
          className={`font-mono uppercase font-medium whitespace-nowrap leading-none mt-1 text-[#71717A] ${subClasses}`}
        >
          project
        </span>
      </span>
    </span>
  );
};
