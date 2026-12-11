import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Folder,
  FolderCheck,
  FolderUp,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { FOLDER_DEFINITIONS, formatDuration } from '../data/catalog';
import {
  LibraryFilter,
  LibrarySubTab,
  SavedFolderSummary,
  Track,
} from '../types/audio';

interface LibraryViewProps {
  tracks: Track[];
  savedFolders: SavedFolderSummary[];
  currentTrackIndex: number;
  isPlaying: boolean;
  subTab: LibrarySubTab;
  searchQuery: string;
  activeFilter: LibraryFilter | null;
  onSubTabChange: (tab: LibrarySubTab) => void;
  onSearchChange: (q: string) => void;
  onClearFilters: () => void;
  onSelectTrack: (realIdx: number) => void;
  onPlayAlbum: (albumTracks: Track[], startIndex?: number) => void;
  onOpenAddToPlaylist: (realIdx: number) => void;
  onFilterFolder: (folderPath: string) => void;
  onImportAudio: () => void;
  onImportFolder: () => void;
  onReconnectFolder: (folderId: string) => void;
  onRescanFolder: (folderId: string) => void;
  onRemoveSavedFolder: (folderId: string) => void;
  onImportM3U: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  tracks,
  savedFolders,
  currentTrackIndex,
  isPlaying,
  subTab,
  searchQuery,
  activeFilter,
  onSubTabChange,
  onSearchChange,
  onClearFilters,
  onSelectTrack,
  onPlayAlbum,
  onOpenAddToPlaylist,
  onFilterFolder,
  onImportAudio,
  onImportFolder,
  onReconnectFolder,
  onRescanFolder,
  onRemoveSavedFolder,
  onImportM3U,
}) => {
  const [selectedAlbum, setSelectedAlbum] = useState<string | null>(null);
  const currentTrackId = tracks[currentTrackIndex]?.id;
  const pendingFolders = savedFolders.filter((f) => f.permission === 'prompt');

  useEffect(() => {
    if (subTab !== 'albums') {
      setSelectedAlbum(null);
    }
  }, [subTab]);

  const query = searchQuery.trim().toLowerCase();

  const filtered = tracks.filter((t) => {
    if (activeFilter) {
      const { type, value } = activeFilter;
      if (type === 'smart' && !t[value as 'favorite' | 'recent' | 'rediscover']) {
        if (value === 'favorites' && !t.favorite) return false;
        if (value !== 'favorites') return false;
      }
      if (type === 'era' && t.era !== value) return false;
      if (type === 'mood' && t.mood !== value) return false;
      if (type === 'folder' && !t.folder.startsWith(value)) return false;
    }
    if (query) {
      const hay = `${t.title} ${t.artist} ${t.album} ${t.codec} ${
        t.sampleRate / 1000
      }khz ${t.era} ${t.mood}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const subTabs: { id: LibrarySubTab; label: string }[] = [
    { id: 'songs', label: 'Songs' },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
    { id: 'folders', label: 'Folders' },
  ];

  // Group albums & artists from filtered results
  const albumsMap = new Map<
    string,
    { album: string; artist: string; cover: string; tracks: Track[] }
  >();
  filtered.forEach((t) => {
    const existing = albumsMap.get(t.album);
    if (existing) {
      existing.tracks.push(t);
    } else {
      albumsMap.set(t.album, { album: t.album, artist: t.artist, cover: t.cover, tracks: [t] });
    }
  });
  const albums = Array.from(albumsMap.values());
  const activeAlbum = selectedAlbum
    ? albums.find((a) => a.album === selectedAlbum) || null
    : null;

  const artistsMap = new Map<
    string,
    { artist: string; cover: string; count: number; firstId: string }
  >();
  filtered.forEach((t) => {
    const existing = artistsMap.get(t.artist);
    if (existing) {
      existing.count += 1;
    } else {
      artistsMap.set(t.artist, { artist: t.artist, cover: t.cover, count: 1, firstId: t.id });
    }
  });
  const artists = Array.from(artistsMap.values());

  return (
    <section className="space-y-4">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-notora-cream">
            Library
          </h1>
          <p className="text-xs text-notora-muted mt-0.5">
            High-resolution local & master catalog
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onImportM3U}
            title="Import .m3u Playlist"
            className="min-h-[44px] px-3 py-2 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-border text-xs font-mono text-notora-muted hover:text-notora-cream transition whitespace-nowrap"
          >
            +.M3U
          </button>
          <button
            type="button"
            onClick={onImportFolder}
            title="Import entire folder & subfolders"
            className="min-h-[44px] px-3.5 py-2 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-gold/40 text-xs font-semibold text-notora-gold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <FolderUp className="w-3.5 h-3.5 shrink-0" />
            <span>Folder</span>
          </button>
          <button
            type="button"
            onClick={onImportAudio}
            className="min-h-[44px] px-4 py-2 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Files</span>
          </button>
        </div>
      </header>

      {/* Search Input & Active Filter Banner */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-notora-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tracks, artists, codecs (FLAC, DSD, 192kHz)..."
            className="w-full min-h-[44px] bg-notora-card border border-notora-border focus:border-notora-gold rounded-2xl pl-10 pr-14 py-2.5 text-sm text-notora-cream placeholder-notora-dim outline-none transition"
          />
          {query && (
            <button
              type="button"
              onClick={onClearFilters}
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] px-2 text-notora-muted hover:text-notora-cream text-xs font-mono"
            >
              ESC
            </button>
          )}
        </div>

        {activeFilter && (
          <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-notora-gold/15 border border-notora-gold/30 text-xs">
            <span className="text-notora-gold font-medium truncate pr-2">
              Filtered by: {activeFilter.label}
            </span>
            <button
              type="button"
              onClick={onClearFilters}
              className="text-notora-cream hover:underline font-mono text-[11px] shrink-0"
            >
              Clear ×
            </button>
          </div>
        )}

        {pendingFolders.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-notora-gold/12 border border-notora-gold/40">
            <div className="flex items-center gap-2.5 min-w-0">
              <FolderCheck className="w-4 h-4 text-notora-gold shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-notora-cream truncate">
                  Saved Folder Needs Permission After Reload
                </div>
                <div className="text-[11px] text-notora-muted truncate">
                  {pendingFolders.map((f) => f.name).join(', ')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onReconnectFolder(pendingFolders[0].id)}
              className="min-h-[36px] px-3.5 py-1 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs inline-flex items-center gap-1.5 transition shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reconnect</span>
            </button>
          </div>
        )}
      </div>

      {/* Segmented Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-full bg-notora-card border border-notora-border">
        {subTabs.map((tab) => {
          const active = tab.id === subTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'albums') setSelectedAlbum(null);
                onSubTabChange(tab.id);
              }}
              className={`min-h-[40px] py-1.5 rounded-full text-xs transition whitespace-nowrap ${
                active
                  ? 'bg-notora-gold text-notora-on-accent font-semibold'
                  : 'text-notora-muted hover:text-notora-cream font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-view Content */}
      <div className="space-y-2">
        {subTab === 'songs' && (
          <>
            {filtered.length === 0 ? (
              <div className="bg-notora-card border border-notora-border rounded-2xl p-6 text-center text-xs text-notora-muted">
                No matching tracks found in library.
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((track) => {
                  const realIdx = tracks.findIndex((x) => x.id === track.id);
                  const isCurrent = realIdx === currentTrackIndex;
                  const specLabel = track.isDsd
                    ? 'DSD64'
                    : `${track.codec} ${track.bitDepth}/${Math.round(track.sampleRate / 1000)}`;

                  return (
                    <div
                      key={track.id}
                      onClick={() => onSelectTrack(realIdx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectTrack(realIdx);
                        }
                      }}
                      className={`group cursor-pointer bg-notora-card hover:bg-notora-elevated border ${
                        isCurrent ? 'border-notora-gold/60' : 'border-notora-border'
                      } rounded-2xl p-3 flex items-center justify-between gap-3 transition min-h-[64px]`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-notora-border">
                          <img
                            src={track.cover}
                            alt={track.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {isCurrent && isPlaying && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="w-2.5 h-2.5 rounded-full bg-notora-gold animate-ping" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold truncate ${
                              isCurrent ? 'text-notora-gold' : 'text-notora-cream'
                            }`}
                          >
                            {track.title}
                          </div>
                          <div className="text-xs text-notora-muted truncate">
                            {track.artist} · <span className="font-mono">{specLabel}</span>
                            {track.needsReconnect && (
                              <span className="text-notora-gold"> · Tap to reconnect</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {track.isLossy && (
                          <span className="text-[11px] font-mono text-notora-coral hidden sm:inline">
                            Lossy
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenAddToPlaylist(realIdx)}
                          aria-label={`Add ${track.title} to playlist`}
                          title="Add to Playlist"
                          className="min-w-[44px] min-h-[44px] rounded-full hover:bg-notora-elevated flex items-center justify-center text-notora-muted hover:text-notora-cream transition text-base"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {subTab === 'albums' && (
          <>
            {activeAlbum ? (
              <div className="space-y-3">
                {/* Back to Albums */}
                <button
                  type="button"
                  onClick={() => setSelectedAlbum(null)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-border text-xs font-medium text-notora-cream inline-flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-notora-gold" />
                  <span>All Albums</span>
                </button>

                {/* Album Song Folder Header */}
                <div className="bg-notora-card border border-notora-border rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-notora-border shadow-lg shrink-0">
                      <img
                        src={activeAlbum.cover}
                        alt={activeAlbum.album}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono uppercase tracking-widest text-notora-gold">
                        Album Song Folder
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-notora-cream truncate mt-0.5">
                        {activeAlbum.album}
                      </h2>
                      <p className="text-xs text-notora-muted truncate">{activeAlbum.artist}</p>
                      <div className="text-[11px] font-mono text-notora-dim mt-1 truncate">
                        {activeAlbum.tracks.length} song{activeAlbum.tracks.length > 1 ? 's' : ''} ·{' '}
                        {formatDuration(
                          activeAlbum.tracks.reduce((sum, t) => sum + t.duration, 0)
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPlayAlbum(activeAlbum.tracks, 0)}
                    className="min-h-[44px] px-5 py-2.5 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs inline-flex items-center justify-center gap-2 transition shrink-0 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play Album</span>
                  </button>
                </div>

                {/* All Songs Inside This Album Folder (with Thumbnails) */}
                <div className="space-y-2">
                  {activeAlbum.tracks.map((track, albumIdx) => {
                    const realIdx = tracks.findIndex((x) => x.id === track.id);
                    const isCurrent = track.id === currentTrackId;
                    const specLabel = track.isDsd
                      ? 'DSD64'
                      : `${track.codec} ${track.bitDepth}/${Math.round(track.sampleRate / 1000)}`;

                    return (
                      <div
                        key={track.id}
                        onClick={() => onPlayAlbum(activeAlbum.tracks, albumIdx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onPlayAlbum(activeAlbum.tracks, albumIdx);
                          }
                        }}
                        className={`cursor-pointer bg-notora-card hover:bg-notora-elevated border ${
                          isCurrent ? 'border-notora-gold/60' : 'border-notora-border'
                        } rounded-2xl p-3 flex items-center justify-between gap-3 transition min-h-[64px]`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-mono text-notora-dim w-5 text-center tabular-nums shrink-0">
                            {String(albumIdx + 1).padStart(2, '0')}
                          </span>
                          <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-notora-border">
                            <img
                              src={track.cover}
                              alt={track.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {isCurrent && isPlaying && (
                              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                <span className="w-2.5 h-2.5 rounded-full bg-notora-gold animate-ping" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-semibold truncate ${
                                isCurrent ? 'text-notora-gold' : 'text-notora-cream'
                              }`}
                            >
                              {track.title}
                            </div>
                            <div className="text-xs text-notora-muted truncate">
                              {track.artist} · <span className="font-mono">{specLabel}</span>
                              {track.needsReconnect && (
                                <span className="text-notora-gold"> · Tap to reconnect</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] font-mono text-notora-muted tabular-nums">
                            {formatDuration(track.duration)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenAddToPlaylist(realIdx)}
                            aria-label={`Add ${track.title} to playlist`}
                            title="Add to Playlist"
                            className="min-w-[40px] min-h-[40px] rounded-full hover:bg-notora-elevated flex items-center justify-center text-notora-muted hover:text-notora-cream transition"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : albums.length === 0 ? (
              <div className="bg-notora-card border border-notora-border rounded-2xl p-6 text-center text-xs text-notora-muted">
                No albums match your filter.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {albums.map((al) => (
                  <button
                    key={al.album}
                    type="button"
                    onClick={() => setSelectedAlbum(al.album)}
                    className="group text-left bg-notora-card hover:bg-notora-elevated border border-notora-border hover:border-notora-gold/40 rounded-2xl p-3 space-y-2.5 transition"
                  >
                    <div className="aspect-square w-full rounded-xl overflow-hidden border border-notora-border relative">
                      <img
                        src={al.cover}
                        alt={al.album}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-notora-cream truncate">
                        {al.album}
                      </div>
                      <div className="text-[11px] text-notora-muted truncate">{al.artist}</div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-notora-gold mt-1">
                        <span>
                          {al.tracks.length} Song{al.tracks.length > 1 ? 's' : ''}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-75 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {subTab === 'artists' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {artists.map((ar) => {
              const firstIdx = tracks.findIndex((x) => x.id === ar.firstId);
              return (
                <button
                  key={ar.artist}
                  type="button"
                  onClick={() => onSelectTrack(firstIdx)}
                  className="text-left min-h-[64px] bg-notora-card hover:bg-notora-elevated border border-notora-border rounded-2xl p-3.5 flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={ar.cover}
                      alt={ar.artist}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover border border-notora-gold/30 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-notora-cream truncate">
                        {ar.artist}
                      </div>
                      <div className="text-xs text-notora-muted">
                        {ar.count} High-Res Release{ar.count > 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-notora-gold shrink-0">Play →</span>
                </button>
              );
            })}
          </div>
        )}

        {subTab === 'folders' && (() => {
          const dynamicFolders = new Map<string, { path: string; desc: string; count: number }>();
          FOLDER_DEFINITIONS.forEach((f) => {
            dynamicFolders.set(f.path, {
              path: f.path,
              desc: f.desc,
              count: tracks.filter((t) => t.folder.startsWith(f.path)).length,
            });
          });
          tracks.forEach((t) => {
            const normalized = t.folder.endsWith('/') ? t.folder : `${t.folder}/`;
            if (!Array.from(dynamicFolders.keys()).some((k) => normalized === k)) {
              const existing = dynamicFolders.get(normalized);
              if (existing) {
                existing.count += 1;
              } else {
                dynamicFolders.set(normalized, {
                  path: normalized,
                  desc: 'Imported Folder Collection',
                  count: tracks.filter((x) => {
                    const xf = x.folder.endsWith('/') ? x.folder : `${x.folder}/`;
                    return xf.startsWith(normalized);
                  }).length,
                });
              }
            }
          });
          const folderList = Array.from(dynamicFolders.values());

          return (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onImportFolder}
                className="w-full min-h-[56px] bg-notora-gold/10 hover:bg-notora-gold/20 border border-notora-gold/40 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-notora-gold text-notora-on-accent flex items-center justify-center shrink-0">
                    <FolderUp className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-notora-cream truncate">
                      Scan & Save Music Folder
                    </div>
                    <div className="text-[11px] text-notora-muted truncate">
                      Recursively scans subfolders & remembers location across refreshes
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-mono text-notora-gold whitespace-nowrap">
                  Browse →
                </span>
              </button>

              {savedFolders.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-notora-muted">
                      Saved Folder Locations
                    </span>
                    <span className="text-[11px] font-mono text-notora-dim tabular-nums">
                      {savedFolders.length} saved
                    </span>
                  </div>

                  {savedFolders.map((sf) => {
                    const needsPrompt = sf.permission === 'prompt';
                    const statusText =
                      sf.permission === 'granted'
                        ? 'Connected · Auto-restored'
                        : needsPrompt
                        ? 'Tap Reconnect to resume'
                        : sf.permission === 'cached'
                        ? 'Saved locally · Offline ready'
                        : 'Saved location';

                    return (
                      <div
                        key={sf.id}
                        className={`bg-notora-card border ${
                          needsPrompt ? 'border-notora-gold/50' : 'border-notora-border'
                        } rounded-2xl p-3.5 flex items-center justify-between gap-3`}
                      >
                        <button
                          type="button"
                          onClick={() => onFilterFolder(sf.folderPath)}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="w-10 h-10 rounded-xl bg-notora-gold/15 text-notora-gold flex items-center justify-center shrink-0">
                            <FolderCheck className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream truncate">
                              {sf.folderPath}
                            </div>
                            <div className="text-[11px] text-notora-muted truncate">
                              <span
                                className={
                                  needsPrompt ? 'text-notora-gold font-medium' : 'text-notora-emerald'
                                }
                              >
                                {statusText}
                              </span>{' '}
                              · {sf.trackCount} files
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {sf.sourceKind === 'directory-handle' && (
                            <button
                              type="button"
                              onClick={() =>
                                needsPrompt ? onReconnectFolder(sf.id) : onRescanFolder(sf.id)
                              }
                              title={needsPrompt ? 'Reconnect folder' : 'Rescan folder for updates'}
                              className={`min-h-[36px] px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                                needsPrompt
                                  ? 'bg-notora-gold text-notora-on-accent hover:bg-notora-gold-hover'
                                  : 'bg-notora-bg border border-notora-border text-notora-cream hover:border-notora-gold/50'
                              }`}
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>{needsPrompt ? 'Reconnect' : 'Rescan'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRemoveSavedFolder(sf.id)}
                            aria-label={`Remove saved folder ${sf.name}`}
                            title="Forget saved folder"
                            className="min-w-[36px] min-h-[36px] rounded-full bg-notora-bg border border-notora-border text-notora-coral hover:bg-notora-coral/15 flex items-center justify-center transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between px-1 pt-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-notora-muted">
                  All Discovered Folders
                </span>
              </div>

              {folderList.map((f) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => onFilterFolder(f.path)}
                  className="w-full text-left min-h-[64px] bg-notora-card hover:bg-notora-elevated border border-notora-border rounded-2xl p-3.5 flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-notora-gold/15 text-notora-gold flex items-center justify-center shrink-0">
                      <Folder className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-mono font-semibold text-notora-cream truncate">
                        {f.path}
                      </div>
                      <div className="text-[11px] text-notora-muted truncate">{f.desc}</div>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-mono text-notora-gold tabular-nums">
                    {f.count} files
                  </span>
                </button>
              ))}
            </div>
          );
        })()}
      </div>

      {/* Drag & Drop Hint */}
      <button
        type="button"
        onClick={onImportFolder}
        className="w-full mt-4 border border-dashed border-notora-border hover:border-notora-gold/50 rounded-2xl p-4 text-center text-xs text-notora-muted hover:text-notora-cream transition flex items-center justify-center gap-2"
      >
        <Upload className="w-4 h-4 text-notora-gold shrink-0" />
        <span>
          Tap to import a folder or drag & drop local{' '}
          <span className="font-mono text-notora-cream">folders / .flac / .wav / .mp3 / .m4a</span>{' '}
          to decode & play.
        </span>
      </button>
    </section>
  );
};
