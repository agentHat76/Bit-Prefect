import React from 'react';
import { Clock, FolderCheck, FolderUp, Heart, Play, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { SavedFolderSummary, SoundPathTelemetry, Track } from '../types/audio';

interface HomeViewProps {
  tracks: Track[];
  savedFolders: SavedFolderSummary[];
  telemetry: SoundPathTelemetry;
  onOpenSoundPath: () => void;
  onImportAudio: () => void;
  onImportFolder: () => void;
  onReconnectFolder: (folderId: string) => void;
  onPlayFeatured: () => void;
  onFilterSmart: (type: 'favorites' | 'recent' | 'rediscover') => void;
  onFilterTag: (type: 'era' | 'mood', value: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  tracks,
  savedFolders,
  telemetry,
  onOpenSoundPath,
  onImportAudio,
  onImportFolder,
  onReconnectFolder,
  onPlayFeatured,
  onFilterSmart,
  onFilterTag,
}) => {
  const pendingFolders = savedFolders.filter((f) => f.permission === 'prompt');
  const total = tracks.length;
  const losslessCount = tracks.filter((t) => !t.isLossy).length;
  const ratio = total > 0 ? Math.round((losslessCount / total) * 100) : 100;

  const favCount = tracks.filter((t) => t.favorite).length;
  const recentCount = tracks.filter((t) => t.recent).length;
  const rediscoverCount = tracks.filter((t) => t.rediscover).length;

  const featured = tracks[0];

  const dotColorClass =
    telemetry.statusType === 'bit-perfect'
      ? 'bg-notora-gold'
      : telemetry.statusType === 'lossless'
      ? 'bg-notora-cream'
      : 'bg-notora-coral';

  const statusShort =
    telemetry.statusType === 'bit-perfect'
      ? 'Bit-Perfect'
      : telemetry.statusType === 'lossless'
      ? 'High-Res'
      : 'Converted';

  const statusTextColor =
    telemetry.statusType === 'bit-perfect'
      ? 'text-notora-gold'
      : telemetry.statusType === 'lossless'
      ? 'text-notora-cream'
      : 'text-notora-coral';

  const clockRateLabel =
    telemetry.outSampleRate >= 1000000
      ? `${(telemetry.outSampleRate / 1000000).toFixed(2)} MHz`
      : `${(telemetry.outSampleRate / 1000).toFixed(
          telemetry.outSampleRate % 1000 === 0 ? 0 : 1
        )} kHz`;

  const bitDepthLabel =
    telemetry.outBitDepth === 1 ? '1-bit PDM' : `${telemetry.outBitDepth}-bit PCM`;

  const eras = [
    { value: '2020s', label: '2020s Masters' },
    { value: '2010s', label: '2010s Studio' },
    { value: '2000s', label: '2000s SACD' },
    { value: '1990s', label: '1990s Analog' },
  ];

  const moods = [
    { value: 'Late Night Analog', desc: 'Warm tape & jazz' },
    { value: 'Reference Mastering', desc: 'Dynamic range DR14+' },
    { value: 'Acoustic & Chamber', desc: 'Natural hall decay' },
    { value: 'Ambient Textures', desc: 'Spatial & sub-harmonic' },
  ];

  return (
    <section className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-mono tracking-wider text-notora-muted">
            Bit-Perfect Audio Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-notora-cream mt-0.5 truncate">
            Listening Room
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenSoundPath}
          className="min-h-[44px] flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-notora-card border border-notora-border hover:border-notora-gold/50 transition text-left shrink-0 focus-visible:outline-2 focus-visible:outline-notora-gold"
        >
          <span className={`w-2 h-2 rounded-full ${dotColorClass} signal-dot-pulse shrink-0`} />
          <div className="leading-tight">
            <div className={`text-[11px] font-mono font-semibold ${statusTextColor}`}>
              {statusShort}
            </div>
            <div className="text-[11px] text-notora-muted truncate max-w-[110px] sm:max-w-[160px]">
              {telemetry.device.short}
            </div>
          </div>
        </button>
      </header>

      {/* Reconnect Saved Folders Banner (after refresh/reopen) */}
      {pendingFolders.length > 0 && (
        <div className="bg-notora-gold/12 border border-notora-gold/40 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-notora-gold/20 text-notora-gold flex items-center justify-center shrink-0">
              <FolderCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-notora-cream truncate">
                Saved Folder Location Ready to Reconnect
              </div>
              <div className="text-[11px] text-notora-muted truncate">
                {pendingFolders.map((f) => f.name).join(', ')} · Tap to restore playback
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onReconnectFolder(pendingFolders[0].id)}
            className="min-h-[40px] px-4 py-1.5 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs inline-flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reconnect</span>
          </button>
        </div>
      )}

      {/* Audiophile Telemetry Quick Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-notora-card/90 border border-notora-border rounded-2xl p-3.5">
          <div className="text-xs text-notora-muted">Master Library</div>
          <div className="text-lg font-mono font-semibold text-notora-cream mt-0.5 tabular-nums">
            {total} {total === 1 ? 'Track' : 'Tracks'}
          </div>
          <div className="text-[11px] font-mono text-notora-emerald mt-0.5">{ratio}% Lossless</div>
        </div>

        <div className="bg-notora-card/90 border border-notora-border rounded-2xl p-3.5">
          <div className="text-xs text-notora-muted">Output Clock</div>
          <div className="text-lg font-mono font-semibold text-notora-gold mt-0.5 tabular-nums">
            {clockRateLabel}
          </div>
          <div className="text-[11px] font-mono text-notora-muted mt-0.5">{bitDepthLabel}</div>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-notora-card/90 border border-notora-border rounded-2xl p-2.5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-notora-muted">Ingest Library</span>
            <span className="text-[10px] font-mono text-notora-dim">Hi-Res</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onImportAudio}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-notora-bg hover:bg-notora-elevated border border-notora-border hover:border-notora-gold/40 text-left transition flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-notora-gold shrink-0" />
              <span className="text-xs font-semibold text-notora-cream whitespace-nowrap">
                Files
              </span>
            </button>
            <button
              type="button"
              onClick={onImportFolder}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-notora-bg hover:bg-notora-elevated border border-notora-border hover:border-notora-gold/40 text-left transition flex items-center justify-center gap-1.5"
            >
              <FolderUp className="w-3.5 h-3.5 text-notora-gold shrink-0" />
              <span className="text-xs font-semibold text-notora-cream whitespace-nowrap">
                Folder
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Featured / Continue Listening Card */}
      {featured && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-notora-elevated via-notora-card to-notora-bg border border-notora-border p-4 sm:p-5">
          <div className="flex flex-col xs:flex-row sm:flex-row items-start sm:items-center gap-4">
            <img
              src={featured.cover}
              alt={`${featured.album} cover`}
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl shrink-0 shadow-lg object-cover border border-notora-border"
            />
            <div className="min-w-0 flex-1 w-full">
              <div className="text-[11px] font-mono text-notora-gold mb-1">
                Master Reference ·{' '}
                {featured.isDsd
                  ? 'DSD64 / 2.8 MHz'
                  : `${featured.codec} · ${featured.bitDepth}-bit/${Math.round(
                      featured.sampleRate / 1000
                    )} kHz`}
              </div>
              <h2 className="text-lg sm:text-xl font-semibold text-notora-cream truncate">
                {featured.title}
              </h2>
              <p className="text-xs sm:text-sm text-notora-muted truncate">
                {featured.artist} · {featured.album}
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-3">
                <button
                  type="button"
                  onClick={onPlayFeatured}
                  className="min-h-[44px] px-5 py-2 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs flex items-center gap-2 transition shadow-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-notora-cream"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Master</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Smart Collections */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-notora-muted">
            Smart Collections
          </h3>
          <span className="text-xs font-mono text-notora-dim">Dynamic</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onFilterSmart('favorites')}
            className="group min-h-[44px] bg-notora-card hover:bg-notora-elevated border border-notora-border rounded-2xl p-3.5 text-left transition flex sm:block items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-notora-gold"
          >
            <div className="flex sm:block items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-notora-gold/15 text-notora-gold flex items-center justify-center sm:mb-2.5 group-hover:scale-105 transition shrink-0">
                <Heart className="w-4 h-4 fill-current" />
              </div>
              <div>
                <div className="text-xs font-semibold text-notora-cream leading-snug">
                  All-time Favorites
                </div>
                <div className="text-[11px] font-mono text-notora-muted mt-0.5 sm:mt-1 tabular-nums">
                  {favCount} tracks
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onFilterSmart('recent')}
            className="group min-h-[44px] bg-notora-card hover:bg-notora-elevated border border-notora-border rounded-2xl p-3.5 text-left transition flex sm:block items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-notora-gold"
          >
            <div className="flex sm:block items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-notora-emerald/15 text-notora-emerald flex items-center justify-center sm:mb-2.5 group-hover:scale-105 transition shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-notora-cream leading-snug">
                  Playing Lately
                </div>
                <div className="text-[11px] font-mono text-notora-muted mt-0.5 sm:mt-1 tabular-nums">
                  {recentCount} tracks
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onFilterSmart('rediscover')}
            className="group min-h-[44px] bg-notora-card hover:bg-notora-elevated border border-notora-border rounded-2xl p-3.5 text-left transition flex sm:block items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-notora-gold"
          >
            <div className="flex sm:block items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-notora-coral/15 text-notora-coral flex items-center justify-center sm:mb-2.5 group-hover:scale-105 transition shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-notora-cream leading-snug">
                  To Rediscover
                </div>
                <div className="text-[11px] font-mono text-notora-muted mt-0.5 sm:mt-1 tabular-nums">
                  {rediscoverCount} gems
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Decade / Era Categorization */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-notora-muted">
            Decade / Era
          </h3>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap">
          {eras.map((era) => (
            <button
              key={era.value}
              type="button"
              onClick={() => onFilterTag('era', era.value)}
              className="min-h-[40px] shrink-0 px-4 py-2 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-border hover:border-notora-gold/50 text-xs font-mono text-notora-cream transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-notora-gold"
            >
              {era.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mood & Mastering Style */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-notora-muted">
            Mood & Mastering Style
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {moods.map((mood) => (
            <button
              key={mood.value}
              type="button"
              onClick={() => onFilterTag('mood', mood.value)}
              className="min-h-[48px] p-3.5 rounded-2xl bg-notora-card hover:bg-notora-elevated border border-notora-border text-left transition flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-notora-gold"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-notora-cream truncate">
                  {mood.value}
                </div>
                <div className="text-[11px] text-notora-muted mt-0.5 truncate">{mood.desc}</div>
              </div>
              <span className="text-notora-gold font-mono text-xs shrink-0">→</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
