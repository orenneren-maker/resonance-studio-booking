import { useState } from 'react';
import { AudioLines } from 'lucide-react';

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function StudioImage({ src, alt, className = '' }: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE0D2] via-[#DFCBB6] to-[#CBB198] text-[#4A3527] ${className}`}
        role="img"
        aria-label={alt}
      >
        <AudioLines className="w-8 h-8 text-violet-700/80 mb-2" />
        <span className="text-xs font-medium tracking-wide text-[#4A3527] px-4 text-center">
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
