'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';

function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
    /(?:youtube\.com\/live\/)([\w-]{11})/,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m) return m[1];
  }
  // Bare 11-char video id
  if (/^[\w-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}

/**
 * Per-chapter explainer video. Accepts a YouTube URL/ID (embedded via
 * youtube-nocookie) or a direct video file URL (.mp4/.webm/.mov).
 * Rendered lazily: the iframe/video only mounts after the user clicks,
 * so it never autoplays or costs bandwidth on page load.
 */
export function ChapterVideo({ videoUrl, title }: { videoUrl: string; title?: string }) {
  const [active, setActive] = useState(false);
  const { t } = useTranslation();
  const ytId = getYouTubeId(videoUrl);
  const direct = !ytId && isDirectVideo(videoUrl);

  if (!ytId && !direct) return null;

  return (
    <div className="my-6">
      {active ? (
        ytId ? (
          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
              title={title || 'Explainer video'}
              className="absolute inset-0 w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <video
            src={videoUrl}
            controls
            autoPlay
            className="w-full aspect-video rounded-lg bg-black"
          />
        )
      ) : (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group relative w-full aspect-video rounded-lg overflow-hidden bg-secondary/30 border border-border flex flex-col items-center justify-center gap-3 hover:bg-secondary/50 transition-colors"
        >
          <span className="w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center group-hover:scale-105 transition-transform">
            <Play className="w-6 h-6 ml-1" />
          </span>
          <span className="text-sm text-muted-foreground">
            {title ? `${title} — ` : ''}{t('books.watch_explainer', 'Watch explainer video')}
          </span>
        </button>
      )}
    </div>
  );
}
