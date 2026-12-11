import React from 'react';
import { X } from 'lucide-react';
import { formatSampleRate } from '../data/catalog';
import { SoundPathTelemetry } from '../types/audio';

interface SoundPathModalProps {
  isOpen: boolean;
  telemetry: SoundPathTelemetry;
  onClose: () => void;
  onRestoreBitPerfect: () => void;
  onOpenDspSettings: () => void;
  onDetectSystemDac: () => void;
}

export const SoundPathModal: React.FC<SoundPathModalProps> = ({
  isOpen,
  telemetry,
  onClose,
  onRestoreBitPerfect,
  onOpenDspSettings,
  onDetectSystemDac,
}) => {
  if (!isOpen) return null;

  const { track, device, statusType, hasDsp, activeDspModules, resampled, resampleReason } =
    telemetry;

  const statusConfig =
    statusType === 'bit-perfect'
      ? {
          cardClass: 'bg-notora-gold/10 border-notora-gold/35',
          dotClass: 'bg-notora-gold',
          titleClass: 'text-notora-gold',
          title: 'Bit-Perfect Direct Path',
          desc: 'Input sample rate and bit depth match the DAC hardware clock 1:1. All software DSP is bypassed.',
          badgeClass: 'bg-notora-gold text-notora-on-accent',
          badgeText: '1:1 LOCK',
        }
      : statusType === 'lossless'
      ? {
          cardClass: 'bg-notora-cream/10 border-notora-cream/30',
          dotClass: 'bg-notora-cream',
          titleClass: 'text-notora-cream',
          title: 'High-Res / Lossless',
          desc: 'Lossless master stream decoded cleanly with standard OS audio mixer routing.',
          badgeClass: 'bg-notora-cream text-notora-bg',
          badgeText: 'LOSSLESS',
        }
      : {
          cardClass: 'bg-notora-coral/10 border-notora-coral/35',
          dotClass: 'bg-notora-coral',
          titleClass: 'text-notora-coral',
          title: 'Converted / Resampled',
          desc: track.isLossy
            ? 'Lossy perceptual source file detected — original harmonics discarded during encoding.'
            : hasDsp
            ? 'Active DSP processing (EQ / Gain / Balance) alters bit-for-bit sample identity.'
            : 'Sample rate conversion (SRC) or Bluetooth codec re-encoding active.',
          badgeClass: 'bg-notora-coral text-notora-on-accent',
          badgeText: 'MODIFIED',
        };

  let decodeTag = '64-bit Float Core';
  let decodePrimary = `PCM ${track.bitDepth} bit · ${formatSampleRate(track.sampleRate)}`;
  let decodeSecondary = track.isLossy
    ? 'Decoded from perceptual sub-band frames to linear PCM'
    : 'Bit-exact linear PCM unpacked with zero quantization error';

  if (track.isDsd) {
    if (telemetry.dsdMode === 'native' && device.dsdSupport && telemetry.exclusiveDac) {
      decodeTag = 'Native 1-bit PDM';
      decodePrimary = 'DSD64 1-bit · 2.8224 MHz';
      decodeSecondary =
        'Raw 1-bit Delta-Sigma stream forwarded directly without PCM conversion';
    } else if (telemetry.dsdMode === 'dop' && device.dsdSupport && telemetry.exclusiveDac) {
      decodeTag = 'DoP v1.1 Encapsulated';
      decodePrimary = 'DSD64 over PCM · 24-bit / 176.4 kHz';
      decodeSecondary = 'Lossless 1-bit DSD markers packed inside 24-bit PCM frames';
    } else {
      decodeTag = 'DSD → PCM Decimation';
      decodePrimary = 'DSD64 → PCM 24 bit / 88.2 kHz';
      decodeSecondary = '64-bit floating-point low-pass decimation filter active';
    }
  }

  const isExclusiveUsb =
    telemetry.exclusiveDac && device.short !== 'OS Mixer 48k';

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Sound Path Telemetry"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] max-h-[90dvh] bg-notora-sheet border border-notora-border-light rounded-t-[32px] sm:rounded-[32px] p-5 sm:p-6 pb-safe overflow-y-auto shadow-2xl space-y-4"
      >
        {/* Drag Handle (Mobile) */}
        <div className="w-10 h-1 rounded-full bg-notora-border-light mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-notora-muted">
              Signal Telemetry Audit
            </div>
            <h2 className="text-xl font-bold text-notora-cream mt-0.5">Sound Path</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Sound Path"
            className="min-w-[44px] min-h-[44px] rounded-full bg-notora-card border border-notora-border flex items-center justify-center text-notora-muted hover:text-notora-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overall Signal Status Card */}
        <div
          className={`rounded-2xl p-4 border flex items-center justify-between gap-3 ${statusConfig.cardClass}`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${statusConfig.dotClass}`} />
              <span className={`text-sm font-bold ${statusConfig.titleClass}`}>
                {statusConfig.title}
              </span>
            </div>
            <p className="text-xs text-notora-cream/85 mt-1">{statusConfig.desc}</p>
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase ${statusConfig.badgeClass}`}
          >
            {statusConfig.badgeText}
          </span>
        </div>

        {/* Pipeline Flow Strip */}
        <div className="flex items-center justify-between text-[10px] font-mono text-notora-muted bg-notora-bg px-3 py-2.5 rounded-xl border border-notora-border overflow-x-auto gap-1.5">
          <span className="text-notora-cream font-semibold whitespace-nowrap">1.FILE</span>
          <span>→</span>
          <span className="text-notora-cream font-semibold whitespace-nowrap">2.DECODE</span>
          <span>→</span>
          <span
            className={`font-semibold whitespace-nowrap ${
              hasDsp ? 'text-notora-coral' : 'text-notora-gold'
            }`}
          >
            {hasDsp ? '3.DSP ON' : '3.BYPASS'}
          </span>
          <span>→</span>
          <span className="text-notora-cream font-semibold whitespace-nowrap">4.OUTPUT</span>
          <span>→</span>
          <span className="text-notora-cream font-semibold whitespace-nowrap">5.DEVICE</span>
        </div>

        {/* 5 Detailed Pipeline Stages */}
        <div className="space-y-2.5">
          {/* 1. FILE */}
          <div className="bg-notora-card border border-notora-border rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-notora-muted">
                1. File (Original Input)
              </span>
              <span
                className={`text-[10px] font-mono ${
                  track.isLossy ? 'text-notora-coral' : 'text-notora-emerald'
                }`}
              >
                {track.isLossy ? 'LOSSY SOURCE' : 'LOSSLESS MASTER'}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream mt-1">
              {track.isDsd
                ? `${track.codec} · 2.8224 MHz · ${track.channels} · 1-bit PDM`
                : `${track.codec} · ${formatSampleRate(track.sampleRate)} · ${
                    track.channels
                  } · ${track.bitDepth}-bit`}
            </div>
            <div className="text-xs text-notora-muted mt-0.5">
              {track.container} · ~{track.bitrate.toLocaleString()} kbps
            </div>
          </div>

          {/* 2. DECODING */}
          <div className="bg-notora-card border border-notora-border rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-notora-muted">
                2. Decoding (Internal Engine)
              </span>
              <span className="text-[10px] font-mono text-notora-gold">{decodeTag}</span>
            </div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream mt-1">
              {decodePrimary}
            </div>
            <div className="text-xs text-notora-muted mt-0.5">{decodeSecondary}</div>
          </div>

          {/* 3. EFFECTS / DSP */}
          <div className="bg-notora-card border border-notora-border rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-notora-muted">
                3. Effects (DSP Chain)
              </span>
              <span
                className={`text-[10px] font-mono ${
                  hasDsp ? 'text-notora-coral' : 'text-notora-emerald'
                }`}
              >
                {hasDsp ? `${activeDspModules.length} Active` : 'Bypassed'}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream mt-1">
              {hasDsp ? activeDspModules.join(' · ') : 'None active (Bit-Perfect Bypass)'}
            </div>
            <div className="text-xs text-notora-muted mt-0.5">
              {hasDsp
                ? 'WebAudio 64-bit BiquadFilterNode DSP active in signal chain'
                : 'Equalizer, Pre-Amp, Balance & ReplayGain disengaged'}
            </div>
          </div>

          {/* 4. OUTPUT */}
          <div className="bg-notora-card border border-notora-border rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-notora-muted">
                4. Output (Hardware Interface)
              </span>
              <span className="text-[10px] font-mono text-notora-gold">
                {isExclusiveUsb ? 'Exclusive USB HAL' : 'Shared OS Mixer'}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream mt-1">
              {telemetry.outBitDepth === 1
                ? 'USB Direct · Native DSD64 · 2.8224 MHz'
                : `${isExclusiveUsb ? 'USB Direct' : 'OS Mixer'} · PCM ${
                    telemetry.outBitDepth
                  } bit · ${formatSampleRate(telemetry.outSampleRate)}`}
            </div>
            <div
              className={`text-xs mt-0.5 ${
                resampled ? 'text-notora-coral' : 'text-notora-emerald'
              }`}
            >
              {resampleReason}
            </div>
          </div>

          {/* 5. DEVICE */}
          <div className="bg-notora-card border border-notora-border rounded-2xl p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-notora-muted">
                5. Device (Physical Endpoint)
              </span>
              <span className="text-[10px] font-mono text-notora-muted">Active Sink</span>
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream truncate">
                {device.name}
              </div>
              {device.isSystem && (
                <button
                  type="button"
                  onClick={onDetectSystemDac}
                  className="shrink-0 text-[11px] font-mono text-notora-gold hover:underline whitespace-nowrap"
                >
                  {device.labelsRedacted ? 'Detect DAC Name' : 'Rescan'}
                </button>
              )}
            </div>
            <div className="text-xs text-notora-muted mt-0.5">{device.desc}</div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onRestoreBitPerfect}
            className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl font-semibold text-xs transition ${
              statusType === 'bit-perfect'
                ? 'bg-notora-emerald/20 border border-notora-emerald/40 text-notora-emerald'
                : 'bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent'
            }`}
          >
            {statusType === 'bit-perfect'
              ? '✓ Bit-Perfect Engaged'
              : 'Restore Bit-Perfect Bypass'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDspSettings();
            }}
            className="min-h-[44px] py-2.5 px-4 rounded-2xl bg-notora-card border border-notora-border text-xs text-notora-cream hover:border-notora-gold/50 transition"
          >
            DSP Settings
          </button>
        </div>
      </div>
    </div>
  );
};
