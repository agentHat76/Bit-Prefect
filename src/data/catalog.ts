import { EqPresetKey, EqPresetSpec, OutputDeviceKey, OutputDeviceSpec, Track } from '../types/audio';

export const EQ_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_LABELS = ['31Hz', '62Hz', '125Hz', '250Hz', '500Hz', '1kHz', '2kHz', '4kHz', '8kHz', '16kHz'];

export const EQ_PRESETS: Record<Exclude<EqPresetKey, 'custom'>, EqPresetSpec> = {
  flat: { name: 'Flat Reference', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  hd650: { name: 'Sennheiser HD 650', gains: [3.2, 2.4, 0.8, -0.5, 0.0, 0.4, 1.2, 2.5, 1.8, 1.0] },
  sundara: { name: 'Hifiman Sundara', gains: [4.0, 2.5, 0.5, 0.0, -0.6, 1.4, -1.2, 0.8, 1.5, 0.5] },
  xm5: { name: 'Sony WH-1000XM5', gains: [-3.5, -2.8, -1.5, 0.5, 1.2, 1.8, 2.4, 1.5, 2.2, 3.0] },
  vinyl: { name: 'Warm Vinyl Tube', gains: [2.2, 1.8, 1.2, 0.5, 0.2, -0.4, -1.0, -1.8, -2.5, -3.2] },
  subbass: { name: 'Sub-Bass Lift', gains: [5.0, 3.8, 1.5, 0.0, 0.0, 0.0, 0.0, 0.5, 0.8, 0.5] },
};

export const OUTPUT_DEVICES: Record<OutputDeviceKey, OutputDeviceSpec> = {
  system: {
    name: 'System Audio Output (Auto-Detect)',
    short: 'System Audio',
    maxRate: 384000,
    maxBit: 32,
    dsdSupport: true,
    desc: 'Active OS / Android Hardware Audio Sink',
    isSystem: true,
  },
  fiio: {
    name: 'USB DAC: FiiO KA13 (32-bit / 384 kHz)',
    short: 'FiiO KA13',
    maxRate: 384000,
    maxBit: 32,
    dsdSupport: true,
    desc: 'Dual CS43131 DAC · Asynchronous USB Audio Class 2.0',
  },
  chord: {
    name: 'USB DAC: Chord Mojo 2 (32-bit / 768 kHz)',
    short: 'Chord Mojo 2',
    maxRate: 768000,
    maxBit: 32,
    dsdSupport: true,
    desc: 'WTA1 FPGA Pulse Array · UHD DSP Hardware Core',
  },
  wired: {
    name: 'Wired Reference Headphones (24-bit / 192 kHz)',
    short: 'Wired 3.5mm',
    maxRate: 192000,
    maxBit: 24,
    dsdSupport: false,
    desc: 'Direct Analog Line-Out · Low-Impedance Headphone Amp',
  },
  ldac: {
    name: 'Bluetooth LDAC 990 kbps (24-bit / 96 kHz)',
    short: 'BT LDAC',
    maxRate: 96000,
    maxBit: 24,
    dsdSupport: false,
    desc: 'Sony LDAC Adaptive Bitrate · Lossy perceptual BT transport',
  },
  monitors: {
    name: 'Built-in Studio Monitors (24-bit / 48 kHz)',
    short: 'OS Mixer 48k',
    maxRate: 48000,
    maxBit: 24,
    dsdSupport: false,
    desc: 'Shared Android AudioFlinger Mixer · Fixed 48.0 kHz clock domain',
  },
};

export function createProceduralCover(c1: string, c2: string, accent: string, symbol: string): string {
  const safeId = symbol.replace(/[^a-zA-Z0-9_-]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%">
    <defs>
      <linearGradient id="g_${safeId}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#g_${safeId})"/>
    <circle cx="100" cy="100" r="68" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="44" fill="none" stroke="${accent}" stroke-opacity="0.6" stroke-width="2"/>
    <path d="M40 140 Q100 50 160 140" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="100" cy="95" r="9" fill="${accent}"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateWaveformPeaks(seed: number, count = 72): number[] {
  const peaks: number[] = [];
  let s = seed * 9301 + 49297;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const rnd = s / 233280;
    const envelope = Math.sin((i / count) * Math.PI) * 0.55 + 0.45;
    peaks.push(Math.max(0.16, Math.min(0.98, (0.28 + rnd * 0.72) * envelope)));
  }
  return peaks;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function formatSampleRate(hz: number): string {
  if (hz >= 1000000) return `${(hz / 1000000).toFixed(4)} MHz`;
  return `${(hz / 1000).toFixed(hz % 1000 === 0 ? 0 : 1)} kHz`;
}

export const BUILTIN_TRACKS: Track[] = [
  {
    id: 'trk-1',
    title: 'Nocturne in Amber Tape',
    artist: 'Kaelen Vance Trio',
    album: 'Analog Sessions Vol. II',
    codec: 'FLAC',
    container: 'Free Lossless Audio Codec (libFLAC)',
    sampleRate: 192000,
    bitDepth: 24,
    bitrate: 5420,
    channels: 'Stereo',
    isLossy: false,
    isDsd: false,
    duration: 198,
    era: '2020s',
    mood: 'Late Night Analog',
    folder: '/Music/Hi-Res FLAC/Analog Sessions/',
    favorite: true,
    recent: true,
    rediscover: false,
    cover: createProceduralCover('#3D2B1F', '#181411', '#D4A359', 'amber'),
    peaks: generateWaveformPeaks(11),
    synthProfile: { root: 146.83, chord: [0, 3, 7, 10, 14], tempo: 72, timbre: 'rhodes' },
  },
  {
    id: 'trk-2',
    title: 'Kyoto Rain on Cedar',
    artist: 'Sora Takahashi',
    album: '1-Bit Direct Masters',
    codec: 'DSD64',
    container: 'Sony DSF 1-bit PDM Stream',
    sampleRate: 2822400,
    bitDepth: 1,
    bitrate: 5645,
    channels: 'Stereo',
    isLossy: false,
    isDsd: true,
    dsdRateLabel: 'DSD64 · 2.8224 MHz',
    duration: 224,
    era: '2020s',
    mood: 'Ambient Textures',
    folder: '/Music/DSD Masters/Sora Takahashi/',
    favorite: true,
    recent: true,
    rediscover: false,
    cover: createProceduralCover('#1F332D', '#121816', '#4E9F76', 'kyoto'),
    peaks: generateWaveformPeaks(22),
    synthProfile: { root: 130.81, chord: [0, 4, 7, 11, 14], tempo: 64, timbre: 'pad' },
  },
  {
    id: 'trk-3',
    title: 'Gold Leaf Reverie',
    artist: 'Clara Lindqvist Quartet',
    album: 'Stockholm Chamber Live',
    codec: 'FLAC',
    container: 'Free Lossless Audio Codec (libFLAC)',
    sampleRate: 96000,
    bitDepth: 24,
    bitrate: 2910,
    channels: 'Stereo',
    isLossy: false,
    isDsd: false,
    duration: 246,
    era: '2010s',
    mood: 'Acoustic & Chamber',
    folder: '/Music/Hi-Res FLAC/Stockholm Chamber/',
    favorite: true,
    recent: false,
    rediscover: true,
    cover: createProceduralCover('#3A2E25', '#1B1714', '#E5C185', 'gold'),
    peaks: generateWaveformPeaks(33),
    synthProfile: { root: 174.61, chord: [0, 4, 7, 9, 14], tempo: 84, timbre: 'chamber' },
  },
  {
    id: 'trk-4',
    title: 'Velvet Oscilloscope',
    artist: 'Maren & The Telemetry',
    album: 'Reference Mastering Suite',
    codec: 'WAV',
    container: 'RIFF WAVE Uncompressed PCM Float',
    sampleRate: 384000,
    bitDepth: 32,
    bitrate: 24576,
    channels: 'Stereo',
    isLossy: false,
    isDsd: false,
    duration: 185,
    era: '2020s',
    mood: 'Reference Mastering',
    folder: '/Music/Hi-Res FLAC/Reference Suite/',
    favorite: false,
    recent: true,
    rediscover: false,
    cover: createProceduralCover('#2A2438', '#15131B', '#D4A359', 'velvet'),
    peaks: generateWaveformPeaks(44),
    synthProfile: { root: 110.0, chord: [0, 3, 7, 10, 12], tempo: 96, timbre: 'analog' },
  },
  {
    id: 'trk-5',
    title: 'Blue Note Midnight 1998',
    artist: 'Marcus Thorne Quintet',
    album: 'Village Vanguard Remaster',
    codec: 'ALAC',
    container: 'Apple Lossless MP4 Container',
    sampleRate: 88200,
    bitDepth: 24,
    bitrate: 2640,
    channels: 'Stereo',
    isLossy: false,
    isDsd: false,
    duration: 212,
    era: '1990s',
    mood: 'Late Night Analog',
    folder: '/Music/Hi-Res FLAC/Classic Remasters/',
    favorite: false,
    recent: false,
    rediscover: true,
    cover: createProceduralCover('#262E3B', '#14171D', '#E2B46B', 'bluenote'),
    peaks: generateWaveformPeaks(55),
    synthProfile: { root: 164.81, chord: [0, 3, 7, 11, 14], tempo: 76, timbre: 'rhodes' },
  },
  {
    id: 'trk-6',
    title: 'Neon Highway Compression',
    artist: 'Echoes of 2004',
    album: 'FM Broadcast Archive',
    codec: 'MP3',
    container: 'MPEG-1 Audio Layer III (libmpg123)',
    sampleRate: 44100,
    bitDepth: 16,
    bitrate: 320,
    channels: 'Stereo',
    isLossy: true,
    isDsd: false,
    duration: 174,
    era: '2000s',
    mood: 'Reference Mastering',
    folder: '/Music/Compressed Archive/',
    favorite: false,
    recent: true,
    rediscover: false,
    cover: createProceduralCover('#3B2322', '#191212', '#E07A5F', 'neon'),
    peaks: generateWaveformPeaks(66),
    synthProfile: { root: 196.0, chord: [0, 5, 7, 10, 14], tempo: 112, timbre: 'analog' },
  },
];

export const FOLDER_DEFINITIONS = [
  { path: '/Music/Hi-Res FLAC/', desc: '24-bit / 88.2–384 kHz Studio Masters' },
  { path: '/Music/DSD Masters/', desc: '1-bit DSD64 / DSF Direct Transfers' },
  { path: '/Music/Compressed Archive/', desc: 'Legacy 320 kbps MP3 Rip Collection' },
  { path: '/Music/Imported/', desc: 'User Local Session Files' },
];
