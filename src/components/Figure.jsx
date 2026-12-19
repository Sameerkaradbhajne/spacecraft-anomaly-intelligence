import { useState } from 'react';

/**
 * Reusable editorial monochrome figure container:
 * - 1px hairline border + corner "+" crosshairs outside overflow-hidden
 * - Hatched placeholder while loading
 * - Lazy-loaded image with explicit width/height (zero CLS)
 * - Strict greyscale filter + subtle brightness/scale hover (600ms)
 * - Mono caption: "FIG 0X / SUBJECT / SOURCE"
 */
export function Figure({
  src,
  alt,
  width,
  height,
  figNumber,
  subject,
  source = 'PROJECT ARCHIVE',
  aspectClass = 'aspect-square',
  crosshairs = true,
  className = '',
  imgClassName = '',
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const caption = [figNumber, subject, source].filter(Boolean).join(' / ');

  return (
    <figure className={`relative m-0 ${className}`}>
      {crosshairs ? (
        <>
          <span aria-hidden="true" className="crosshair-mark -left-[5px] -top-[5px]" />
          <span aria-hidden="true" className="crosshair-mark -right-[5px] -top-[5px]" />
          <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -left-[5px]" />
          <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -right-[5px]" />
        </>
      ) : null}

      <div
        className={`relative w-full overflow-hidden border border-line bg-bg ${aspectClass}`}
      >
        {!loaded && !failed ? (
          <div
            aria-hidden="true"
            className="hatch-pattern absolute inset-0"
          />
        ) : null}

        {!failed ? (
          <img
            src={src}
            alt={alt}
            width={width}
            height={height}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`figure-img h-full w-full object-cover transition-opacity duration-500 ${
              loaded ? 'opacity-100' : 'opacity-0'
            } ${imgClassName}`}
          />
        ) : (
          <div className="hatch-pattern flex h-full w-full items-center justify-center p-2 font-mono text-[9px] uppercase tracking-[0.1em] text-fg-subtle">
            IMG UNAVAILABLE
          </div>
        )}
      </div>

      {caption ? (
        <figcaption className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-fg-subtle">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
