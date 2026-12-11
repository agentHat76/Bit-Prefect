import React from 'react';
import { ArrowDown, ArrowUp, Download, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { Playlist, Track } from '../types/audio';

interface PlaylistsViewProps {
  playlists: Playlist[];
  activePlaylistId: string;
  tracks: Track[];
  onSelectPlaylist: (id: string) => void;
  onPlayPlaylist: (id: string) => void;
  onSelectTrack: (libIdx: number) => void;
  onMoveTrack: (plId: string, idx: number, dir: -1 | 1) => void;
  onRemoveTrack: (plId: string, idx: number) => void;
  onExportM3U: (plId: string) => void;
  onOpenCreateModal: () => void;
  onOpenRenameModal: (plId: string) => void;
  onDeletePlaylist: (plId: string) => void;
  onImportM3U: () => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists,
  activePlaylistId,
  tracks,
  onSelectPlaylist,
  onPlayPlaylist,
  onSelectTrack,
  onMoveTrack,
  onRemoveTrack,
  onExportM3U,
  onOpenCreateModal,
  onOpenRenameModal,
  onDeletePlaylist,
  onImportM3U,
}) => {
  const activePl = playlists.find((p) => p.id === activePlaylistId) || playlists[0];
  const plTracks = activePl
    ? (activePl.trackIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter(Boolean) as Track[])
    : [];

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-notora-cream">
            Playlists
          </h1>
          <p className="text-xs text-notora-muted mt-0.5">
            Curated queues with .m3u8 export & reordering
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onImportM3U}
            className="min-h-[44px] px-3.5 py-2 rounded-full bg-notora-card hover:bg-notora-elevated border border-notora-border text-xs font-mono text-notora-cream transition whitespace-nowrap"
          >
            Import .M3U
          </button>
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="min-h-[44px] px-4 py-2 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>New</span>
          </button>
        </div>
      </header>

      {/* Playlist Selector Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap">
        {playlists.map((pl) => {
          const active = pl.id === activePl?.id;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => onSelectPlaylist(pl.id)}
              className={`min-h-[40px] shrink-0 px-4 py-2 rounded-full text-xs font-medium transition border whitespace-nowrap ${
                active
                  ? 'bg-notora-gold text-notora-on-accent border-notora-gold font-semibold'
                  : 'bg-notora-card text-notora-muted border-notora-border hover:text-notora-cream'
              }`}
            >
              {pl.name} ({pl.trackIds.length})
            </button>
          );
        })}
      </div>

      {/* Active Playlist Detail Card */}
      {activePl && (
        <div className="bg-notora-card border border-notora-border rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-notora-border">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-notora-cream truncate">
                {activePl.name}
              </h2>
              <p className="text-xs font-mono text-notora-muted tabular-nums">
                {plTracks.length} track{plTracks.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPlayPlaylist(activePl.id)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play All</span>
              </button>
              <button
                type="button"
                onClick={() => onExportM3U(activePl.id)}
                className="min-h-[40px] px-3 py-1.5 rounded-full bg-notora-bg border border-notora-border text-xs font-mono text-notora-cream hover:border-notora-gold/50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>.M3U8</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenRenameModal(activePl.id)}
                aria-label="Rename playlist"
                title="Rename"
                className="min-w-[40px] min-h-[40px] rounded-full bg-notora-bg border border-notora-border text-notora-muted hover:text-notora-cream flex items-center justify-center"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              {playlists.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeletePlaylist(activePl.id)}
                  aria-label="Delete playlist"
                  title="Delete"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-notora-bg border border-notora-border text-notora-coral hover:bg-notora-coral/15 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {plTracks.length === 0 ? (
              <div className="py-6 text-center text-xs text-notora-muted">
                Playlist is empty. Tap <span className="font-mono text-notora-gold">+</span> on any
                track in Library or Now Playing to add.
              </div>
            ) : (
              plTracks.map((trk, idx) => {
                const libIdx = tracks.findIndex((x) => x.id === trk.id);
                return (
                  <div
                    key={`${trk.id}-${idx}`}
                    className="bg-notora-bg/80 border border-notora-border rounded-2xl p-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(libIdx)}
                      className="text-left flex items-center gap-2.5 min-w-0 flex-1 min-h-[44px]"
                    >
                      <span className="text-xs font-mono text-notora-dim w-5 text-center tabular-nums shrink-0">
                        {idx + 1}
                      </span>
                      <img
                        src={trk.cover}
                        alt={trk.title}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-notora-cream truncate">
                          {trk.title}
                        </div>
                        <div className="text-[11px] text-notora-muted truncate">
                          {trk.artist} · {trk.codec}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveTrack(activePl.id, idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move track up"
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-notora-card text-notora-muted hover:text-notora-cream disabled:opacity-30 flex items-center justify-center"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveTrack(activePl.id, idx, 1)}
                        disabled={idx === plTracks.length - 1}
                        aria-label="Move track down"
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-notora-card text-notora-muted hover:text-notora-cream disabled:opacity-30 flex items-center justify-center"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(activePl.id, idx)}
                        aria-label="Remove track from playlist"
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-notora-card text-notora-coral hover:bg-notora-coral/15 flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
};
