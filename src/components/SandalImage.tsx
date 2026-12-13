import { useEffect, useRef, useState } from 'react';

interface SandalImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Componente de imagem com estado de carregamento suave e fallback elegante
 * caso alguma foto local não carregue ou tenha sido removida.
 */
export function SandalImage({ src, alt, className = '' }: SandalImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);

    const img = imgRef.current;
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setIsLoaded(true);
      } else {
        setIsLoaded(false);
      }
    } else {
      // Data URLs e blobs costumam decodificar imediatamente
      setIsLoaded(src.startsWith('data:') || src.startsWith('blob:'));
    }
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#f2ece4] via-[#ede4d8] to-[#e4d7c7] p-6 text-center text-[#6b5f57] ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mb-2.5 text-[#a66a3e]"
          aria-hidden="true"
        >
          <path d="M4 16c3.5 0 6-2 9.5-2 2.7 0 4.8.8 6.5 2.2.4.3.5.9.2 1.3-.4.5-1 .5-1.6.5H4.5c-.8 0-1.5-.6-1.5-1.4 0-.4.4-.6 1-.6Z" />
          <path d="M8.5 14.3C9 11 11 8.5 14 7.5" />
          <path d="M12.5 14c.4-2 1.8-3.8 3.8-4.5" />
        </svg>
        <span className="text-sm font-medium text-[#2c2623]">{alt}</span>
        <span className="mt-1 text-xs text-[#6b5f57]">
          Não foi possível exibir esta imagem
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-[#f2ece4]">
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#f2ece4] via-[#ebe3d8] to-[#e4d9ca]"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          setIsLoaded(true);
          setHasError(true);
        }}
        className={`${className} transition-opacity duration-200 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
