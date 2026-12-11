export type NavTab = 'home' | 'library' | 'playlists' | 'settings';
export type LibrarySubTab = 'songs' | 'albums' | 'artists' | 'folders';
export type RepeatMode = 'off' | 'all' | 'one';
export type VisualizerMode = 'spectrum' | 'oscilloscope';
export type DsdMode = 'native' | 'dop' | 'pcm';
export type OutputDeviceKey = 'system' | 'fiio' | 'chord' | 'wired' | 'ldac' | 'monitors';
export type EqPresetKey = 'flat' | 'hd650' | 'sundara' | 'xm5' | 'vinyl' | 'subbass' | 'custom';
export type SignalStatusType = 'bit-perfect' | 'lossless' | 'converted';
export type ThemeId =
  | 'amber-tube'
  | 'midnight-oled'
  | 'mcintosh-glass'
  | 'walkman-copper'
  | 'studio-slate'
  | 'racing-green'
  | 'burgundy-vinyl'
  | 'tokyo-sakura'
  | 'nordic-moss'
  | 'monochrome-ref'
  | 'warm-paper'
  | 'silver-studio';

export interface ThemePreset {
  id: ThemeId;
  name: string;
  subtitle: string;
  isLight?: boolean;
  colors: {
    bg: string;
    rail: string;
    sheet: string;
    card: string;
    elevated: string;
    border: string;
    borderLight: string;
    cream: string;
    muted: string;
    dim: string;
    gold: string;
    goldHover: string;
    onAccent: string;
    emerald: string;
    coral: string;
  };
}

export interface SystemAudioDevice {
  deviceId: string;
  label: string;
  groupId: string;
  isExternalDac: boolean;
}

export interface SynthProfile {
  root: number;
  chord: number[];
  tempo: number;
  timbre: 'rhodes' | 'pad' | 'chamber' | 'analog';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  codec: string;
  container: string;
  sampleRate: number;
  bitDepth: number;
  bitrate: number;
  channels: string;
  isLossy: boolean;
  isDsd: boolean;
  dsdRateLabel?: string;
  duration: number;
  era: string;
  mood: string;
  folder: string;
  favorite: boolean;
  recent: boolean;
  rediscover: boolean;
  cover: string;
  peaks: number[];
  objectUrl?: string;
  synthProfile?: SynthProfile;
  savedFolderId?: string;
  relativePath?: string;
  needsReconnect?: boolean;
}

export type SavedFolderSourceKind = 'directory-handle' | 'webkitdirectory' | 'files';

export type SavedFolderPermission = 'granted' | 'prompt' | 'cached' | 'unavailable';

export interface SavedFolderSummary {
  id: string;
  name: string;
  folderPath: string;
  addedAt: number;
  trackCount: number;
  sourceKind: SavedFolderSourceKind;
  permission: SavedFolderPermission;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
}

export interface LibraryFilter {
  type: 'smart' | 'era' | 'mood' | 'folder';
  value: string;
  label: string;
}

export interface AppSettings {
  themeId: ThemeId;
  customAccent?: string;
  outputDevice: OutputDeviceKey;
  systemSinkId: string;
  exclusiveDac: boolean;
  dsdMode: DsdMode;
  gapless: boolean;
  eqEnabled: boolean;
  eqPreset: EqPresetKey;
  eqGains: number[];
  preamp: number;
  balance: number;
  replayGain: boolean;
}

export interface OutputDeviceSpec {
  name: string;
  short: string;
  maxRate: number;
  maxBit: number;
  dsdSupport: boolean;
  desc: string;
  isSystem?: boolean;
  sinkId?: string;
  labelsRedacted?: boolean;
}

export interface EqPresetSpec {
  name: string;
  gains: number[];
}

export interface SoundPathTelemetry {
  track: Track;
  device: OutputDeviceSpec;
  statusType: SignalStatusType;
  hasDsp: boolean;
  activeDspModules: string[];
  resampled: boolean;
  resampleReason: string;
  outSampleRate: number;
  outBitDepth: number;
  exclusiveDac: boolean;
  dsdMode: DsdMode;
}
