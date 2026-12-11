import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Disc3,
  FolderUp,
  Heart,
  Home,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Sliders,
} from 'lucide-react';
import {
  audioEngine,
  enumerateSystemAudioOutputs,
  requestAndDetectSystemOutputs,
} from '../audio/audioEngine';
import {
  FSADirHandle,
  FSAFileHandle,
  StoredFolderRecord,
  StoredTrackRecord,
  buildFolderSummaries,
  getStoredFolderById,
  hashString,
  loadPersistedLibrary,
  queryDirPermission,
  removeSavedFolderFromDb,
  requestDirPermission,
  saveFolderAndTracksToDb,
  walkDirectoryHandle,
} from '../audio/libraryStorage';
import { computeSoundPathTelemetry } from '../audio/telemetry';
import {
  BUILTIN_TRACKS,
  EQ_PRESETS,
  OUTPUT_DEVICES,
  createProceduralCover,
  generateWaveformPeaks,
} from '../data/catalog';
import { applyThemeToDocument, getThemeById } from '../data/themes';
import {
  AppSettings,
  DsdMode,
  EqPresetKey,
  LibraryFilter,
  LibrarySubTab,
  NavTab,
  OutputDeviceKey,
  Playlist,
  RepeatMode,
  SavedFolderSourceKind,
  SavedFolderSummary,
  SystemAudioDevice,
  ThemeId,
  Track,
  VisualizerMode,
} from '../types/audio';
import { HomeView } from './HomeView';
import { LibraryView } from './LibraryView';
import { NowPlayingPanel } from './NowPlayingPanel';
import { PlaylistModal, PlaylistModalState } from './PlaylistModal';
import { PlaylistsView } from './PlaylistsView';
import { SettingsView } from './SettingsView';
import { SoundPathModal } from './SoundPathModal';

const STORAGE_KEY_SETTINGS = 'notora_settings_v1';
const STORAGE_KEY_PLAYLISTS = 'notora_playlists_v1';
const STORAGE_KEY_FAVORITES = 'notora_favorites_v1';

const DEFAULT_SETTINGS: AppSettings = {
  themeId: 'amber-tube',
  customAccent: undefined,
  outputDevice: 'system',
  systemSinkId: 'default',
  exclusiveDac: true,
  dsdMode: 'native',
  gapless: true,
  eqEnabled: false,
  eqPreset: 'flat',
  eqGains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  preamp: 0,
  balance: 0,
  replayGain: false,
};

const DEFAULT_PLAYLISTS: Playlist[] = [
  { id: 'pl-1', name: 'DAC Reference Test', trackIds: ['trk-1', 'trk-2', 'trk-4'] },
  { id: 'pl-2', name: 'Late Night Vinyl Warmth', trackIds: ['trk-1', 'trk-3', 'trk-5'] },
];

export const NotoraPlayer: React.FC = () => {
  // Hydrate persisted favorites, playlists & settings
  const [tracks, setTracks] = useState<Track[]>(() => {
    try {
      const savedFavs = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITES) || 'null');
      if (Array.isArray(savedFavs)) {
        return BUILTIN_TRACKS.map((t) => ({ ...t, favorite: savedFavs.includes(t.id) }));
      }
    } catch {
      // ignore
    }
    return BUILTIN_TRACKS;
  });

  const [playlists, setPlaylists] = useState<Playlist[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PLAYLISTS) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return DEFAULT_PLAYLISTS;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_SETTINGS) || 'null');
      if (saved && typeof saved === 'object') {
        if (!saved.systemSinkId) {
          return { ...DEFAULT_SETTINGS, ...saved, outputDevice: 'system', systemSinkId: 'default' };
        }
        return { ...DEFAULT_SETTINGS, ...saved };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [queueTrackIds, setQueueTrackIds] = useState<string[]>(() =>
    tracks.map((t) => t.id)
  );
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>('songs');
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter | null>(null);
  const [activePlaylistId, setActivePlaylistId] = useState<string>(playlists[0]?.id || 'pl-1');
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('spectrum');

  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isSoundPathOpen, setIsSoundPathOpen] = useState(false);
  const [playlistModal, setPlaylistModal] = useState<PlaylistModalState>({ type: 'closed' });
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  const [systemDevices, setSystemDevices] = useState<SystemAudioDevice[]>([]);
  const [labelsRedacted, setLabelsRedacted] = useState(false);
  const [systemSampleRate, setSystemSampleRate] = useState<number | null>(null);
  const [savedFolders, setSavedFolders] = useState<SavedFolderSummary[]>([]);

  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const m3uInputRef = useRef<HTMLInputElement | null>(null);
  const lastTickRef = useRef<number | null>(null);

  const currentTrack = tracks[currentTrackIndex] || tracks[0];

  const queueTracks = useMemo(() => {
    const map = new Map(tracks.map((t) => [t.id, t]));
    const resolved = queueTrackIds.map((id) => map.get(id)).filter(Boolean) as Track[];
    return resolved.length > 0 ? resolved : tracks;
  }, [tracks, queueTrackIds]);

  const telemetry = useMemo(
    () =>
      computeSoundPathTelemetry(
        currentTrack,
        settings,
        systemDevices,
        labelsRedacted,
        systemSampleRate
      ),
    [currentTrack, settings, systemDevices, labelsRedacted, systemSampleRate]
  );

  // Apply custom theme CSS variables & persist settings
  useEffect(() => {
    applyThemeToDocument(settings.themeId || 'amber-tube', settings.customAccent);
  }, [settings.themeId, settings.customAccent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PLAYLISTS, JSON.stringify(playlists));
    } catch {
      // ignore
    }
  }, [playlists]);

  useEffect(() => {
    try {
      const favIds = tracks.filter((t) => t.favorite).map((t) => t.id);
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favIds));
    } catch {
      // ignore
    }
  }, [tracks]);

  const showToast = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Enumerate system audio output devices & listen for USB DAC hot-plug events
  const refreshSystemDevices = useCallback(async () => {
    const res = await enumerateSystemAudioOutputs();
    setSystemDevices(res.devices);
    setLabelsRedacted(res.labelsRedacted);
    const rate = audioEngine.getContextSampleRate();
    if (rate) setSystemSampleRate(rate);
  }, []);

  const handleDetectSystemDac = useCallback(async () => {
    const res = await requestAndDetectSystemOutputs();
    setSystemDevices(res.devices);
    setLabelsRedacted(res.labelsRedacted);
    const rate = audioEngine.getContextSampleRate();
    if (rate) setSystemSampleRate(rate);

    if (res.pickedDeviceId) {
      setSettings((prev) => ({
        ...prev,
        outputDevice: 'system',
        systemSinkId: res.pickedDeviceId!,
      }));
      void audioEngine.setOutputSinkId(res.pickedDeviceId);
      const picked = res.devices.find((d) => d.deviceId === res.pickedDeviceId);
      showToast(`Active Sink: ${picked?.label || 'System Audio Output'}`);
    } else if (!res.labelsRedacted && res.devices.length > 0) {
      const preferred =
        res.devices.find((d) => d.isExternalDac) ||
        res.devices.find((d) => d.deviceId === 'default') ||
        res.devices[0];
      setSettings((prev) => ({
        ...prev,
        outputDevice: 'system',
        systemSinkId: preferred.deviceId,
      }));
      void audioEngine.setOutputSinkId(preferred.deviceId);
      showToast(`Detected system sink: ${preferred.label}`);
    } else {
      showToast('System audio labels restricted by browser permission');
    }
  }, [showToast]);

  useEffect(() => {
    void refreshSystemDevices();
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.addEventListener) {
      const onChange = () => {
        void refreshSystemDevices();
      };
      navigator.mediaDevices.addEventListener('devicechange', onChange);
      return () => navigator.mediaDevices.removeEventListener('devicechange', onChange);
    }
  }, [refreshSystemDevices]);

  useEffect(() => {
    const rate = audioEngine.getContextSampleRate();
    if (rate && rate !== systemSampleRate) {
      setSystemSampleRate(rate);
    }
  }, [isPlaying, systemSampleRate]);

  const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {
        // ignore
      }
    }
  };

  // Load & Play Track (auto-reconnects saved folder handle if permission prompt is needed)
  const loadTrack = useCallback(
    (index: number, autoPlay = true) => {
      if (index < 0 || index >= tracks.length) return;
      const target = tracks[index];
      setCurrentTrackIndex(index);
      setCurrentTime(0);
      setTracks((prev) => prev.map((t, i) => (i === index ? { ...t, recent: true } : t)));

      if (autoPlay) {
        if (!target.objectUrl && !target.synthProfile) {
          setIsPlaying(false);
          audioEngine.stopAllSources();
          if (target.savedFolderId) {
            void reconnectSavedFolderRef.current?.(target.savedFolderId, target.id);
          } else {
            showToast('File location disconnected — tap Folder to reconnect');
          }
          return;
        }
        setIsPlaying(true);
        audioEngine.startPlayback(target, 0, settings);
      } else {
        setIsPlaying(false);
        audioEngine.stopAllSources();
      }
    },
    [tracks, settings, showToast]
  );

  const handleNext = useCallback(() => {
    triggerHaptic();
    if (!queueTracks.length) return;
    const currentQIdx = queueTracks.findIndex((t) => t.id === currentTrack.id);
    let nextQIdx: number;
    if (shuffle && queueTracks.length > 1) {
      do {
        nextQIdx = Math.floor(Math.random() * queueTracks.length);
      } while (nextQIdx === currentQIdx);
    } else {
      nextQIdx = currentQIdx >= 0 ? (currentQIdx + 1) % queueTracks.length : 0;
    }
    const nextTrack = queueTracks[nextQIdx];
    const realIdx = tracks.findIndex((t) => t.id === nextTrack.id);
    if (realIdx >= 0) loadTrack(realIdx, true);
  }, [shuffle, queueTracks, currentTrack.id, tracks, loadTrack]);

  const handlePrev = useCallback(() => {
    triggerHaptic();
    if (currentTime > 4) {
      setCurrentTime(0);
      audioEngine.seek(0);
      return;
    }
    if (!queueTracks.length) return;
    const currentQIdx = queueTracks.findIndex((t) => t.id === currentTrack.id);
    const prevQIdx =
      currentQIdx >= 0
        ? (currentQIdx - 1 + queueTracks.length) % queueTracks.length
        : queueTracks.length - 1;
    const prevTrack = queueTracks[prevQIdx];
    const realIdx = tracks.findIndex((t) => t.id === prevTrack.id);
    if (realIdx >= 0) loadTrack(realIdx, true);
  }, [currentTime, queueTracks, currentTrack.id, tracks, loadTrack]);

  const handleTrackEnded = useCallback(() => {
    if (repeatMode === 'one') {
      setCurrentTime(0);
      audioEngine.seek(0);
      audioEngine.startPlayback(currentTrack, 0, settings);
      return;
    }
    const currentQIdx = queueTracks.findIndex((t) => t.id === currentTrack.id);
    if (repeatMode === 'off' && currentQIdx === queueTracks.length - 1 && !shuffle) {
      setIsPlaying(false);
      audioEngine.stopAllSources();
      return;
    }
    handleNext();
  }, [repeatMode, currentTrack, settings, queueTracks, shuffle, handleNext]);

  const handleSelectQueueTrack = useCallback(
    (trackId: string) => {
      const realIdx = tracks.findIndex((t) => t.id === trackId);
      if (realIdx >= 0) {
        triggerHaptic();
        loadTrack(realIdx, true);
      }
    },
    [tracks, loadTrack]
  );

  const handleMoveQueueTrack = useCallback(
    (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      const baseIds = queueTracks.map((t) => t.id);
      if (target < 0 || target >= baseIds.length) return;
      [baseIds[idx], baseIds[target]] = [baseIds[target], baseIds[idx]];
      setQueueTrackIds(baseIds);
    },
    [queueTracks]
  );

  const handleRemoveQueueTrack = useCallback(
    (idx: number) => {
      const baseIds = queueTracks.map((t) => t.id);
      if (baseIds.length <= 1 || idx < 0 || idx >= baseIds.length) return;
      const removedId = baseIds[idx];
      baseIds.splice(idx, 1);
      setQueueTrackIds(baseIds);
      if (removedId === currentTrack.id && baseIds.length > 0) {
        const nextId = baseIds[Math.min(idx, baseIds.length - 1)];
        const realIdx = tracks.findIndex((t) => t.id === nextId);
        if (realIdx >= 0) loadTrack(realIdx, isPlaying);
      }
    },
    [queueTracks, currentTrack.id, tracks, loadTrack, isPlaying]
  );

  const handlePlayAlbum = useCallback(
    (albumTracks: Track[], startIndexInAlbum = 0) => {
      if (!albumTracks.length) return;
      setQueueTrackIds(albumTracks.map((t) => t.id));
      const target = albumTracks[startIndexInAlbum] || albumTracks[0];
      const realIdx = tracks.findIndex((t) => t.id === target.id);
      if (realIdx >= 0) loadTrack(realIdx, true);
    },
    [tracks, loadTrack]
  );

  useEffect(() => {
    audioEngine.setOnEnded(handleTrackEnded);
  }, [handleTrackEnded]);

  const togglePlayPause = useCallback(() => {
    triggerHaptic();
    if (isPlaying) {
      setIsPlaying(false);
      audioEngine.stopAllSources();
    } else {
      if (!currentTrack.objectUrl && !currentTrack.synthProfile) {
        if (currentTrack.savedFolderId) {
          void reconnectSavedFolderRef.current?.(currentTrack.savedFolderId, currentTrack.id);
        } else {
          showToast('File location disconnected — tap Folder to reconnect');
        }
        return;
      }
      setIsPlaying(true);
      audioEngine.startPlayback(currentTrack, currentTime, settings);
    }
  }, [isPlaying, currentTrack, currentTime, settings, showToast]);

  const handleSeek = useCallback(
    (seconds: number) => {
      const clamped = Math.max(0, Math.min(seconds, currentTrack.duration));
      setCurrentTime(clamped);
      audioEngine.seek(clamped);
    },
    [currentTrack.duration]
  );

  // Playback progress loop
  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (audioEngine.isUsingFile && audioEngine.htmlAudio) {
        setCurrentTime(audioEngine.htmlAudio.currentTime || 0);
      } else {
        const dt = lastTickRef.current ? (now - lastTickRef.current) / 1000 : 0.016;
        setCurrentTime((prev) => {
          const next = prev + dt;
          if (next >= currentTrack.duration) {
            setTimeout(() => handleTrackEnded(), 0);
            return currentTrack.duration;
          }
          return next;
        });
      }
      lastTickRef.current = now;
      rafId = requestAnimationFrame(tick);
    };

    lastTickRef.current = performance.now();
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, currentTrack.duration, handleTrackEnded]);

  // Android MediaSession Integration (lockscreen & notification shade controls)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [{ src: currentTrack.cover, sizes: '200x200', type: 'image/svg+xml' }],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (!isPlaying) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (isPlaying) togglePlayPause();
      });
      navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
      navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    } catch {
      // ignore if unsupported in sandbox
    }
  }, [currentTrack, isPlaying, togglePlayPause, handlePrev, handleNext]);

  // Android Back-Button & Escape Key dismissal for sheets/modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (playlistModal.type !== 'closed') setPlaylistModal({ type: 'closed' });
        else if (isSoundPathOpen) setIsSoundPathOpen(false);
        else if (isNowPlayingOpen) setIsNowPlayingOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playlistModal, isSoundPathOpen, isNowPlayingOpen]);

  // Apply DSP changes immediately
  useEffect(() => {
    audioEngine.applyDspSettings(settings);
  }, [settings]);

  const reconnectSavedFolderRef = useRef<
    ((folderId: string, trackIdToPlay?: string, isRescan?: boolean) => Promise<void>) | null
  >(null);

  const SUPPORTED_AUDIO_EXTS = useMemo(
    () =>
      new Set([
        'FLAC',
        'WAV',
        'AIFF',
        'AIF',
        'DSF',
        'DFF',
        'APE',
        'ALAC',
        'MP3',
        'M4A',
        'AAC',
        'OGG',
        'OPUS',
        'WMA',
      ]),
    []
  );

  // Build Track + StoredTrackRecord entries from files and optional handles
  const buildImportedTracks = useCallback(
    async (
      audioEntries: { file: File; fileHandle?: FSAFileHandle; relativePath: string }[],
      savedFolderId: string,
      existingTracksMap: Map<string, Track>,
      savedFavsSet: Set<string>
    ): Promise<{ tracks: Track[]; records: StoredTrackRecord[] }> => {
      const buildOne = async (
        {
          file,
          fileHandle,
          relativePath,
        }: { file: File; fileHandle?: FSAFileHandle; relativePath: string },
        idx: number
      ): Promise<{ track: Track; record: StoredTrackRecord }> => {
        const ext = file.name.split('.').pop()?.toUpperCase() || 'AUDIO';
        const objectUrl = URL.createObjectURL(file);
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        const parts = baseName.split(' - ');
        const artist = parts.length > 1 ? parts[0].trim() : 'Local Audio File';
        const title = parts.length > 1 ? parts.slice(1).join(' - ').trim() : baseName;

        const cleanRel = relativePath.replace(/^\/+/, '');
        const segments = cleanRel.split('/').filter(Boolean);
        const dirSegments = segments.length > 1 ? segments.slice(0, -1) : [];
        const folderPath =
          dirSegments.length > 0 ? `/${dirSegments.join('/')}/` : '/Music/Imported/';
        const inferredAlbum =
          dirSegments.length > 0
            ? dirSegments[dirSegments.length - 1]
            : 'Imported Hi-Res Storage';

        const identityKey = cleanRel
          ? `${folderPath}|${cleanRel}`
          : `${file.name}|${file.size}|${file.lastModified}`;
        const deterministicId = `local-${hashString(identityKey)}`;
        const prevTrack = existingTracksMap.get(deterministicId);

        const duration =
          prevTrack?.duration && prevTrack.duration > 0
            ? prevTrack.duration
            : await new Promise<number>((resolve) => {
                const tempAudio = new Audio(objectUrl);
                const timer = setTimeout(() => resolve(180), 1500);
                tempAudio.addEventListener('loadedmetadata', () => {
                  clearTimeout(timer);
                  resolve(
                    isFinite(tempAudio.duration) && tempAudio.duration > 0
                      ? Math.round(tempAudio.duration)
                      : 180
                  );
                });
                tempAudio.addEventListener('error', () => {
                  clearTimeout(timer);
                  resolve(180);
                });
              });

        const isLossless = ['FLAC', 'WAV', 'AIFF', 'AIF', 'DSF', 'DFF', 'APE', 'ALAC'].includes(
          ext
        );
        const estBitrate = Math.round((file.size * 8) / Math.max(1, duration) / 1000);
        const coverSeed = hashString(deterministicId);

        const track: Track = {
          id: deterministicId,
          title,
          artist,
          album: inferredAlbum,
          codec: ext,
          container: `Local ${ext} File (${(file.size / (1024 * 1024)).toFixed(1)} MB)`,
          sampleRate: isLossless ? 96000 : 44100,
          bitDepth: isLossless ? 24 : 16,
          bitrate: estBitrate || (isLossless ? 2400 : 320),
          channels: 'Stereo',
          isLossy: !isLossless,
          isDsd: ['DSF', 'DFF'].includes(ext),
          duration,
          era: '2020s',
          mood: 'Reference Mastering',
          folder: folderPath,
          favorite: prevTrack?.favorite ?? savedFavsSet.has(deterministicId),
          recent: true,
          rediscover: false,
          objectUrl,
          cover:
            prevTrack?.cover ||
            createProceduralCover('#2F2821', '#161513', '#D4A359', `loc${coverSeed}`),
          peaks: prevTrack?.peaks || generateWaveformPeaks((file.size % 99) + 7 + idx),
          savedFolderId,
          relativePath: cleanRel || file.name,
          needsReconnect: false,
        };

        const record: StoredTrackRecord = {
          id: deterministicId,
          track: { ...track, objectUrl: undefined },
          savedFolderId,
          relativePath: cleanRel || file.name,
          fileHandle,
          // Store file blob in IndexedDB only when no FileSystemHandle is available
          cachedFile: fileHandle ? undefined : file,
          addedAt: Date.now() - idx,
        };

        return { track, record };
      };

      const builtTracks: Track[] = [];
      const builtRecords: StoredTrackRecord[] = [];
      for (let start = 0; start < audioEntries.length; start += 8) {
        const batch = audioEntries.slice(start, start + 8);
        const results = await Promise.all(
          batch.map((entry, offset) => buildOne(entry, start + offset))
        );
        results.forEach(({ track, record }) => {
          builtTracks.push(track);
          builtRecords.push(record);
        });
      }

      return { tracks: builtTracks, records: builtRecords };
    },
    []
  );

  // Restore saved folders & tracks from IndexedDB on mount / page refresh
  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      const { folders, trackRecords } = await loadPersistedLibrary();
      if (cancelled || (!folders.length && !trackRecords.length)) return;

      let savedFavIds: string[] = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITES) || 'null');
        if (Array.isArray(parsed)) savedFavIds = parsed;
      } catch {
        // ignore
      }
      const savedFavSet = new Set(savedFavIds);
      const existingTrackMap = new Map<string, Track>();
      trackRecords.forEach((r) => existingTrackMap.set(r.id, r.track));

      const folderStatusMap = new Map<string, StoredFolderRecord>();
      folders.forEach((f) => folderStatusMap.set(f.id, f));

      const restoredTracks: Track[] = [];
      const rewalkedFolderIds = new Set<string>();

      // Auto-rehydrate any directory-handle folder that already has 'granted' permission
      for (const folder of folders) {
        if (folder.sourceKind === 'directory-handle' && folder.handle) {
          const perm = await queryDirPermission(folder.handle);
          if (perm === 'granted') {
            try {
              const walked = await walkDirectoryHandle(folder.handle, folder.name);
              const audioOnly = walked.filter(({ file }) => {
                const ext = file.name.split('.').pop()?.toUpperCase() || '';
                return file.type.startsWith('audio/') || SUPPORTED_AUDIO_EXTS.has(ext);
              });
              const { tracks: built, records } = await buildImportedTracks(
                audioOnly,
                folder.id,
                existingTrackMap,
                savedFavSet
              );
              restoredTracks.push(...built);
              rewalkedFolderIds.add(folder.id);
              const updatedFolder: StoredFolderRecord = {
                ...folder,
                trackCount: built.length,
              };
              folderStatusMap.set(folder.id, updatedFolder);
              void saveFolderAndTracksToDb(updatedFolder, records);
            } catch {
              // Fall back to stored track metadata marked as needing reconnect
            }
          }
        }
      }

      // Restore remaining saved track records (fileHandles, cached blobs, or prompt-pending tracks)
      for (const rec of trackRecords) {
        if (rec.savedFolderId && rewalkedFolderIds.has(rec.savedFolderId)) {
          continue;
        }
        let objectUrl: string | undefined;
        let needsReconnect = false;

        if (rec.fileHandle) {
          const perm = await queryDirPermission(rec.fileHandle as unknown as FSADirHandle);
          if (perm === 'granted') {
            try {
              const file = await rec.fileHandle.getFile();
              objectUrl = URL.createObjectURL(file);
            } catch {
              needsReconnect = true;
            }
          } else {
            needsReconnect = true;
          }
        } else if (rec.cachedFile) {
          objectUrl = URL.createObjectURL(rec.cachedFile);
        } else {
          needsReconnect = true;
        }

        restoredTracks.push({
          ...rec.track,
          favorite: savedFavSet.has(rec.track.id) || rec.track.favorite,
          objectUrl,
          savedFolderId: rec.savedFolderId,
          relativePath: rec.relativePath,
          needsReconnect,
        });
      }

      if (cancelled || !restoredTracks.length) {
        const summaries = await buildFolderSummaries(Array.from(folderStatusMap.values()));
        if (!cancelled) setSavedFolders(summaries);
        return;
      }

      const dedupedMap = new Map<string, Track>();
      restoredTracks.forEach((t) => {
        if (!dedupedMap.has(t.id)) dedupedMap.set(t.id, t);
      });
      const uniqueRestored = Array.from(dedupedMap.values());

      setTracks((prev) => {
        const restoredIds = new Set(uniqueRestored.map((t) => t.id));
        const keptBuiltins = prev.filter((t) => !restoredIds.has(t.id));
        return [...uniqueRestored, ...keptBuiltins];
      });
      setQueueTrackIds((prev) => {
        const restoredIds = uniqueRestored.map((t) => t.id);
        const set = new Set(restoredIds);
        return [...restoredIds, ...prev.filter((id) => !set.has(id))];
      });

      const summaries = await buildFolderSummaries(Array.from(folderStatusMap.values()));
      if (!cancelled) {
        setSavedFolders(summaries);
      }
    };

    void restore();
    return () => {
      cancelled = true;
    };
  }, [SUPPORTED_AUDIO_EXTS, buildImportedTracks]);

  // Local Audio File & Recursive Folder Ingestion + Persistence
  const ingestAudioFiles = async (
    input:
      | FileList
      | { file: File; fileHandle?: FSAFileHandle; relativePath?: string }[]
      | null,
    options?: {
      rootHandle?: FSADirHandle;
      sourceKind?: SavedFolderSourceKind;
      autoPlayFirst?: boolean;
      playTrackId?: string;
    }
  ) => {
    if (!input) return;
    const entries: { file: File; fileHandle?: FSAFileHandle; relativePath: string }[] =
      Array.isArray(input)
        ? input.map((item) => ({
            file: item.file,
            fileHandle: item.fileHandle,
            relativePath:
              item.relativePath ||
              (item.file as File & { webkitRelativePath?: string }).webkitRelativePath ||
              '',
          }))
        : Array.from(input).map((file) => ({
            file,
            relativePath:
              (file as File & { webkitRelativePath?: string }).webkitRelativePath || '',
          }));

    if (!entries.length) return;

    const audioEntries = entries.filter(({ file }) => {
      const ext = file.name.split('.').pop()?.toUpperCase() || '';
      return file.type.startsWith('audio/') || SUPPORTED_AUDIO_EXTS.has(ext);
    });

    if (audioEntries.length === 0) {
      showToast('No supported audio files detected');
      return;
    }

    const firstRel = audioEntries[0].relativePath.replace(/^\/+/, '');
    const rootSegment = firstRel.split('/').filter(Boolean)[0];
    const rootName = options?.rootHandle?.name || rootSegment || 'Imported Audio Files';
    const rootFolderPath = options?.rootHandle
      ? `/${options.rootHandle.name}/`
      : rootSegment
      ? `/${rootSegment}/`
      : '/Music/Imported/';
    const sourceKind: SavedFolderSourceKind =
      options?.sourceKind ||
      (options?.rootHandle
        ? 'directory-handle'
        : rootSegment
        ? 'webkitdirectory'
        : 'files');
    const savedFolderId = `folder-${hashString(`${sourceKind}:${rootFolderPath}`)}`;

    const existingMap = new Map(tracks.map((t) => [t.id, t]));
    const savedFavSet = new Set(tracks.filter((t) => t.favorite).map((t) => t.id));

    const { tracks: newTracks, records } = await buildImportedTracks(
      audioEntries,
      savedFolderId,
      existingMap,
      savedFavSet
    );

    const folderRecord: StoredFolderRecord = {
      id: savedFolderId,
      name: rootName,
      folderPath: rootFolderPath,
      addedAt: Date.now(),
      trackCount: newTracks.length,
      sourceKind,
      handle: options?.rootHandle,
    };

    const persistResult = await saveFolderAndTracksToDb(folderRecord, records);
    const { folders: allFolders } = await loadPersistedLibrary();
    setSavedFolders(await buildFolderSummaries(allFolders));

    const newIds = new Set(newTracks.map((t) => t.id));
    const remainingTracks = tracks.filter(
      (t) => t.savedFolderId !== savedFolderId && !newIds.has(t.id)
    );
    const updated = [...newTracks, ...remainingTracks];

    setTracks(updated);
    setQueueTrackIds((prev) => {
      const kept = prev.filter(
        (id) => !newIds.has(id) && remainingTracks.some((rt) => rt.id === id)
      );
      return [...newTracks.map((t) => t.id), ...kept];
    });

    const targetTrackId = options?.playTrackId;
    const playIdx = targetTrackId
      ? updated.findIndex((t) => t.id === targetTrackId)
      : 0;
    const resolvedIdx = playIdx >= 0 ? playIdx : 0;

    if (options?.autoPlayFirst !== false) {
      setCurrentTrackIndex(resolvedIdx);
      setCurrentTime(0);
      setIsPlaying(true);
      audioEngine.startPlayback(updated[resolvedIdx], 0, settings);
    }

    if (persistResult.quotaExceeded && !options?.rootHandle) {
      showToast(
        `Loaded ${newTracks.length} files (browser storage full — use Folder button to link location without copying)`
      );
    } else {
      showToast(
        `Saved "${rootName}" & loaded ${newTracks.length} audio file${
          newTracks.length > 1 ? 's' : ''
        }`
      );
    }
  };

  // Reconnect or Rescan a saved folder location by ID (1-tap permission prompt after reopen)
  const reconnectSavedFolder = useCallback(
    async (folderId: string, trackIdToPlay?: string, isRescan = false) => {
      const folder = await getStoredFolderById(folderId);
      if (!folder || !folder.handle) {
        showToast('Select folder again to re-link file access');
        folderInputRef.current?.click();
        return;
      }

      const granted = await requestDirPermission(folder.handle);
      if (!granted) {
        showToast(`Permission needed to access "${folder.name}"`);
        return;
      }

      try {
        const collected = await walkDirectoryHandle(folder.handle, folder.name);
        await ingestAudioFiles(collected, {
          rootHandle: folder.handle,
          sourceKind: 'directory-handle',
          autoPlayFirst: Boolean(trackIdToPlay) || !isRescan,
          playTrackId: trackIdToPlay,
        });
      } catch {
        showToast(`Could not read "${folder.name}" — re-select folder`);
      }
    },
    [showToast]
  );

  useEffect(() => {
    reconnectSavedFolderRef.current = reconnectSavedFolder;
  }, [reconnectSavedFolder]);

  const handleRemoveSavedFolder = useCallback(
    async (folderId: string) => {
      const removedIds = await removeSavedFolderFromDb(folderId);
      const removedSet = new Set(removedIds);

      tracks.forEach((t) => {
        if ((t.savedFolderId === folderId || removedSet.has(t.id)) && t.objectUrl) {
          try {
            URL.revokeObjectURL(t.objectUrl);
          } catch {
            // ignore
          }
        }
      });

      const nextTracks = tracks.filter(
        (t) => t.savedFolderId !== folderId && !removedSet.has(t.id)
      );
      const safeTracks = nextTracks.length > 0 ? nextTracks : BUILTIN_TRACKS;
      setTracks(safeTracks);
      setQueueTrackIds((prev) =>
        prev.filter((id) => safeTracks.some((t) => t.id === id))
      );

      if (
        currentTrack.savedFolderId === folderId ||
        removedSet.has(currentTrack.id)
      ) {
        setCurrentTrackIndex(0);
        setCurrentTime(0);
        setIsPlaying(false);
        audioEngine.stopAllSources();
      }

      const { folders } = await loadPersistedLibrary();
      setSavedFolders(await buildFolderSummaries(folders));
      showToast('Removed saved folder location');
    },
    [tracks, currentTrack, showToast]
  );

  // Import individual audio files (prefers showOpenFilePicker for persistent handles, falls back to <input>)
  const handleTriggerAudioImport = async () => {
    const win = window as unknown as {
      showOpenFilePicker?: (opts?: {
        multiple?: boolean;
        types?: { description: string; accept: Record<string, string[]> }[];
      }) => Promise<FSAFileHandle[]>;
    };

    if (typeof win.showOpenFilePicker === 'function') {
      try {
        const handles = await win.showOpenFilePicker({
          multiple: true,
          types: [
            {
              description: 'Audio Files',
              accept: {
                'audio/*': [
                  '.flac',
                  '.wav',
                  '.aiff',
                  '.aif',
                  '.dsf',
                  '.dff',
                  '.ape',
                  '.alac',
                  '.mp3',
                  '.m4a',
                  '.aac',
                  '.ogg',
                  '.opus',
                  '.wma',
                ],
              },
            },
          ],
        });
        const collected = await Promise.all(
          handles.map(async (fh) => ({
            file: await fh.getFile(),
            fileHandle: fh,
            relativePath: fh.name,
          }))
        );
        await ingestAudioFiles(collected, { sourceKind: 'files' });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
        // Fallback to <input type="file"> when blocked in iframe or unsupported
      }
    }

    audioInputRef.current?.click();
  };

  // All-Folder Import: uses showDirectoryPicker recursively & saves folder handle, falls back to webkitdirectory input
  const handleTriggerFolderImport = async () => {
    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: string }) => Promise<FSADirHandle>;
    };

    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const rootHandle = await win.showDirectoryPicker({ mode: 'read' });
        const collected = await walkDirectoryHandle(rootHandle, rootHandle.name);
        await ingestAudioFiles(collected, {
          rootHandle,
          sourceKind: 'directory-handle',
        });
        return;
      } catch (err) {
        if ((err as DOMException)?.name === 'AbortError') return;
        // Fallback to webkitdirectory input (e.g. inside iframe or unsupported Android WebView)
      }
    }

    folderInputRef.current?.click();
  };

  // Recursive Drag & Drop handler supporting both dropped files and dropped folders
  const collectDroppedFiles = async (
    items: DataTransferItemList
  ): Promise<{ file: File; relativePath: string }[]> => {
    type WebkitEntry = {
      isFile: boolean;
      isDirectory: boolean;
      name: string;
      fullPath?: string;
      file?: (cb: (f: File) => void) => void;
      createReader?: () => { readEntries: (cb: (entries: WebkitEntry[]) => void) => void };
    };

    const results: { file: File; relativePath: string }[] = [];

    const readEntry = async (entry: WebkitEntry, pathPrefix: string) => {
      if (entry.isFile && entry.file) {
        const file = await new Promise<File>((resolve) => entry.file!(resolve));
        results.push({ file, relativePath: `${pathPrefix}/${entry.name}` });
      } else if (entry.isDirectory && entry.createReader) {
        const reader = entry.createReader();
        let batch: WebkitEntry[] = [];
        do {
          batch = await new Promise<WebkitEntry[]>((resolve) => reader.readEntries(resolve));
          for (const child of batch) {
            await readEntry(child, `${pathPrefix}/${entry.name}`);
          }
        } while (batch.length > 0);
      }
    };

    const entries: WebkitEntry[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i] as DataTransferItem & { webkitGetAsEntry?: () => WebkitEntry | null };
      const entry = item.webkitGetAsEntry?.();
      if (entry) entries.push(entry);
    }

    for (const entry of entries) {
      await readEntry(entry, '');
    }
    return results;
  };

  // M3U Import / Export
  const handleM3UImport = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      let plName = file.name.replace(/\.[^/.]+$/, '');
      const matchedIds: string[] = [];

      lines.forEach((line) => {
        if (line.startsWith('#PLAYLIST:')) {
          plName = line.replace('#PLAYLIST:', '').trim();
        } else if (!line.startsWith('#')) {
          const lower = line.toLowerCase();
          const found = tracks.find(
            (t) => lower.includes(t.title.toLowerCase()) || lower.includes(t.id.toLowerCase())
          );
          if (found && !matchedIds.includes(found.id)) matchedIds.push(found.id);
        }
      });

      const newPl: Playlist = {
        id: `pl-${Date.now()}`,
        name: plName,
        trackIds: matchedIds.length ? matchedIds : [tracks[0].id, tracks[1].id].filter(Boolean),
      };
      setPlaylists((prev) => [...prev, newPl]);
      setActivePlaylistId(newPl.id);
      setActiveTab('playlists');
      showToast(`Imported .M3U playlist "${plName}" (${newPl.trackIds.length} tracks)`);
    };
    reader.readAsText(file);
  };

  const exportPlaylistM3U = (playlistId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;
    const lines = ['#EXTM3U', `#PLAYLIST:${pl.name}`];
    pl.trackIds.forEach((tid) => {
      const trk = tracks.find((t) => t.id === tid);
      if (trk) {
        lines.push(`#EXTINF:${trk.duration},${trk.artist} - ${trk.title}`);
        lines.push(`${trk.folder}${trk.artist} - ${trk.title}.${trk.codec.toLowerCase()}`);
      }
    });
    const blob = new Blob([lines.join('\n')], { type: 'audio/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pl.name.replace(/\s+/g, '_')}.m3u8`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported "${pl.name}.m3u8"`);
  };

  const toggleFavoriteById = (trackId: string) => {
    const target = tracks.find((t) => t.id === trackId);
    if (!target) return;
    const nextFav = !target.favorite;
    setTracks((prev) =>
      prev.map((t) => (t.id === trackId ? { ...t, favorite: nextFav } : t))
    );
    showToast(nextFav ? `Added "${target.title}" to Favorites` : 'Removed from Favorites');
  };

  const progressPct =
    currentTrack.duration > 0
      ? Math.min(100, Math.max(0, (currentTime / currentTrack.duration) * 100))
      : 0;
  const ringCircumference = 125.66;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'library', label: 'Library', icon: <Music className="w-5 h-5" /> },
    { id: 'playlists', label: 'Playlists', icon: <ListMusic className="w-5 h-5" /> },
    { id: 'settings', label: 'Audio', icon: <Sliders className="w-5 h-5" /> },
  ];

  const dotColorClass =
    telemetry.statusType === 'bit-perfect'
      ? 'bg-notora-gold'
      : telemetry.statusType === 'lossless'
      ? 'bg-notora-cream'
      : 'bg-notora-coral';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer?.items?.length) {
          void collectDroppedFiles(e.dataTransfer.items).then((collected) => {
            if (collected.length > 0) {
              void ingestAudioFiles(collected);
            } else if (e.dataTransfer?.files?.length) {
              void ingestAudioFiles(e.dataTransfer.files);
            }
          });
        } else if (e.dataTransfer?.files?.length) {
          void ingestAudioFiles(e.dataTransfer.files);
        }
      }}
      className={`relative w-full h-[100dvh] bg-notora-bg text-notora-cream overflow-hidden flex flex-col md:flex-row transition-shadow ${
        isDraggingOver ? 'ring-2 ring-inset ring-notora-gold' : ''
      }`}
    >
      {/* Hidden File & Folder Pickers */}
      <input
        ref={audioInputRef}
        type="file"
        multiple
        accept="audio/*,.flac,.wav,.aiff,.aif,.dsf,.dff,.ape,.mp3,.m4a,.aac,.ogg,.opus,.wma"
        className="hidden"
        onChange={(e) => {
          void ingestAudioFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={(el) => {
          folderInputRef.current = el;
          if (el) {
            el.setAttribute('webkitdirectory', '');
            el.setAttribute('directory', '');
          }
        }}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void ingestAudioFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={m3uInputRef}
        type="file"
        accept=".m3u,.m3u8"
        className="hidden"
        onChange={(e) => {
          handleM3UImport(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Subtle Ambient Top Glow */}
      <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[480px] h-[220px] rounded-full bg-notora-gold/8 blur-[90px] z-0" />

      {/* Toast Stack */}
      <div className="pointer-events-none fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center gap-2 w-[90%] max-w-[420px]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="px-4 py-2 rounded-full bg-notora-elevated border border-notora-gold/40 text-xs text-notora-cream shadow-xl"
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* =================================================================== */}
      {/* DESKTOP / ANDROID TABLET NAVIGATION RAIL (md+)                      */}
      {/* =================================================================== */}
      <aside className="hidden md:flex flex-col justify-between w-20 lg:w-60 shrink-0 bg-notora-rail border-r border-notora-border p-3 lg:p-4 z-20">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-10 h-10 rounded-2xl bg-notora-gold/15 border border-notora-gold/40 flex items-center justify-center text-notora-gold shrink-0">
              <Disc3 className="w-5 h-5" />
            </div>
            <div className="hidden lg:block min-w-0">
              <div className="text-base font-bold tracking-tight text-notora-cream">Bit-Perfect</div>
              <div className="text-[11px] font-mono text-notora-muted truncate">
                Hi-Res Player
              </div>
            </div>
          </div>

          {/* Rail Nav Buttons */}
          <nav aria-label="Primary navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[48px] px-3 py-2.5 rounded-2xl flex items-center justify-center lg:justify-start gap-3 transition ${
                    active
                      ? 'bg-notora-gold/15 text-notora-gold font-semibold border border-notora-gold/30'
                      : 'text-notora-muted hover:text-notora-cream hover:bg-notora-card/70 border border-transparent'
                  }`}
                >
                  {item.icon}
                  <span className="hidden lg:inline text-sm">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Rail Utility Controls */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setIsSoundPathOpen(true)}
            className="w-full min-h-[44px] p-2.5 rounded-2xl bg-notora-card border border-notora-border hover:border-notora-gold/40 flex items-center justify-center lg:justify-start gap-2.5 transition"
          >
            <Activity className="w-4 h-4 text-notora-gold shrink-0" />
            <div className="hidden lg:block text-left min-w-0">
              <div className="text-xs font-medium text-notora-cream truncate">
                {telemetry.device.short}
              </div>
              <div className="text-[10px] font-mono text-notora-gold uppercase">
                {telemetry.statusType === 'bit-perfect'
                  ? 'Bit-Perfect'
                  : telemetry.statusType === 'lossless'
                  ? 'High-Res'
                  : 'Converted'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              void handleTriggerFolderImport();
            }}
            title="Import Folder & Subfolders"
            className="w-full min-h-[44px] p-2.5 rounded-2xl bg-notora-card hover:bg-notora-elevated border border-notora-gold/40 text-notora-gold font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <FolderUp className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">Import Folder</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void handleTriggerAudioImport();
            }}
            className="w-full min-h-[44px] p-2.5 rounded-2xl bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">Import Audio</span>
          </button>
        </div>
      </aside>

      {/* =================================================================== */}
      {/* CENTER SCROLLABLE CONTENT VIEWPORT                                  */}
      {/* =================================================================== */}
      <div className="relative flex-1 min-w-0 flex flex-col h-full">
        <main className="relative z-10 flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-safe pb-44 md:pb-24 lg:pb-8 scroll-smooth">
          <div className="max-w-4xl mx-auto">
            {activeTab === 'home' && (
              <HomeView
                tracks={tracks}
                savedFolders={savedFolders}
                telemetry={telemetry}
                onOpenSoundPath={() => setIsSoundPathOpen(true)}
                onImportAudio={() => {
                  void handleTriggerAudioImport();
                }}
                onImportFolder={() => {
                  void handleTriggerFolderImport();
                }}
                onReconnectFolder={(folderId) => {
                  void reconnectSavedFolder(folderId);
                }}
                onPlayFeatured={() => {
                  loadTrack(0, true);
                  if (window.innerWidth < 1024) setIsNowPlayingOpen(true);
                }}
                onFilterSmart={(smartType) => {
                  const labels = {
                    favorites: 'All-time Favorites',
                    recent: 'Playing Lately',
                    rediscover: 'To Rediscover',
                  };
                  setLibraryFilter({
                    type: 'smart',
                    value: smartType,
                    label: labels[smartType],
                  });
                  setActiveTab('library');
                  setLibrarySubTab('songs');
                }}
                onFilterTag={(type, value) => {
                  setLibraryFilter({
                    type,
                    value,
                    label: `${type === 'era' ? 'Era' : 'Mood'}: ${value}`,
                  });
                  setActiveTab('library');
                  setLibrarySubTab('songs');
                }}
              />
            )}

            {activeTab === 'library' && (
              <LibraryView
                tracks={tracks}
                savedFolders={savedFolders}
                currentTrackIndex={currentTrackIndex}
                isPlaying={isPlaying}
                subTab={librarySubTab}
                searchQuery={librarySearch}
                activeFilter={libraryFilter}
                onSubTabChange={setLibrarySubTab}
                onSearchChange={setLibrarySearch}
                onClearFilters={() => {
                  setLibraryFilter(null);
                  setLibrarySearch('');
                }}
                onSelectTrack={(idx) => {
                  setQueueTrackIds(tracks.map((t) => t.id));
                  loadTrack(idx, true);
                }}
                onPlayAlbum={handlePlayAlbum}
                onOpenAddToPlaylist={(idx) => {
                  const t = tracks[idx];
                  if (t) setPlaylistModal({ type: 'add-track', track: t });
                }}
                onFilterFolder={(folderPath) => {
                  setLibraryFilter({
                    type: 'folder',
                    value: folderPath,
                    label: `Folder: ${folderPath}`,
                  });
                  setLibrarySubTab('songs');
                }}
                onImportAudio={() => {
                  void handleTriggerAudioImport();
                }}
                onImportFolder={() => {
                  void handleTriggerFolderImport();
                }}
                onReconnectFolder={(folderId) => {
                  void reconnectSavedFolder(folderId);
                }}
                onRescanFolder={(folderId) => {
                  void reconnectSavedFolder(folderId, undefined, true);
                }}
                onRemoveSavedFolder={(folderId) => {
                  void handleRemoveSavedFolder(folderId);
                }}
                onImportM3U={() => m3uInputRef.current?.click()}
              />
            )}

            {activeTab === 'playlists' && (
              <PlaylistsView
                playlists={playlists}
                activePlaylistId={activePlaylistId}
                tracks={tracks}
                onSelectPlaylist={setActivePlaylistId}
                onPlayPlaylist={(plId) => {
                  const pl = playlists.find((p) => p.id === plId);
                  if (!pl || !pl.trackIds.length) return;
                  const validIds = pl.trackIds.filter((id) =>
                    tracks.some((t) => t.id === id)
                  );
                  if (validIds.length) setQueueTrackIds(validIds);
                  const idx = tracks.findIndex((t) => t.id === pl.trackIds[0]);
                  if (idx >= 0) loadTrack(idx, true);
                }}
                onSelectTrack={(idx) => {
                  const pl = playlists.find((p) => p.id === activePlaylistId);
                  if (pl && pl.trackIds.length) {
                    setQueueTrackIds(pl.trackIds);
                  }
                  loadTrack(idx, true);
                }}
                onMoveTrack={(plId, idx, dir) => {
                  setPlaylists((prev) =>
                    prev.map((pl) => {
                      if (pl.id !== plId) return pl;
                      const target = idx + dir;
                      if (target < 0 || target >= pl.trackIds.length) return pl;
                      const copy = [...pl.trackIds];
                      [copy[idx], copy[target]] = [copy[target], copy[idx]];
                      return { ...pl, trackIds: copy };
                    })
                  );
                }}
                onRemoveTrack={(plId, idx) => {
                  setPlaylists((prev) =>
                    prev.map((pl) => {
                      if (pl.id !== plId) return pl;
                      const copy = [...pl.trackIds];
                      copy.splice(idx, 1);
                      return { ...pl, trackIds: copy };
                    })
                  );
                }}
                onExportM3U={exportPlaylistM3U}
                onOpenCreateModal={() => setPlaylistModal({ type: 'create' })}
                onOpenRenameModal={(plId) => {
                  const pl = playlists.find((p) => p.id === plId);
                  if (pl) {
                    setPlaylistModal({
                      type: 'rename',
                      playlistId: pl.id,
                      currentName: pl.name,
                    });
                  }
                }}
                onDeletePlaylist={(plId) => {
                  setPlaylists((prev) => {
                    const remaining = prev.filter((p) => p.id !== plId);
                    if (activePlaylistId === plId && remaining[0]) {
                      setActivePlaylistId(remaining[0].id);
                    }
                    return remaining;
                  });
                  showToast('Playlist deleted');
                }}
                onImportM3U={() => m3uInputRef.current?.click()}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                telemetry={telemetry}
                systemDevices={systemDevices}
                labelsRedacted={labelsRedacted}
                onOpenSoundPath={() => setIsSoundPathOpen(true)}
                onDetectSystemDac={() => {
                  void handleDetectSystemDac();
                }}
                onChangeOutputDevice={(device: OutputDeviceKey, systemSinkId?: string) => {
                  if (device === 'system') {
                    const sinkId = systemSinkId || 'default';
                    setSettings((prev) => ({
                      ...prev,
                      outputDevice: 'system',
                      systemSinkId: sinkId,
                    }));
                    void audioEngine.setOutputSinkId(sinkId);
                    const found = systemDevices.find((d) => d.deviceId === sinkId);
                    showToast(`Output sink: ${found?.label || 'System Audio'}`);
                  } else {
                    setSettings((prev) => ({ ...prev, outputDevice: device }));
                    showToast(`Output sink: ${OUTPUT_DEVICES[device].short}`);
                  }
                }}
                onToggleSetting={(key) =>
                  setSettings((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                onChangeDsdMode={(dsdMode: DsdMode) => {
                  setSettings((prev) => ({ ...prev, dsdMode }));
                  showToast(`DSD transport set to ${dsdMode.toUpperCase()}`);
                }}
                onApplyEqPreset={(preset: Exclude<EqPresetKey, 'custom'>) => {
                  setSettings((prev) => ({
                    ...prev,
                    eqPreset: preset,
                    eqGains: [...EQ_PRESETS[preset].gains],
                    eqEnabled: preset !== 'flat',
                  }));
                  showToast(`Applied AutoEQ profile: ${EQ_PRESETS[preset].name}`);
                }}
                onUpdateEqBand={(idx, val) => {
                  setSettings((prev) => {
                    const nextGains = [...prev.eqGains];
                    nextGains[idx] = val;
                    return {
                      ...prev,
                      eqPreset: 'custom',
                      eqGains: nextGains,
                      eqEnabled: true,
                    };
                  });
                }}
                onUpdatePreamp={(preamp) =>
                  setSettings((prev) => ({
                    ...prev,
                    preamp,
                    eqEnabled: Math.abs(preamp) > 0.05 ? true : prev.eqEnabled,
                  }))
                }
                onUpdateBalance={(balance) =>
                  setSettings((prev) => ({
                    ...prev,
                    balance,
                    eqEnabled: Math.abs(balance) > 0.02 ? true : prev.eqEnabled,
                  }))
                }
                onSelectTheme={(themeId: ThemeId) => {
                  setSettings((prev) => ({ ...prev, themeId, customAccent: undefined }));
                  showToast(`Theme: ${getThemeById(themeId).name}`);
                }}
                onChangeCustomAccent={(customAccent: string | undefined) => {
                  setSettings((prev) => ({ ...prev, customAccent }));
                }}
              />
            )}
          </div>
        </main>

        {/* ================================================================= */}
        {/* PERSISTENT FLOATING MINI-PLAYER (Mobile & Tablet < lg)            */}
        {/* ================================================================= */}
        <div
          onClick={() => setIsNowPlayingOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsNowPlayingOpen(true);
            }
          }}
          className="lg:hidden cursor-pointer absolute left-3 right-3 sm:left-5 sm:right-5 bottom-[82px] md:bottom-4 z-30 bg-notora-card/95 backdrop-blur-xl border border-notora-border-light hover:border-notora-gold/50 rounded-full p-2 pr-3 shadow-[0_12px_32px_-4px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3 transition-all"
        >
          {/* Left: Rotating Vinyl with Progress Ring */}
          <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r="20"
                fill="none"
                stroke="var(--color-notora-border)"
                strokeWidth="2.5"
              />
              <circle
                cx="22"
                cy="22"
                r="20"
                fill="none"
                stroke="var(--color-notora-gold)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset.toFixed(2)}
              />
            </svg>
            <div
              className={`w-8 h-8 rounded-full overflow-hidden vinyl-spinning ${
                isPlaying ? '' : 'vinyl-paused'
              } border border-white/15`}
            >
              <img
                src={currentTrack.cover}
                alt={currentTrack.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute w-2 h-2 rounded-full bg-notora-bg border border-notora-gold/70" />
          </div>

          {/* Center: Title + Artist + Codec */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm font-semibold text-notora-cream truncate">
                {currentTrack.title}
              </span>
              <span className="shrink-0 text-[10px] font-mono text-notora-gold">
                · {currentTrack.codec}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-notora-muted truncate">
              <span className={`w-1.5 h-1.5 rounded-full ${dotColorClass} shrink-0`} />
              <span className="truncate">{currentTrack.artist}</span>
            </div>
          </div>

          {/* Right: Favorite & Play/Pause */}
          <div
            className="flex items-center gap-1 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => toggleFavoriteById(currentTrack.id)}
              aria-label="Toggle favorite"
              className="min-w-[44px] min-h-[44px] rounded-full hover:bg-notora-elevated flex items-center justify-center text-notora-muted hover:text-notora-gold transition"
            >
              <Heart
                className={`w-4 h-4 ${
                  currentTrack.favorite ? 'fill-current text-notora-gold' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-11 h-11 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent flex items-center justify-center shadow-md transition"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* ANDROID FLOATING PILL BOTTOM NAVIGATION BAR (< md)                */}
        {/* ================================================================= */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden absolute left-3 right-3 bottom-3 z-30 h-[62px] bg-notora-sheet/95 backdrop-blur-xl border border-notora-border rounded-full px-2 shadow-[0_12px_32px_-4px_rgba(0,0,0,0.45)] grid grid-cols-4 items-center"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic();
                  setActiveTab(item.id);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center py-1 rounded-full transition ${
                  active
                    ? 'text-notora-gold bg-notora-gold/10'
                    : 'text-notora-muted hover:text-notora-cream'
                }`}
              >
                {item.icon}
                <span className="text-[10px] font-medium mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* =================================================================== */}
      {/* DESKTOP / LANDSCAPE TABLET RIGHT-SIDE NOW PLAYING DOCK (lg+)        */}
      {/* =================================================================== */}
      <aside className="hidden lg:block w-[360px] xl:w-[410px] shrink-0 bg-notora-rail border-l border-notora-border z-20">
        <NowPlayingPanel
          variant="dock"
          track={currentTrack}
          queueTracks={queueTracks}
          isPlaying={isPlaying}
          currentTime={currentTime}
          shuffle={shuffle}
          repeatMode={repeatMode}
          visualizerMode={visualizerMode}
          settings={settings}
          telemetry={telemetry}
          onTogglePlayPause={togglePlayPause}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onToggleShuffle={() => {
            setShuffle((s) => !s);
            showToast(`Shuffle ${!shuffle ? 'enabled' : 'disabled'}`);
          }}
          onCycleRepeat={() => {
            const modes: RepeatMode[] = ['off', 'all', 'one'];
            const next = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
            setRepeatMode(next);
            showToast(`Repeat: ${next.toUpperCase()}`);
          }}
          onToggleFavorite={() => toggleFavoriteById(currentTrack.id)}
          onToggleVisualizerMode={() =>
            setVisualizerMode((m) => (m === 'spectrum' ? 'oscilloscope' : 'spectrum'))
          }
          onOpenSoundPath={() => setIsSoundPathOpen(true)}
          onOpenAddToPlaylist={() =>
            setPlaylistModal({ type: 'add-track', track: currentTrack })
          }
          onOpenEqSettings={() => setActiveTab('settings')}
          onSelectQueueTrack={handleSelectQueueTrack}
          onMoveQueueTrack={handleMoveQueueTrack}
          onRemoveQueueTrack={handleRemoveQueueTrack}
        />
      </aside>

      {/* =================================================================== */}
      {/* FULL-SCREEN ANDROID NOW PLAYING SHEET (Mobile & Tablet < lg)        */}
      {/* =================================================================== */}
      <div
        className={`lg:hidden fixed inset-0 z-40 bg-notora-bg transition-all duration-300 ease-out ${
          isNowPlayingOpen
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <NowPlayingPanel
          variant="sheet"
          track={currentTrack}
          queueTracks={queueTracks}
          isPlaying={isPlaying}
          currentTime={currentTime}
          shuffle={shuffle}
          repeatMode={repeatMode}
          visualizerMode={visualizerMode}
          settings={settings}
          telemetry={telemetry}
          onClose={() => setIsNowPlayingOpen(false)}
          onTogglePlayPause={togglePlayPause}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onToggleShuffle={() => {
            setShuffle((s) => !s);
            showToast(`Shuffle ${!shuffle ? 'enabled' : 'disabled'}`);
          }}
          onCycleRepeat={() => {
            const modes: RepeatMode[] = ['off', 'all', 'one'];
            const next = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
            setRepeatMode(next);
            showToast(`Repeat: ${next.toUpperCase()}`);
          }}
          onToggleFavorite={() => toggleFavoriteById(currentTrack.id)}
          onToggleVisualizerMode={() =>
            setVisualizerMode((m) => (m === 'spectrum' ? 'oscilloscope' : 'spectrum'))
          }
          onOpenSoundPath={() => setIsSoundPathOpen(true)}
          onOpenAddToPlaylist={() =>
            setPlaylistModal({ type: 'add-track', track: currentTrack })
          }
          onOpenEqSettings={() => {
            setIsNowPlayingOpen(false);
            setActiveTab('settings');
          }}
          onSelectQueueTrack={handleSelectQueueTrack}
          onMoveQueueTrack={handleMoveQueueTrack}
          onRemoveQueueTrack={handleRemoveQueueTrack}
        />
      </div>

      {/* =================================================================== */}
      {/* SOUND PATH TELEMETRY AUDIT SHEET / MODAL                            */}
      {/* =================================================================== */}
      <SoundPathModal
        isOpen={isSoundPathOpen}
        telemetry={telemetry}
        onClose={() => setIsSoundPathOpen(false)}
        onDetectSystemDac={() => {
          void handleDetectSystemDac();
        }}
        onRestoreBitPerfect={() => {
          setSettings((prev) => ({
            ...prev,
            exclusiveDac: true,
            eqEnabled: false,
            replayGain: false,
            outputDevice:
              prev.outputDevice === 'monitors' || prev.outputDevice === 'ldac'
                ? 'system'
                : prev.outputDevice,
          }));
          showToast(
            'Bit-Perfect Direct Path restored (DSP bypassed, Exclusive USB DAC locked)'
          );
        }}
        onOpenDspSettings={() => {
          setIsNowPlayingOpen(false);
          setActiveTab('settings');
        }}
      />

      {/* =================================================================== */}
      {/* PLAYLIST CREATE / RENAME / ADD-TRACK MODAL                          */}
      {/* =================================================================== */}
      <PlaylistModal
        modalState={playlistModal}
        playlists={playlists}
        onClose={() => setPlaylistModal({ type: 'closed' })}
        onCreatePlaylist={(name) => {
          const newPl: Playlist = {
            id: `pl-${Date.now()}`,
            name,
            trackIds: [currentTrack.id],
          };
          setPlaylists((prev) => [...prev, newPl]);
          setActivePlaylistId(newPl.id);
          setPlaylistModal({ type: 'closed' });
          showToast(`Created playlist "${name}"`);
        }}
        onRenamePlaylist={(plId, name) => {
          setPlaylists((prev) =>
            prev.map((p) => (p.id === plId ? { ...p, name } : p))
          );
          setPlaylistModal({ type: 'closed' });
          showToast('Playlist renamed');
        }}
        onAddTrackToPlaylist={(plId, trackId) => {
          const targetPl = playlists.find((p) => p.id === plId);
          setPlaylists((prev) =>
            prev.map((p) =>
              p.id === plId ? { ...p, trackIds: [...p.trackIds, trackId] } : p
            )
          );
          setPlaylistModal({ type: 'closed' });
          if (targetPl) showToast(`Added to "${targetPl.name}"`);
        }}
      />
    </div>
  );
};

export default NotoraPlayer;
