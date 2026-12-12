'use client';

import { useQuery } from '@tanstack/react-query';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

type Data = {
  description: string;
};

type ApiResponse = {
  data: Data;
};

type Props = {
  hotelSlug: string;
};

const MOBILE_MIN_LINES = 4;
const DESKTOP_FALLBACK_LINES = 8;
const BUTTON_RESERVED_HEIGHT = 42;

const buttonStyle =
  'bg-zinc-200/50 text-zinc-800 text-cs75 font-semibold px-4 py-1.5 rounded-md hover:bg-zinc-200/80 transition-colors';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// -----------------------------------------

export function Description(props: Props) {
  const { data, status } = useQuery<ApiResponse>({
    queryKey: ['hotel-description', props.hotelSlug],
    queryFn: () =>
      generalInstance(`/hotel/hotels/${props.hotelSlug}/description`),
  });

  const description = data?.data.description;

  const [isExpanded, setIsExpanded] = useState(false);
  const [metrics, setMetrics] = useState({
    collapsedHeight: 0,
    isOverflowing: false,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    if (status === 'pending' || !description) return;

    let observedSibling: HTMLElement | null = null;
    const resizeObserver = new ResizeObserver(() => {
      measure();
    });

    const measure = () => {
      const contentEl = contentRef.current;
      if (!contentEl) return;

      const computed = window.getComputedStyle(contentEl);
      const fontSize = parseFloat(computed.fontSize) || 14;
      const parsedLineHeight = parseFloat(computed.lineHeight);
      const lineHeight =
        Number.isFinite(parsedLineHeight) && parsedLineHeight > 0
          ? parsedLineHeight
          : Math.round(fontSize * 1.75);

      const fullHeight = Math.ceil(contentEl.getBoundingClientRect().height);
      const isDesktop = window.innerWidth >= 1024;

      let nextCollapsedLines = MOBILE_MIN_LINES;
      let nextIsOverflowing = false;

      if (isDesktop) {
        const siblingEl = containerRef.current
          ?.nextElementSibling as HTMLElement | null;
        const siblingHeight = siblingEl
          ? Math.round(siblingEl.getBoundingClientRect().height)
          : 0;

        if (siblingHeight > 0) {
          if (fullHeight <= siblingHeight + 4) {
            nextIsOverflowing = false;
            nextCollapsedLines = Math.max(
              MOBILE_MIN_LINES,
              Math.ceil(fullHeight / lineHeight),
            );
          } else {
            nextIsOverflowing = true;
            nextCollapsedLines = Math.max(
              MOBILE_MIN_LINES,
              Math.floor(
                (siblingHeight - BUTTON_RESERVED_HEIGHT) / lineHeight,
              ),
            );
          }
        } else {
          nextCollapsedLines = DESKTOP_FALLBACK_LINES;
          nextIsOverflowing =
            fullHeight > nextCollapsedLines * lineHeight + 4;
        }
      } else {
        nextCollapsedLines = MOBILE_MIN_LINES;
        nextIsOverflowing = fullHeight > nextCollapsedLines * lineHeight + 4;
      }

      const nextCollapsedHeight = Math.round(nextCollapsedLines * lineHeight);

      setMetrics((prev) =>
        prev.collapsedHeight === nextCollapsedHeight &&
        prev.isOverflowing === nextIsOverflowing
          ? prev
          : {
              collapsedHeight: nextCollapsedHeight,
              isOverflowing: nextIsOverflowing,
            },
      );
    };

    const syncSiblingObserver = () => {
      const nextSibling = containerRef.current
        ?.nextElementSibling as HTMLElement | null;

      if (observedSibling !== nextSibling) {
        if (observedSibling) {
          resizeObserver.unobserve(observedSibling);
        }
        observedSibling = nextSibling;
        if (observedSibling) {
          resizeObserver.observe(observedSibling);
        }
      }
    };

    syncSiblingObserver();
    measure();

    if (contentRef.current) {
      resizeObserver.observe(contentRef.current);
    }

    const parentEl = containerRef.current?.parentElement;
    const mutationObserver = parentEl
      ? new MutationObserver(() => {
          syncSiblingObserver();
          measure();
        })
      : null;

    if (parentEl && mutationObserver) {
      mutationObserver.observe(parentEl, { childList: true });
    }

    window.addEventListener('resize', measure);

    return () => {
      resizeObserver.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [description, status]);

  if (status !== 'pending' && !description) return null;

  const showToggle = status !== 'pending' && metrics.isOverflowing;
  const targetHeight =
    status === 'pending' ||
    !metrics.isOverflowing ||
    isExpanded ||
    metrics.collapsedHeight <= 0
      ? 'auto'
      : metrics.collapsedHeight;

  return (
    <div ref={containerRef}>
      <motion.div
        initial={false}
        animate={{ height: targetHeight }}
        transition={{ duration: 0.45, ease: 'easeInOut' }}
        className="text-zinc-600 text-cs08/6 text-justify font-semibold overflow-hidden lg:text-cs85/7"
      >
        <div ref={contentRef}>
          {status === 'pending' ? (
            <div className="grid gap-2">
              {Array(7)
                .fill(null)
                .map((_, index) => (
                  <Skeleton key={index} className="h-6" />
                ))}
            </div>
          ) : (
            description
          )}
        </div>
      </motion.div>

      {/* Show (More/Less) Button */}
      <AnimatePresence initial={false}>
        {showToggle && (
          <div className="mt-3">
            {isExpanded ? (
              <motion.button
                key="box-1"
                type="button"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'linear' }}
                className={buttonStyle}
                onClick={() => setIsExpanded(false)}
              >
                بستن
              </motion.button>
            ) : (
              <motion.button
                key="box-2"
                type="button"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.15, ease: 'linear' }}
                className={buttonStyle}
                onClick={() => setIsExpanded(true)}
              >
                مشاهده بیشتر
              </motion.button>
            )}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
