import { EQ_PRESETS, OUTPUT_DEVICES, formatSampleRate } from '../data/catalog';
import {
  AppSettings,
  OutputDeviceSpec,
  SignalStatusType,
  SoundPathTelemetry,
  SystemAudioDevice,
  Track,
} from '../types/audio';

function resolveActiveDevice(
  settings: AppSettings,
  systemDevices: SystemAudioDevice[],
  labelsRedacted: boolean,
  systemSampleRate: number | null
): OutputDeviceSpec {
  if (settings.outputDevice !== 'system') {
    return OUTPUT_DEVICES[settings.outputDevice];
  }

  // Resolve the active system DAC / audiooutput device
  const matched =
    (settings.systemSinkId &&
      settings.systemSinkId !== 'auto' &&
      systemDevices.find((d) => d.deviceId === settings.systemSinkId)) ||
    systemDevices.find((d) => d.deviceId === 'default') ||
    systemDevices.find((d) => d.isExternalDac) ||
    systemDevices[0];

  const rateHz = systemSampleRate || 48000;
  const rateStr = formatSampleRate(rateHz);

  if (matched) {
    const shortName =
      matched.label.length > 22
        ? `${matched.label.slice(0, 20).trim()}…`
        : matched.label;
    return {
      name: matched.label,
      short: shortName,
      maxRate: Math.max(rateHz, matched.isExternalDac ? 384000 : 192000),
      maxBit: matched.isExternalDac ? 32 : 24,
      dsdSupport: matched.isExternalDac,
      desc: labelsRedacted
        ? `System Audio Endpoint (${rateStr}) · Grant audio access to reveal hardware DAC name`
        : `${
            matched.isExternalDac ? 'External / USB DAC' : 'System Audio Sink'
          } · Active OS Clock: ${rateStr}`,
      isSystem: true,
      sinkId: matched.deviceId,
      labelsRedacted,
    };
  }

  return {
    ...OUTPUT_DEVICES.system,
    name: `System Default Audio Output (${rateStr})`,
    short: 'System Audio',
    desc: `Active OS Audio Sink · Hardware Clock: ${rateStr}`,
    isSystem: true,
    labelsRedacted,
  };
}

export function computeSoundPathTelemetry(
  track: Track,
  settings: AppSettings,
  systemDevices: SystemAudioDevice[] = [],
  labelsRedacted = false,
  systemSampleRate: number | null = null
): SoundPathTelemetry {
  const device = resolveActiveDevice(
    settings,
    systemDevices,
    labelsRedacted,
    systemSampleRate
  );
  const { exclusiveDac, dsdMode, eqEnabled, replayGain } = settings;

  const activeDspModules: string[] = [];
  if (eqEnabled) {
    const hasEqDelta = settings.eqGains.some((g) => Math.abs(g) > 0.05);
    if (hasEqDelta) {
      const presetName =
        settings.eqPreset !== 'custom'
          ? EQ_PRESETS[settings.eqPreset]?.name
          : 'Custom Curve';
      activeDspModules.push(`10-Band EQ (${presetName || 'Custom'})`);
    }
    if (Math.abs(settings.preamp) > 0.05) {
      activeDspModules.push(
        `Pre-Amp (${settings.preamp > 0 ? '+' : ''}${settings.preamp} dB)`
      );
    }
    if (Math.abs(settings.balance) > 0.02) {
      activeDspModules.push(`Balance (${Math.round(settings.balance * 100)}%)`);
    }
  }
  if (replayGain) activeDspModules.push('ReplayGain (-2.5 dB)');

  const hasDsp = activeDspModules.length > 0;
  const isBtLossy =
    settings.outputDevice === 'ldac' ||
    /bluetooth|ldac|aptx|buds|airpods/i.test(device.name);
  const isOsMixerForced = !exclusiveDac || settings.outputDevice === 'monitors';

  let outSampleRate = track.isDsd
    ? dsdMode === 'pcm'
      ? 88200
      : track.sampleRate
    : track.sampleRate;
  let outBitDepth = track.isDsd ? (dsdMode === 'pcm' ? 24 : 1) : track.bitDepth;
  let resampled = false;
  let resampleReason = 'Direct hardware clock match — no resampling';

  if (isOsMixerForced) {
    const targetOsRate = systemSampleRate || 48000;
    outSampleRate = targetOsRate;
    outBitDepth = 24;
    if (track.sampleRate !== targetOsRate) {
      resampled = true;
      resampleReason = `Resampled ${formatSampleRate(track.sampleRate)} → ${formatSampleRate(
        targetOsRate
      )} by OS shared mixer`;
    }
  } else if (!track.isDsd && track.sampleRate > device.maxRate) {
    outSampleRate = device.maxRate;
    resampled = true;
    resampleReason = `Downsampled ${formatSampleRate(track.sampleRate)} → ${formatSampleRate(
      device.maxRate
    )} (DAC limit)`;
  } else if (track.isDsd && !device.dsdSupport) {
    outSampleRate = Math.min(176400, device.maxRate);
    outBitDepth = 24;
    resampled = true;
    resampleReason = `DSD decimated to PCM 24-bit / ${formatSampleRate(
      outSampleRate
    )} (DAC lacks native DSD)`;
  }

  let statusType: SignalStatusType = 'bit-perfect';
  if (track.isLossy || hasDsp || resampled || isBtLossy) {
    statusType = 'converted';
  } else if (!exclusiveDac) {
    statusType = 'lossless';
  }

  return {
    track,
    device,
    statusType,
    hasDsp,
    activeDspModules,
    resampled,
    resampleReason,
    outSampleRate,
    outBitDepth,
    exclusiveDac,
    dsdMode,
  };
}
