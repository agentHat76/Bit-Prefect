import React, { useCallback, useEffect, useRef } from 'react';
import { generateWaveformPeaks } from '../data/catalog';

interface WaveformScrubberProps {
  peaks: number[];
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
}

export const WaveformScrubber: React.FC<WaveformScrubberProps> = ({
  peaks,
  currentTime,
  duration,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const activePeaks = peaks.length ? peaks : generateWaveformPeaks(1);
    const progress = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;
    const barCount = activePeaks.length;
    const gap = 2;
    const barWidth = Math.max(2, (rect.width - (barCount - 1) * gap) / barCount);

    const styles = getComputedStyle(document.documentElement);
    const activeColor = styles.getPropertyValue('--color-notora-gold').trim() || '#D4A359';
    const inactiveColor = styles.getPropertyValue('--color-notora-border').trim() || '#353029';

    for (let i = 0; i < barCount; i++) {
      const x = i * (barWidth + gap);
      const barH = Math.max(4, activePeaks[i] * (rect.height - 4));
      const y = (rect.height - barH) / 2;
      const barProgress = i / barCount;

      ctx.fillStyle = barProgress <= progress ? activeColor : inactiveColor;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, barWidth, barH, 2);
      } else {
        ctx.rect(x, y, barWidth, barH);
      }
      ctx.fill();
    }
    ctx.restore();
  }, [peaks, currentTime, duration]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(el);
    return () => observer.disconnect();
  }, [draw]);

  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const themeObserver = new MutationObserver(() => draw());
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    return () => themeObserver.disconnect();
  }, [draw]);

  const scrubFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(pct * duration);
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="Track seek waveform"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      onPointerDown={(e) => {
        isDraggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        scrubFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (isDraggingRef.current) {
          scrubFromClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        isDraggingRef.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeek(Math.min(duration, currentTime + 5));
        if (e.key === 'ArrowLeft') onSeek(Math.max(0, currentTime - 5));
      }}
      className="relative w-full h-11 cursor-pointer flex items-center touch-none focus-visible:outline-2 focus-visible:outline-notora-gold rounded-lg"
    >
      <canvas ref={canvasRef} className="w-full h-9 block" />
    </div>
  );
};
