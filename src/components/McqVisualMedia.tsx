import { useMemo, useState } from 'react';
import { ImageOff, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { McqMedia } from '../types/portal';
import { stripBoilerplateCaption } from '../utils/classturnBankLoader';

function sanitizeInlineSvg(rawSvg: string): string {
  return String(rawSvg || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');
}

interface McqVisualMediaProps {
  media: McqMedia;
  compact?: boolean;
}

export function McqVisualMedia({ media, compact = false }: McqVisualMediaProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomPct, setZoomPct] = useState<100 | 150 | 200>(100);

  const safeSvg = useMemo(
    () => (media.type === 'inline-svg' ? sanitizeInlineSvg(media.svg) : ''),
    [media]
  );

  const cleanCaption = stripBoilerplateCaption(media.caption);

  if (media.type === 'inline-svg') {
    return (
      <>
        <figure
          className={`ct-svg-canvas-frame rounded-xl border border-[#CED0D4] bg-white overflow-hidden ${
            compact ? 'p-2' : 'p-3 sm:p-4'
          }`}
        >
          {!compact && (
            <div className="flex flex-wrap items-center justify-end gap-1.5 mb-2.5 pb-2 border-b border-[#E4E6EB]">
              {([100, 150, 200] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setZoomPct(pct)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                    zoomPct === pct
                      ? 'bg-[#167C73] text-white border-[#167C73]'
                      : 'bg-white text-[#1C1E21] border-[#CED0D4] hover:border-[#167C73] hover:text-[#167C73]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Enlarge diagram"
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CED0D4] bg-white text-[11px] font-semibold text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] transition-colors"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Full</span>
              </button>
            </div>
          )}

          <div
            className="overflow-auto rounded-lg bg-white"
            style={{ maxHeight: compact ? '120px' : '460px' }}
          >
            <div
              role="img"
              aria-label={media.alt}
              className="mx-auto transition-[width] duration-150 [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
              style={{
                width: compact ? '100%' : `${zoomPct}%`,
                minWidth: zoomPct > 100 ? `${zoomPct}%` : undefined,
              }}
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          </div>

          {cleanCaption && !compact && (
            <figcaption className="mt-2 pt-2 border-t border-[#E4E6EB] text-xs text-[#65676B]">
              {cleanCaption}
            </figcaption>
          )}
        </figure>

        {zoomOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Enlarged diagram view"
            className="fixed inset-0 z-50 bg-[#0C1117]/75 flex items-center justify-center p-4"
            onClick={() => setZoomOpen(false)}
          >
            <div
              className="bg-white rounded-2xl border border-[#CED0D4] max-w-5xl w-full p-4 sm:p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <p className="text-sm font-semibold text-[#1C1E21]">
                  {cleanCaption ?? media.alt}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => (z === 100 ? 150 : z === 150 ? 200 : 100))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CED0D4] text-xs font-semibold text-[#1C1E21] hover:border-[#167C73]"
                  >
                    {zoomPct === 200 ? (
                      <ZoomOut className="w-3.5 h-3.5" />
                    ) : (
                      <ZoomIn className="w-3.5 h-3.5" />
                    )}
                    <span>{zoomPct}%</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomOpen(false)}
                    aria-label="Close diagram preview"
                    className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B] hover:text-[#1C1E21]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="ct-svg-canvas-frame overflow-auto rounded-xl border border-[#E4E6EB] bg-white p-3 max-h-[75vh]">
                <div
                  role="img"
                  aria-label={media.alt}
                  className="mx-auto [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
                  style={{
                    width: `${zoomPct}%`,
                    minWidth: zoomPct > 100 ? `${zoomPct}%` : undefined,
                  }}
                  dangerouslySetInnerHTML={{ __html: safeSvg }}
                />
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (media.type === 'diagram') {
    return null;
  }

  return (
    <>
      <figure
        className={`rounded-xl border border-[#CED0D4] bg-white overflow-hidden ${
          compact ? 'p-2' : 'p-3'
        }`}
      >
        {imageFailed ? (
          <div className="h-44 rounded-lg bg-[#F7F8FA] border border-dashed border-[#CED0D4] flex flex-col items-center justify-center gap-2 text-center px-4">
            <ImageOff className="w-6 h-6 text-[#65676B]" aria-hidden="true" />
            <p className="text-xs font-medium text-[#65676B]">{media.alt}</p>
          </div>
        ) : (
          <div className="relative group bg-white rounded-lg overflow-hidden">
            <img
              src={media.src}
              alt={media.alt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className={`w-full object-contain mx-auto bg-white ${
                compact ? 'max-h-28' : 'max-h-72'
              }`}
            />
            {!compact && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Enlarge diagram"
                className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/95 border border-[#CED0D4] text-xs font-semibold text-[#1C1E21] hover:border-[#167C73] hover:text-[#167C73] shadow-xs transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Zoom</span>
              </button>
            )}
          </div>
        )}
        {cleanCaption && !compact && (
          <figcaption className="mt-2 pt-2 border-t border-[#E4E6EB] text-xs text-[#65676B]">
            {cleanCaption}
          </figcaption>
        )}
      </figure>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged diagram view"
          className="fixed inset-0 z-50 bg-[#1C1E21]/70 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#CED0D4] max-w-4xl w-full p-4 sm:p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-semibold text-[#1C1E21]">
                {cleanCaption ?? media.alt}
              </p>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close diagram preview"
                className="w-8 h-8 rounded-lg border border-[#CED0D4] flex items-center justify-center text-[#65676B] hover:text-[#1C1E21]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={media.src}
              alt={media.alt}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain mx-auto bg-white rounded-lg"
            />
          </div>
        </div>
      )}
    </>
  );
}
