import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Playlist, Track } from '../types/audio';

export type PlaylistModalState =
  | { type: 'closed' }
  | { type: 'create' }
  | { type: 'rename'; playlistId: string; currentName: string }
  | { type: 'add-track'; track: Track };

interface PlaylistModalProps {
  modalState: PlaylistModalState;
  playlists: Playlist[];
  onClose: () => void;
  onCreatePlaylist: (name: string) => void;
  onRenamePlaylist: (playlistId: string, name: string) => void;
  onAddTrackToPlaylist: (playlistId: string, trackId: string) => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  modalState,
  playlists,
  onClose,
  onCreatePlaylist,
  onRenamePlaylist,
  onAddTrackToPlaylist,
}) => {
  const [inputVal, setInputVal] = useState('');

  useEffect(() => {
    if (modalState.type === 'create') setInputVal('');
    if (modalState.type === 'rename') setInputVal(modalState.currentName);
  }, [modalState]);

  if (modalState.type === 'closed') return null;

  const title =
    modalState.type === 'create'
      ? 'Create New Playlist'
      : modalState.type === 'rename'
      ? 'Rename Playlist'
      : `Add "${modalState.track.title}"`;

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[400px] bg-notora-card border border-notora-border-light rounded-t-3xl sm:rounded-3xl p-5 pb-safe space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-notora-cream truncate">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-notora-muted hover:text-notora-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(modalState.type === 'create' || modalState.type === 'rename') && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = inputVal.trim();
              if (!trimmed) return;
              if (modalState.type === 'create') onCreatePlaylist(trimmed);
              else onRenamePlaylist(modalState.playlistId, trimmed);
            }}
            className="space-y-3"
          >
            <input
              type="text"
              autoFocus
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="e.g., DSD Reference Masters"
              className="w-full min-h-[44px] bg-notora-bg border border-notora-border focus:border-notora-gold rounded-2xl px-3.5 py-2.5 text-sm text-notora-cream outline-none"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] py-2.5 rounded-2xl bg-notora-gold hover:bg-notora-gold-hover text-notora-on-accent font-semibold text-xs transition"
            >
              {modalState.type === 'create' ? 'Create Playlist' : 'Save Name'}
            </button>
          </form>
        )}

        {modalState.type === 'add-track' && (
          <div className="space-y-2 max-h-[50dvh] overflow-y-auto">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onAddTrackToPlaylist(pl.id, modalState.track.id)}
                className="w-full min-h-[48px] p-3 rounded-2xl bg-notora-bg hover:bg-notora-elevated border border-notora-border text-left flex items-center justify-between text-xs text-notora-cream transition"
              >
                <span className="truncate pr-2">{pl.name}</span>
                <span className="font-mono text-notora-gold shrink-0">+ Add</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
