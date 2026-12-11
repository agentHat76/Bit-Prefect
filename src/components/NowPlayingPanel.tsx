import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Cpu,
  Disc3,
  Heart,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  X,
} from 'lucide-react';
import { EQ_PRESETS, formatDuration } from '../data/catalog';
import {
  AppSettings,
  RepeatMode,
  SoundPathTelemetry,
  Track,
  VisualizerMode,
} from '../types/audio';
import { VisualizerCanvas } from './VisualizerCanvas';
import { WaveformScrubber } from './WaveformScrubber';

interface NowPlayingPanelProps {
  variant: 'sheet' | 'dock';
  track: Track;
  queueTracks: Track[];
  isPlaying: boolean;
  currentTime: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  visualizerMode: VisualizerMode;
  settings: AppSettings;
  telemetry: SoundPathTelemetry;
  onClose?: () => void;
  onTogglePlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onToggleVisualizerMode: () => void;
  onOpenSoundPath: () => void;
  onOpenAddToPlaylist: () => void;
  onOpenEqSettings: () => void;
  onSelectQueueTrack: (trackId: string) => void;
  onMoveQueueTrack: (idx: number, dir: -1 | 1) => void;
  onRemoveQueueTrack: (idx: number) => void;
}

export const NowPlayingPanel: React.FC<NowPlayingPanelProps> = ({
  variant,
  track,
  queueTracks,
  isPlaying,
  currentTime,
  shuffle,
  repeatMode,
  visualizerMode,
  settings,
  telemetry,
  onClose,
  onTogglePlayPause,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onToggleVisualizerMode,
  onOpenSoundPath,
  onOpenAddToPlaylist,
  onOpenEqSettings,
  onSelectQueueTrack,
  onMoveQueueTrack,
  onRemoveQueueTrack,
}) => {
  const [showQueue, setShowQueue] = useState(false);

  const pillText = track.isDsd
    ? 'DSD64 · 2.8 MHz'
    : track.isLossy
    ? `${track.codec} · ${(track.sampleRate / 1000).toFixed(1)} kHz · ${track.bitrate} kbps`
    : `${track.codec} · ${track.bitDepth}-bit/${(track.sampleRate / 1000).toFixed(
        track.sampleRate % 1000 === 0 ? 0 : 1
      )} kHz`;

  const dotColorClass =
    telemetry.statusType === 'bit-perfect'
      ? 'bg-notora-gold'
      : telemetry.statusType === 'lossless'
      ? 'bg-notora-cream'
      : 'bg-notora-coral';

  const eqQuickLabel = settings.eqEnabled
    ? `EQ: ${
        settings.eqPreset !== 'custom'
          ? EQ_PRESETS[settings.eqPreset]?.name.split(' ')[0] || 'Custom'
          : 'Custom'
      }`
    : 'EQ: Bypassed';

  const isSheet = variant === 'sheet';

  return (
    <div
      className={`flex flex-col justify-between h-full ${
        isSheet ? 'px-5 sm:px-7 pt-safe pb-safe overflow-y-auto' : 'p-5 overflow-y-auto'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        {isSheet ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Now Playing"
            className="min-w-[44px] min-h-[44px] rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-cream hover:border-notora-gold/50 transition"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        ) : (
          <div className="text-[11px] font-mono uppercase tracking-widest text-notora-gold">
            Now Playing
          </div>
        )}

        <div className="text-center min-w-0 px-2">
          <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-notora-muted">
            Playing Master
          </div>
          <div className="text-xs font-medium text-notora-cream truncate max-w-[180px] sm:max-w-[220px]">
            {showQueue ? `Queue · ${queueTracks.length} Songs` : track.album}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowQueue((prev) => !prev)}
            aria-label={showQueue ? 'Show Player View' : 'Show Playback Queue'}
            aria-pressed={showQueue}
            title={showQueue ? 'Back to Vinyl Player' : 'Show Queue of Songs'}
            className={`min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center transition ${
              showQueue
                ? 'bg-notora-gold text-notora-on-accent border-notora-gold'
                : 'bg-notora-card border-notora-border text-notora-cream hover:border-notora-gold/50'
            }`}
          >
            {showQueue ? <Disc3 className="w-4 h-4" /> : <ListMusic className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenAddToPlaylist}
            aria-label="Add to Playlist"
            className="min-w-[44px] min-h-[44px] rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-cream hover:border-notora-gold/50 transition"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {showQueue ? (
        /* Playback Queue View inside Playing Master */
        <div className="my-3 flex-1 min-h-0 flex flex-col bg-notora-card/75 border border-notora-border rounded-3xl p-3 sm:p-3.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-notora-border shrink-0">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-notora-cream">
                Up Next & Queue
              </div>
              <div className="text-[11px] font-mono text-notora-muted tabular-nums">
                {queueTracks.length} song{queueTracks.length === 1 ? '' : 's'} queued
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowQueue(false)}
              className="min-h-[34px] px-3 py-1 rounded-full bg-notora-bg border border-notora-border hover:border-notora-gold/50 text-[11px] font-mono text-notora-gold transition shrink-0"
            >
              Player View
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {queueTracks.length === 0 ? (
              <div className="py-10 text-center text-xs text-notora-muted">
                Playback queue is empty.
              </div>
            ) : (
              queueTracks.map((qTrack, idx) => {
                const isActive = qTrack.id === track.id;
                const spec = qTrack.isDsd
                  ? 'DSD64'
                  : `${qTrack.codec} ${qTrack.bitDepth}/${Math.round(qTrack.sampleRate / 1000)}`;

                return (
                  <div
                    key={`${qTrack.id}-${idx}`}
                    className={`rounded-2xl p-2 border flex items-center justify-between gap-2 transition ${
                      isActive
                        ? 'bg-notora-gold/12 border-notora-gold/50'
                        : 'bg-notora-bg/75 border-notora-border hover:bg-notora-elevated'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectQueueTrack(qTrack.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left min-h-[44px]"
                    >
                      <span
                        className={`text-[11px] font-mono w-5 text-center tabular-nums shrink-0 ${
                          isActive ? 'text-notora-gold font-bold' : 'text-notora-dim'
                        }`}
                      >
                        {isActive && isPlaying ? '▶' : idx + 1}
                      </span>
                      <img
                        src={qTrack.cover}
                        alt={qTrack.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-notora-border shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-xs font-semibold truncate ${
                            isActive ? 'text-notora-gold' : 'text-notora-cream'
                          }`}
                        >
                          {qTrack.title}
                        </div>
                        <div className="text-[11px] text-notora-muted truncate">
                          {qTrack.artist} · <span className="font-mono">{spec}</span> ·{' '}
                          {formatDuration(qTrack.duration)}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveQueueTrack(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${qTrack.title} up`}
                        className="min-w-[32px] min-h-[32px] rounded-xl bg-notora-card border border-notora-border text-notora-muted hover:text-notora-cream disabled:opacity-30 flex items-center justify-center"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveQueueTrack(idx, 1)}
                        disabled={idx === queueTracks.length - 1}
                        aria-label={`Move ${qTrack.title} down`}
                        className="min-w-[32px] min-h-[32px] rounded-xl bg-notora-card border border-notora-border text-notora-muted hover:text-notora-cream disabled:opacity-30 flex items-center justify-center"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {queueTracks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveQueueTrack(idx)}
                          aria-label={`Remove ${qTrack.title} from queue`}
                          className="min-w-[32px] min-h-[32px] rounded-xl bg-notora-card border border-notora-border text-notora-coral hover:bg-notora-coral/15 flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Centerpiece: Rotating Vinyl / Album Art */}
          <div className="my-3 flex flex-col items-center justify-center shrink-0">
            <div
              className={`relative flex items-center justify-center ${
                isSheet
                  ? 'w-44 h-44 sm:w-56 sm:h-56'
                  : 'w-44 h-44 xl:w-52 xl:h-52'
              }`}
            >
              <div
                className={`w-full h-full rounded-full bg-[#11100E] border-[6px] border-[#26231E] shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex items-center justify-center vinyl-spinning ${
                  isPlaying ? '' : 'vinyl-paused'
                } relative overflow-hidden`}
              >
                <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="92" fill="none" stroke="#F3EFEA" strokeWidth="0.4" />
                  <circle cx="100" cy="100" r="82" fill="none" stroke="#F3EFEA" strokeWidth="0.4" />
                  <circle cx="100" cy="100" r="72" fill="none" stroke="#F3EFEA" strokeWidth="0.4" />
                  <circle cx="100" cy="100" r="62" fill="none" stroke="#F3EFEA" strokeWidth="0.4" />
                </svg>
                <div
                  className={`${
                    isSheet ? 'w-24 h-24 sm:w-32 sm:h-32' : 'w-24 h-24 xl:w-28 xl:h-28'
                  } rounded-full overflow-hidden border-2 border-notora-gold/40 shadow-inner z-10`}
                >
                  <img
                    src={track.cover}
                    alt={track.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute w-3.5 h-3.5 rounded-full bg-notora-bg border border-notora-gold/80 z-20" />
              </div>
            </div>
          </div>

          {/* Track Metadata & Favorite Action */}
          <div className="flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-notora-cream truncate">
                {track.title}
              </h2>
              <p className="text-xs sm:text-sm text-notora-muted truncate mt-0.5">{track.artist}</p>
            </div>
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={track.favorite ? 'Remove from favorites' : 'Add to favorites'}
              className="min-w-[44px] min-h-[44px] rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-muted hover:text-notora-gold transition shrink-0"
            >
              <Heart
                className={`w-5 h-5 ${track.favorite ? 'fill-current text-notora-gold' : ''}`}
              />
            </button>
          </div>

          {/* Live 60fps FFT Spectrum Analyzer / Oscilloscope */}
          <div className="my-2.5 bg-notora-card/80 border border-notora-border rounded-2xl p-2.5 shrink-0">
            <div className="flex items-center justify-between mb-1.5 px-1">
              <span className="text-[10px] font-mono text-notora-muted">20 Hz — 20 kHz LOG FFT</span>
              <button
                type="button"
                onClick={onToggleVisualizerMode}
                className="text-[11px] font-mono text-notora-gold hover:underline min-h-[28px] px-1"
              >
                Mode: {visualizerMode === 'spectrum' ? 'Spectrum' : 'Oscilloscope'}
              </button>
            </div>
            <VisualizerCanvas isPlaying={isPlaying} mode={visualizerMode} className="w-full h-14" />
          </div>
        </>
      )}

      {/* Interactive Waveform Scrub Bar */}
      <div className="space-y-1.5 shrink-0">
        <WaveformScrubber
          peaks={track.peaks}
          currentTime={currentTime}
          duration={track.duration}
          onSeek={onSeek}
        />
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-notora-muted tabular-nums">
          <span className="shrink-0">{formatDuration(currentTime)}</span>

          {/* Tappable Signal-Path Format Pill */}
          <button
            type="button"
            onClick={onOpenSoundPath}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-gold/40 transition shadow-sm min-w-0"
          >
            <span className={`w-2 h-2 rounded-full ${dotColorClass} signal-dot-pulse shrink-0`} />
            <span className="text-[11px] font-mono font-medium text-notora-cream truncate">
              {pillText}
            </span>
            <ChevronRight className="w-3 h-3 text-notora-muted shrink-0" />
          </button>

          <span className="shrink-0">{formatDuration(track.duration)}</span>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex items-center justify-between pt-2 shrink-0">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-label="Shuffle"
          className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition ${
            shuffle
              ? 'text-notora-gold bg-notora-gold/15'
              : 'text-notora-muted hover:text-notora-cream'
          }`}
        >
          <Shuffle className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous Track"
          className="w-12 h-12 rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-cream hover:border-notora-gold/50 transition"
        >
          <SkipBack className="w-5 h-5 fill-current" />
        </button>

        <button
          type="button"
          onClick={onTogglePlayPause}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className="w-16 h-16 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent flex items-center justify-center shadow-lg transition transform active:scale-95"
        >
          {isPlaying ? (
            <Pause className="w-7 h-7 fill-current" />
          ) : (
            <Play className="w-7 h-7 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="Next Track"
          className="w-12 h-12 rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-cream hover:border-notora-gold/50 transition"
        >
          <SkipForward className="w-5 h-5 fill-current" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label={`Repeat mode: ${repeatMode}`}
          className={`relative min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition ${
            repeatMode !== 'off'
              ? 'text-notora-gold bg-notora-gold/15'
              : 'text-notora-muted hover:text-notora-cream'
          }`}
        >
          <Repeat className="w-5 h-5" />
          {repeatMode === 'one' && (
            <span className="absolute top-1.5 right-1.5 text-[9px] font-mono font-bold bg-notora-gold text-notora-on-accent w-4 h-4 rounded-full flex items-center justify-center">
              1
            </span>
          )}
        </button>
      </div>

      {/* Bottom Quick Action Strip */}
      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-notora-border/70 shrink-0">
        <button
          type="button"
          onClick={() => setShowQueue((prev) => !prev)}
          className={`min-h-[44px] py-2 px-2.5 rounded-2xl border text-xs flex items-center justify-center gap-1.5 transition ${
            showQueue
              ? 'bg-notora-gold text-notora-on-accent border-notora-gold font-semibold'
              : 'bg-notora-card hover:bg-notora-elevated border-notora-border text-notora-cream'
          }`}
        >
          <ListMusic className={`w-3.5 h-3.5 shrink-0 ${showQueue ? '' : 'text-notora-gold'}`} />
          <span className="truncate">Queue ({queueTracks.length})</span>
        </button>
        <button
          type="button"
          onClick={onOpenEqSettings}
          className="min-h-[44px] py-2 px-2.5 rounded-2xl bg-notora-card hover:bg-notora-elevated border border-notora-border text-xs text-notora-cream flex items-center justify-center gap-1.5 transition"
        >
          <Sliders className="w-3.5 h-3.5 text-notora-gold shrink-0" />
          <span className="truncate">{eqQuickLabel}</span>
        </button>
        <button
          type="button"
          onClick={onOpenSoundPath}
          className="min-h-[44px] py-2 px-2.5 rounded-2xl bg-notora-card hover:bg-notora-elevated border border-notora-border text-xs text-notora-cream flex items-center justify-center gap-1.5 transition"
        >
          <Cpu className="w-3.5 h-3.5 text-notora-gold shrink-0" />
          <span className="truncate">{telemetry.device.short}</span>
        </button>
      </div>
    </div>
  );
};
