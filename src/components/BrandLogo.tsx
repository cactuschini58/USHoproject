import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showMonogram?: boolean;
  className?: string;
  onMonogramPress?: () => void;
}

/**
 * Bespoke luxury editorial wordmark in warm espresso & light caramel brown:
 * Refined high-contrast serif "USHop" stacked delicately above tracked "project".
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
    size === 'sm'
      ? 'w-8 h-8 rounded-[10px]'
      : size === 'lg'
        ? 'w-11 h-11 rounded-[13px]'
        : 'w-10 h-10 rounded-xl';

  const titleClasses =
    size === 'sm'
      ? 'text-[23px] leading-[0.88]'
      : size === 'lg'
        ? 'text-[31px] leading-[0.88]'
        : 'text-[27px] leading-[0.88]';

  const subClasses =
    size === 'sm'
      ? 'text-[8.5px] tracking-[0.34em]'
      : size === 'lg'
        ? 'text-[10.5px] tracking-[0.4em]'
        : 'text-[9.5px] tracking-[0.38em]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      {showMonogram && (
        <span
          data-brand-glyph="u"
          onClick={handleGlyphClick}
          className={`${monogramDims} relative inline-flex items-center justify-center bg-gradient-to-br from-[#5B3F30] via-[#4A3225] to-[#362319] text-[#FAF6F0] shadow-[0_6px_16px_rgba(74,50,37,0.22)] ring-1 ring-[#C49A72]/45 shrink-0 overflow-hidden transition-transform duration-300 group-hover:scale-[1.04]`}
          aria-hidden="true"
        >
          {/* Delicate inner champagne hairline frame */}
          <svg
            viewBox="0 0 40 40"
            className="w-full h-full"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="3"
              y="3"
              width="34"
              height="34"
              rx="8"
              stroke="#D2AE89"
              strokeOpacity="0.48"
              strokeWidth="0.9"
            />
            {/* Refined architectural serif U crest */}
            <path
              d="M12.5 11.5H16.3V12.4C15.4 12.6 15.1 13.1 15.1 14.3V21.7C15.1 25.1 17 27.1 20.1 27.1C23.3 27.1 25.1 25.1 25.1 21.5V14.3C25.1 13.1 24.7 12.6 23.7 12.4V11.5H27.5V12.4C26.5 12.6 26.2 13.1 26.2 14.3V21.6C26.2 26.1 23.7 28.6 19.9 28.6C16.1 28.6 13.7 26.2 13.7 21.8V14.3C13.7 13.1 13.4 12.6 12.5 12.4V11.5Z"
              fill="#FAF6F0"
            />
            {/* Subtle light-brown diamond ornament below crest */}
            <path d="M20 30.6L21.5 32.1L20 33.6L18.5 32.1L20 30.6Z" fill="#CFA67E" />
          </svg>
        </span>
      )}

      <span className="inline-flex flex-col items-center justify-center">
        <span
          className={`font-display font-semibold tracking-[-0.015em] text-[#4E3629] whitespace-nowrap ${titleClasses}`}
        >
          <span data-brand-glyph="u-char" onClick={handleGlyphClick}>
            U
          </span>
          <span>S</span>
          <span className="italic font-medium text-[#7D573B]">Hop</span>
        </span>
        <span className="inline-flex items-center gap-1.5 mt-0.5">
          <span className="w-3 h-px bg-[#C7A17B]/75" aria-hidden="true" />
          <span
            className={`font-sans uppercase font-semibold text-[#9C7350] whitespace-nowrap leading-none ${subClasses}`}
          >
            project
          </span>
          <span className="w-3 h-px bg-[#C7A17B]/75" aria-hidden="true" />
        </span>
      </span>
    </span>
  );
};
