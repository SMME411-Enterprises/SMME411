import React from 'react';

export const IMAGE_OPTIMIZATION = {
  // Responsive images
  sizes: {
    mobile: 640,
    tablet: 768,
    desktop: 1024,
    large: 1280,
  },
  
  // Formats
  formats: ['webp', 'avif'] as const,
  
  // Quality
  quality: 80,
  
  // Lazy loading
  lazy: true,
  
  // Placeholder
  placeholder: 'blur',
};

export interface OptimizedImageProps {
  src: string;
  alt: string;
  size?: keyof typeof IMAGE_OPTIMIZATION.sizes;
  className?: string;
}

// Example usage component
export function OptimizedImage({ src, alt, size = 'desktop', className = '' }: OptimizedImageProps) {
  const width = IMAGE_OPTIMIZATION.sizes[size];
  const formats = IMAGE_OPTIMIZATION.formats;
  
  return (
    <picture className={className}>
      {formats.map(format => (
        <source
          key={format}
          srcSet={`${src}.${format} ${width}w`}
          type={`image/${format}`}
        />
      ))}
      <img
        src={`${src}.jpg`}
        alt={alt}
        loading="lazy"
        width={width}
        height={Math.round(width * 0.75)}
        className="object-cover w-full h-auto rounded-lg"
      />
    </picture>
  );
}
