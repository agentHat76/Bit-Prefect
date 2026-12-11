import { EQ_FREQUENCIES } from '../data/catalog';
import { AppSettings, SystemAudioDevice, Track } from '../types/audio';

type EndedCallback = () => void;

const DAC_REGEX =
  /usb|dac|fiio|chord|ifi|qudelix|dragonfly|moondrop|hiby|shanling|topping|schiit|smsl|scarlett|focusrite|audient|apogee|rme|headphone|external|dongle|aux|line out|spdif|optical|hdmi|bluetooth|ldac|aptx|buds|airpods/i;

export function cleanSystemDeviceLabel(rawLabel: string): string {
  return rawLabel
    .replace(/^Default\s*-\s*/i, '')
    .replace(/^Communications\s*-\s*/i, '')
    .trim();
}

export async function enumerateSystemAudioOutputs(): Promise<{
  devices: SystemAudioDevice[];
  labelsRedacted: boolean;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.enumerateDevices !== 'function'
  ) {
    return { devices: [], labelsRedacted: false };
  }

  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    const outputs = all.filter((d) => d.kind === 'audiooutput');
    const hasLabels = outputs.some((d) => d.label && d.label.trim().length > 0);

    const mapped: SystemAudioDevice[] = outputs.map((d, idx) => {
      const cleaned = d.label ? cleanSystemDeviceLabel(d.label) : '';
      const label =
        cleaned ||
        (d.deviceId === 'default'
          ? 'System Default Audio Output'
          : `Audio Output Endpoint ${idx + 1}`);
      return {
        deviceId: d.deviceId,
        label,
        groupId: d.groupId,
        isExternalDac: Boolean(cleaned && DAC_REGEX.test(cleaned)),
      };
    });

    // Deduplicate identical cleaned labels while preserving 'default' or specific deviceIds
    return {
      devices: mapped,
      labelsRedacted: outputs.length > 0 && !hasLabels,
    };
  } catch {
    return { devices: [], labelsRedacted: false };
  }
}

export async function requestAndDetectSystemOutputs(): Promise<{
  devices: SystemAudioDevice[];
  labelsRedacted: boolean;
  pickedDeviceId?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices) {
    return { devices: [], labelsRedacted: false };
  }

  // Prefer selectAudioOutput() when supported (Chromium desktop speaker/DAC picker)
  const md = navigator.mediaDevices as MediaDevices & {
    selectAudioOutput?: (opts?: { deviceId?: string }) => Promise<MediaDeviceInfo>;
  };

  if (typeof md.selectAudioOutput === 'function') {
    try {
      const chosen = await md.selectAudioOutput();
      const result = await enumerateSystemAudioOutputs();
      return { ...result, pickedDeviceId: chosen.deviceId };
    } catch {
      // User dismissed picker or blocked — fall back to enumerate
    }
  }

  // Standard Web API unlock on Android & desktop browsers: brief audio stream unlocks device labels
  if (typeof navigator.mediaDevices.getUserMedia === 'function') {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      // Permission declined — still re-enumerate whatever is visible
    }
  }

  return enumerateSystemAudioOutputs();
}

class NotoraAudioEngine {
  public ctx: AudioContext | null = null;
  public analyser: AnalyserNode | null = null;
  private preampNode: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private pannerNode: StereoPannerNode | GainNode | null = null;
  private masterGain: GainNode | null = null;
  public htmlAudio: HTMLAudioElement | null = null;
  private mediaElementSource: MediaElementAudioSourceNode | null = null;
  private synthTimer: ReturnType<typeof setInterval> | null = null;
  private synthStep = 0;
  public isUsingFile = false;
  private isPlaying = false;
  private onEndedCb: EndedCallback | null = null;

  public setOnEnded(cb: EndedCallback) {
    this.onEndedCb = cb;
  }

  public getContextSampleRate(): number | null {
    return this.ctx?.sampleRate ?? null;
  }

  public async setOutputSinkId(sinkId: string): Promise<boolean> {
    const targetId = !sinkId || sinkId === 'auto' ? '' : sinkId;
    let updated = false;

    if (this.ctx) {
      const ctxWithSink = this.ctx as AudioContext & {
        setSinkId?: (id: string) => Promise<void>;
      };
      if (typeof ctxWithSink.setSinkId === 'function') {
        try {
          await ctxWithSink.setSinkId(targetId);
          updated = true;
        } catch {
          // ignore unsupported sinkId errors
        }
      }
    }

    if (this.htmlAudio) {
      const audioWithSink = this.htmlAudio as HTMLAudioElement & {
        setSinkId?: (id: string) => Promise<void>;
      };
      if (typeof audioWithSink.setSinkId === 'function') {
        try {
          await audioWithSink.setSinkId(targetId);
          updated = true;
        } catch {
          // ignore
        }
      }
    }

    return updated;
  }

  public init(settings: AppSettings) {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.preampNode = this.ctx.createGain();
    this.preampNode.gain.value = 1.0;

    this.eqFilters = EQ_FREQUENCIES.map((freq, idx) => {
      const filter = this.ctx!.createBiquadFilter();
      filter.type =
        idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = freq;
      filter.Q.value = 1.41;
      filter.gain.value = 0;
      return filter;
    });

    this.pannerNode = this.ctx.createStereoPanner
      ? this.ctx.createStereoPanner()
      : this.ctx.createGain();

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.78;

    let prevNode: AudioNode = this.preampNode;
    this.eqFilters.forEach((f) => {
      prevNode.connect(f);
      prevNode = f;
    });
    prevNode.connect(this.pannerNode);
    this.pannerNode.connect(this.analyser);
    this.analyser.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.htmlAudio = new Audio();
    this.htmlAudio.crossOrigin = 'anonymous';
    this.htmlAudio.addEventListener('ended', () => {
      this.onEndedCb?.();
    });

    this.mediaElementSource = this.ctx.createMediaElementSource(this.htmlAudio);
    this.mediaElementSource.connect(this.preampNode);

    this.applyDspSettings(settings);
    if (settings.outputDevice === 'system' && settings.systemSinkId) {
      void this.setOutputSinkId(settings.systemSinkId);
    }
  }

  public applyDspSettings(settings: AppSettings) {
    if (!this.ctx || !this.preampNode) return;
    const { eqEnabled, eqGains, preamp, balance, replayGain } = settings;
    const rgOffsetDb = replayGain ? -2.5 : 0;
    const effectivePreampDb = eqEnabled ? preamp + rgOffsetDb : rgOffsetDb;
    this.preampNode.gain.setTargetAtTime(
      Math.pow(10, effectivePreampDb / 20),
      this.ctx.currentTime,
      0.02
    );

    this.eqFilters.forEach((filter, i) => {
      const g = eqEnabled ? (eqGains[i] ?? 0) : 0;
      filter.gain.setTargetAtTime(g, this.ctx!.currentTime, 0.02);
    });

    if (this.pannerNode && 'pan' in this.pannerNode) {
      const b = eqEnabled ? balance : 0;
      (this.pannerNode as StereoPannerNode).pan.setTargetAtTime(b, this.ctx.currentTime, 0.02);
    }
  }

  public startPlayback(track: Track, currentTime: number, settings: AppSettings) {
    this.init(settings);
    this.stopAllSources();
    this.isPlaying = true;

    if (track.objectUrl && this.htmlAudio) {
      this.isUsingFile = true;
      if (this.htmlAudio.src !== track.objectUrl) {
        this.htmlAudio.src = track.objectUrl;
      }
      this.htmlAudio.currentTime = currentTime;
      void this.htmlAudio.play().catch(() => {});
    } else {
      this.isUsingFile = false;
      this.synthStep = Math.floor(currentTime * 2);
      this.triggerSynthChord(track);
      const intervalMs = Math.round((60 / (track.synthProfile?.tempo || 76)) * 1000 * 2);
      this.synthTimer = setInterval(() => {
        if (!this.isPlaying) return;
        this.synthStep++;
        this.triggerSynthChord(track);
      }, intervalMs);
    }
  }

  public stopAllSources() {
    this.isPlaying = false;
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.htmlAudio && !this.htmlAudio.paused) {
      this.htmlAudio.pause();
    }
  }

  public seek(seconds: number) {
    if (this.isUsingFile && this.htmlAudio) {
      this.htmlAudio.currentTime = Math.max(0, seconds);
    }
  }

  private triggerSynthChord(track: Track) {
    if (!this.ctx || !this.preampNode || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const profile = track.synthProfile || {
      root: 146.83,
      chord: [0, 3, 7, 10, 14],
      tempo: 72,
      timbre: 'rhodes' as const,
    };
    const progressionOffsets = [0, -2, 3, -5];
    const rootShift = progressionOffsets[this.synthStep % progressionOffsets.length];
    const baseFreq = profile.root * Math.pow(2, rootShift / 12);

    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(baseFreq * 0.5, now);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.14, now + 0.12);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    subOsc.connect(subGain);
    subGain.connect(this.preampNode);
    subOsc.start(now);
    subOsc.stop(now + 2.5);

    profile.chord.forEach((semitone, idx) => {
      if (!this.ctx || !this.preampNode) return;
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();
      const voiceFilter = this.ctx.createBiquadFilter();

      const freq = baseFreq * Math.pow(2, semitone / 12);
      osc.type =
        profile.timbre === 'analog'
          ? 'sawtooth'
          : profile.timbre === 'pad'
          ? 'triangle'
          : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4.5, now);

      voiceFilter.type = 'lowpass';
      voiceFilter.frequency.setValueAtTime(profile.timbre === 'analog' ? 1400 : 2800, now);
      voiceFilter.frequency.exponentialRampToValueAtTime(650, now + 2.4);

      const peak = 0.055 / Math.sqrt(idx + 1);
      voiceGain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      voiceGain.gain.exponentialRampToValueAtTime(peak, now + idx * 0.04 + 0.15);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(voiceFilter);
      voiceFilter.connect(voiceGain);
      voiceGain.connect(this.preampNode);

      osc.start(now + idx * 0.04);
      osc.stop(now + 2.7);
    });
  }
}

export const audioEngine = new NotoraAudioEngine();
