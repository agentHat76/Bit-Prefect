import React from 'react';
import { Check, Palette, RefreshCw, RotateCcw } from 'lucide-react';
import { EQ_LABELS, EQ_PRESETS, OUTPUT_DEVICES } from '../data/catalog';
import { THEME_PRESETS } from '../data/themes';
import {
  AppSettings,
  DsdMode,
  EqPresetKey,
  OutputDeviceKey,
  SoundPathTelemetry,
  SystemAudioDevice,
  ThemeId,
} from '../types/audio';

interface SettingsViewProps {
  settings: AppSettings;
  telemetry: SoundPathTelemetry;
  systemDevices: SystemAudioDevice[];
  labelsRedacted: boolean;
  onOpenSoundPath: () => void;
  onChangeOutputDevice: (device: OutputDeviceKey, systemSinkId?: string) => void;
  onDetectSystemDac: () => void;
  onToggleSetting: (key: 'exclusiveDac' | 'gapless' | 'eqEnabled' | 'replayGain') => void;
  onChangeDsdMode: (mode: DsdMode) => void;
  onApplyEqPreset: (preset: Exclude<EqPresetKey, 'custom'>) => void;
  onUpdateEqBand: (idx: number, val: number) => void;
  onUpdatePreamp: (val: number) => void;
  onUpdateBalance: (val: number) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onChangeCustomAccent: (hex: string | undefined) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  telemetry,
  systemDevices,
  labelsRedacted,
  onOpenSoundPath,
  onChangeOutputDevice,
  onDetectSystemDac,
  onToggleSetting,
  onChangeDsdMode,
  onApplyEqPreset,
  onUpdateEqBand,
  onUpdatePreamp,
  onUpdateBalance,
  onSelectTheme,
  onChangeCustomAccent,
}) => {
  const statusLabel =
    telemetry.statusType === 'bit-perfect'
      ? 'BIT-PERFECT'
      : telemetry.statusType === 'lossless'
      ? 'HIGH-RES'
      : 'CONVERTED';

  const statusColor =
    telemetry.statusType === 'bit-perfect'
      ? 'text-notora-gold'
      : telemetry.statusType === 'lossless'
      ? 'text-notora-cream'
      : 'text-notora-coral';

  const balancePct = Math.round(settings.balance * 100);
  const balanceText =
    balancePct === 0
      ? 'Center (0%)'
      : balancePct < 0
      ? `L ${Math.abs(balancePct)}%`
      : `R ${balancePct}%`;

  const renderSwitch = (
    checked: boolean,
    label: string,
    onClick: () => void
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onClick}
      className={`w-12 h-7 rounded-full p-0.5 transition-colors flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-notora-gold ${
        checked ? 'bg-notora-gold justify-end' : 'bg-notora-border justify-start'
      }`}
    >
      <span
        className={`w-6 h-6 rounded-full shadow transition-transform ${
          checked ? 'bg-notora-on-accent' : 'bg-notora-cream'
        }`}
      />
    </button>
  );

  const selectValue =
    settings.outputDevice === 'system'
      ? `system:${settings.systemSinkId || 'default'}`
      : settings.outputDevice;

  const activeThemePreset =
    THEME_PRESETS.find((t) => t.id === settings.themeId) || THEME_PRESETS[0];

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-notora-cream">
            Audio & Appearance
          </h1>
          <p className="text-xs text-notora-muted mt-0.5">
            Hardware routing, parametric EQ & custom themes
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSoundPath}
          className="min-h-[44px] px-4 py-2 rounded-full bg-notora-elevated border border-notora-gold/40 text-xs font-mono text-notora-gold hover:bg-notora-gold/10 transition whitespace-nowrap"
        >
          Inspect Path →
        </button>
      </header>

      {/* Custom Themes (12 Presets + Custom Accent Color) */}
      <div className="bg-notora-card border border-notora-border rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-notora-gold/15 text-notora-gold flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-notora-cream">
                Custom Themes
              </h2>
              <p className="text-xs text-notora-muted">
                {THEME_PRESETS.length} calibrated audiophile palettes
              </p>
            </div>
          </div>

          {/* Optional Custom Accent Fine-Tuning */}
          <div className="flex items-center gap-2">
            <label className="min-h-[38px] px-3 py-1.5 rounded-full bg-notora-bg border border-notora-border hover:border-notora-gold/50 text-[11px] font-mono text-notora-cream flex items-center gap-2 cursor-pointer">
              <span>Accent</span>
              <input
                type="color"
                aria-label="Custom theme accent color"
                value={settings.customAccent || activeThemePreset.colors.gold}
                onChange={(e) => onChangeCustomAccent(e.target.value)}
                className="w-5 h-5 rounded-full border-0 bg-transparent p-0 cursor-pointer"
              />
            </label>
            {settings.customAccent && (
              <button
                type="button"
                onClick={() => onChangeCustomAccent(undefined)}
                title="Reset custom accent"
                aria-label="Reset custom accent color"
                className="min-w-[38px] min-h-[38px] rounded-full bg-notora-bg border border-notora-border text-notora-muted hover:text-notora-cream flex items-center justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {THEME_PRESETS.map((theme) => {
            const active = settings.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => onSelectTheme(theme.id)}
                aria-pressed={active}
                className={`text-left rounded-2xl p-3 border transition flex flex-col justify-between gap-2.5 min-h-[92px] ${
                  active
                    ? 'bg-notora-elevated border-notora-gold ring-1 ring-notora-gold/40'
                    : 'bg-notora-bg/75 border-notora-border hover:border-notora-border-light'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <div className="flex items-center -space-x-1">
                    <span
                      className="w-4 h-4 rounded-full border border-black/25"
                      style={{ backgroundColor: theme.colors.bg }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/25"
                      style={{ backgroundColor: theme.colors.card }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/25"
                      style={{ backgroundColor: theme.colors.cream }}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-black/25"
                      style={{ backgroundColor: theme.colors.gold }}
                    />
                  </div>
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-notora-gold text-notora-on-accent flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-semibold text-notora-cream truncate">
                    {theme.name}
                  </div>
                  <div className="text-[10px] text-notora-muted truncate">{theme.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hardware Output & Exclusive USB DAC Routing */}
      <div className="bg-notora-card border border-notora-border rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-notora-cream">
              Output Hardware & USB DAC
            </h2>
            <p className="text-xs text-notora-muted">
              Select physical sink & exclusive clock control
            </p>
          </div>
          <span className={`text-xs font-mono font-semibold shrink-0 ${statusColor}`}>
            {statusLabel}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="outputDeviceSelect"
              className="text-[11px] font-mono uppercase tracking-wider text-notora-muted block"
            >
              Active Physical Endpoint
            </label>
            <button
              type="button"
              onClick={onDetectSystemDac}
              className="text-[11px] font-mono text-notora-gold hover:underline flex items-center gap-1 min-h-[28px]"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{labelsRedacted ? 'Detect DAC Name' : 'Rescan System DACs'}</span>
            </button>
          </div>
          <select
            id="outputDeviceSelect"
            value={selectValue}
            onChange={(e) => {
              const val = e.target.value;
              if (val.startsWith('system:')) {
                onChangeOutputDevice('system', val.slice('system:'.length));
              } else {
                onChangeOutputDevice(val as OutputDeviceKey);
              }
            }}
            className="w-full min-h-[44px] bg-notora-bg border border-notora-border focus:border-notora-gold rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm text-notora-cream outline-none"
          >
            <optgroup label="Detected System Audio Outputs">
              {systemDevices.length > 0 ? (
                systemDevices.map((d) => (
                  <option key={d.deviceId} value={`system:${d.deviceId}`}>
                    {d.isExternalDac ? `System DAC: ${d.label}` : `System: ${d.label}`}
                  </option>
                ))
              ) : (
                <option value="system:default">System Default Audio Output</option>
              )}
            </optgroup>
            <optgroup label="Reference DAC Profiles">
              {(Object.keys(OUTPUT_DEVICES) as OutputDeviceKey[])
                .filter((k) => k !== 'system')
                .map((key) => (
                  <option key={key} value={key}>
                    {OUTPUT_DEVICES[key].name}
                  </option>
                ))}
            </optgroup>
          </select>
        </div>

        {/* Exclusive USB DAC Mode */}
        <div className="flex items-center justify-between pt-3 border-t border-notora-border gap-3">
          <div className="pr-2">
            <div className="text-xs sm:text-sm font-medium text-notora-cream">
              Exclusive USB DAC Mode
            </div>
            <div className="text-[11px] text-notora-muted">
              Bypass Android AudioFlinger & match hardware clock 1:1
            </div>
          </div>
          {renderSwitch(settings.exclusiveDac, 'Exclusive USB DAC Mode', () =>
            onToggleSetting('exclusiveDac')
          )}
        </div>

        {/* DSD Transport Mode */}
        <div className="flex items-center justify-between pt-3 border-t border-notora-border gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-notora-cream">
              DSD Transport Mode
            </div>
            <div className="text-[11px] text-notora-muted">1-bit PDM stream handling</div>
          </div>
          <select
            aria-label="DSD Transport Mode"
            value={settings.dsdMode}
            onChange={(e) => onChangeDsdMode(e.target.value as DsdMode)}
            className="min-h-[40px] bg-notora-bg border border-notora-border rounded-xl px-3 py-1.5 text-xs font-mono text-notora-cream outline-none"
          >
            <option value="native">Native DSD</option>
            <option value="dop">DoP (DSD over PCM)</option>
            <option value="pcm">PCM Decimation</option>
          </select>
        </div>

        {/* Gapless Playback */}
        <div className="flex items-center justify-between pt-3 border-t border-notora-border gap-3">
          <div>
            <div className="text-xs sm:text-sm font-medium text-notora-cream">
              Gapless Ring-Buffer Playback
            </div>
            <div className="text-[11px] text-notora-muted">
              Zero-millisecond cross-track transitions
            </div>
          </div>
          {renderSwitch(settings.gapless, 'Gapless Ring-Buffer Playback', () =>
            onToggleSetting('gapless')
          )}
        </div>
      </div>

      {/* 10-Band Precision Equalizer */}
      <div className="bg-notora-card border border-notora-border rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-notora-cream">
              10-Band Precision Equalizer
            </h2>
            <p className="text-xs text-notora-muted">Real-time WebAudio Biquad DSP chain</p>
          </div>
          <button
            type="button"
            onClick={() => onToggleSetting('eqEnabled')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-mono border transition whitespace-nowrap ${
              settings.eqEnabled
                ? 'bg-notora-coral/15 text-notora-coral border-notora-coral/40'
                : 'bg-notora-bg text-notora-muted border-notora-border'
            }`}
          >
            {settings.eqEnabled ? 'DSP: ACTIVE' : 'DSP: BYPASSED'}
          </button>
        </div>

        {/* AutoEQ Headphone Profiles & Preamp */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="eqPresetSelect"
              className="text-[10px] font-mono uppercase tracking-wider text-notora-muted block mb-1.5"
            >
              AutoEQ / Curve Preset
            </label>
            <select
              id="eqPresetSelect"
              value={settings.eqPreset === 'custom' ? 'flat' : settings.eqPreset}
              onChange={(e) =>
                onApplyEqPreset(e.target.value as Exclude<EqPresetKey, 'custom'>)
              }
              className="w-full min-h-[44px] bg-notora-bg border border-notora-border rounded-xl px-3 py-2 text-xs text-notora-cream outline-none"
            >
              {(
                Object.keys(EQ_PRESETS) as Exclude<EqPresetKey, 'custom'>[]
              ).map((key) => (
                <option key={key} value={key}>
                  {EQ_PRESETS[key].name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-center">
            <div className="flex justify-between text-[11px] font-mono uppercase tracking-wider text-notora-muted mb-2">
              <span>Pre-Amp Gain</span>
              <span className="text-notora-gold tabular-nums">
                {settings.preamp > 0 ? '+' : ''}
                {settings.preamp.toFixed(1)} dB
              </span>
            </div>
            <input
              aria-label="Pre-Amp Gain"
              type="range"
              min="-12"
              max="12"
              step="0.5"
              value={settings.preamp}
              onChange={(e) => onUpdatePreamp(parseFloat(e.target.value))}
              className="notora-slider w-full h-2"
            />
          </div>
        </div>

        {/* 10 Frequency Sliders */}
        <div className="bg-notora-bg/80 border border-notora-border rounded-2xl p-3 sm:p-4 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[440px] gap-1">
            {EQ_LABELS.map((label, idx) => {
              const val = settings.eqGains[idx] ?? 0;
              return (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <span className="text-[10px] font-mono text-notora-gold tabular-nums">
                    {val > 0 ? '+' : ''}
                    {val.toFixed(1)}
                  </span>
                  <div className="eq-slider-wrap">
                    <input
                      aria-label={`${label} band gain`}
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={val}
                      onChange={(e) => onUpdateEqBand(idx, parseFloat(e.target.value))}
                      className="notora-slider"
                    />
                  </div>
                  <span className="text-[10px] font-mono text-notora-muted">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stereo Balance & ReplayGain */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-notora-border">
          <div>
            <div className="flex justify-between text-[11px] font-mono text-notora-muted mb-2">
              <span>Stereo Balance</span>
              <span className="text-notora-cream tabular-nums">{balanceText}</span>
            </div>
            <input
              aria-label="Stereo Balance"
              type="range"
              min="-1"
              max="1"
              step="0.05"
              value={settings.balance}
              onChange={(e) => onUpdateBalance(parseFloat(e.target.value))}
              className="notora-slider w-full h-2"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div>
              <div className="text-xs font-medium text-notora-cream">ReplayGain</div>
              <div className="text-[11px] text-notora-muted">Album loudness norm</div>
            </div>
            {renderSwitch(settings.replayGain, 'ReplayGain', () =>
              onToggleSetting('replayGain')
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
