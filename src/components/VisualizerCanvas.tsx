import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/audioEngine';
import { VisualizerMode } from '../types/audio';

interface VisualizerCanvasProps {
  isPlaying: boolean;
  mode: VisualizerMode;
  className?: string;
}

export const VisualizerCanvas: React.FC<VisualizerCanvasProps> = ({
  isPlaying,
  mode,
  className = 'w-full h-14',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ isPlaying, mode });

  useEffect(() => {
    stateRef.current = { isPlaying, mode };
  }, [isPlaying, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, rect.width, rect.height);

          const { isPlaying: playing, mode: currentMode } = stateRef.current;
          const styles = getComputedStyle(document.documentElement);
          const accent = styles.getPropertyValue('--color-notora-gold').trim() || '#D4A359';
          const accentHover =
            styles.getPropertyValue('--color-notora-gold-hover').trim() || accent;

          const toRgba = (color: string, alpha: number) => {
            const hex = color.replace('#', '');
            if (hex.length === 6) {
              const r = parseInt(hex.slice(0, 2), 16);
              const g = parseInt(hex.slice(2, 4), 16);
              const b = parseInt(hex.slice(4, 6), 16);
              if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
              }
            }
            return color;
          };

          if (currentMode === 'oscilloscope') {
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = accent;
            ctx.beginPath();

            if (audioEngine.analyser && playing) {
              const bufferLen = audioEngine.analyser.fftSize;
              const dataArray = new Uint8Array(new ArrayBuffer(bufferLen));
              audioEngine.analyser.getByteTimeDomainData(dataArray);
              const sliceWidth = rect.width / bufferLen;
              let x = 0;
              for (let i = 0; i < bufferLen; i += 4) {
                const v = dataArray[i] / 128.0;
                const y = (v * rect.height) / 2;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
                x += sliceWidth * 4;
              }
            } else {
              ctx.moveTo(0, rect.height / 2);
              ctx.lineTo(rect.width, rect.height / 2);
            }
            ctx.stroke();
          } else {
            const bars = rect.width < 320 ? 36 : 48;
            const gap = 2;
            const barW = Math.max(2, (rect.width - (bars - 1) * gap) / bars);

            let freqData: Uint8Array<ArrayBuffer> | null = null;
            if (audioEngine.analyser && playing) {
              freqData = new Uint8Array(
                new ArrayBuffer(audioEngine.analyser.frequencyBinCount)
              );
              audioEngine.analyser.getByteFrequencyData(freqData);
            }

            for (let i = 0; i < bars; i++) {
              let magnitude = 0.06;
              if (freqData) {
                const minLog = Math.log10(20);
                const maxLog = Math.log10(20000);
                const freq = Math.pow(10, minLog + (i / bars) * (maxLog - minLog));
                const nyquist = (audioEngine.ctx?.sampleRate || 48000) / 2;
                const bin = Math.min(
                  freqData.length - 1,
                  Math.floor((freq / nyquist) * freqData.length)
                );
                magnitude = Math.max(0.06, freqData[bin] / 255);
              }
              const h = Math.max(3, magnitude * (rect.height - 2));
              const x = i * (barW + gap);
              const y = rect.height - h;

              const grad = ctx.createLinearGradient(0, y, 0, rect.height);
              grad.addColorStop(0, accentHover);
              grad.addColorStop(1, toRgba(accent, 0.25));
              ctx.fillStyle = grad;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(x, y, barW, h, 2);
              } else {
                ctx.rect(x, y, barW, h);
              }
              ctx.fill();
            }
          }
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return <canvas ref={canvasRef} className={`block rounded-lg ${className}`} />;
};
