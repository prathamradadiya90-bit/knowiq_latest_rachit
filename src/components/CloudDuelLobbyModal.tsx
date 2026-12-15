import React, { useEffect, useRef, useState } from 'react';
import { Check, Clock, Copy, Link2, Play, Swords, Trophy, Users, X } from 'lucide-react';
import { CloudChallengeRoom, subscribeToCloudDuelRoom } from '../cloud/knowiqCloud';
import { copyTextSafely } from '../utils/clipboard';

export const CloudDuelLobbyModal: React.FC<{
  roomCode: string;
  currentUid: string | null;
  onStartSeededMatch: (room: CloudChallengeRoom) => void;
  onJoinAsGuest: (roomCode: string) => Promise<void>;
  onSignIn: () => Promise<void>;
  onClose: () => void;
}> = ({
  roomCode,
  currentUid,
  onStartSeededMatch,
  onJoinAsGuest,
  onSignIn,
  onClose,
}) => {
  const [room, setRoom] = useState<CloudChallengeRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [joining, setJoining] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, [onClose]);

  useEffect(() => {
    if (!currentUid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const unsub = subscribeToCloudDuelRoom(
      roomCode,
      (nextRoom) => {
        setRoom(nextRoom);
        setLoading(false);
        if (!nextRoom) {
          setErrorMsg(`Duel room ${roomCode} was not found or has expired.`);
        }
      },
      (err) => {
        setLoading(false);
        setErrorMsg(err.message || 'Unable to connect to duel room.');
      }
    );
    return () => unsub();
  }, [roomCode, currentUid]);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/duel/${roomCode}`
      : `/duel/${roomCode}`;

  const isHost = Boolean(room && currentUid && room.hostUid === currentUid);
  const isGuest = Boolean(room && currentUid && room.guestUid === currentUid);
  const canJoin = Boolean(room && currentUid && !isHost && !isGuest && room.status === 'WAITING');
  const myFinished = Boolean(
    room && ((isHost && room.hostFinished) || (isGuest && room.guestFinished))
  );

  const handleCopyShareLink = () => {
    void copyTextSafely(shareUrl);
    setCopiedLink(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleJoinClick = async () => {
    setJoining(true);
    setErrorMsg(null);
    try {
      await onJoinAsGuest(roomCode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not join duel room.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Live Seeded Duel ${roomCode}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl bg-[var(--kq-surface)] border border-[var(--kq-border)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#5C11ED]/12 text-[#5C11ED] dark:text-[#CEF818] flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-bold text-[var(--kq-text)]">
                Live Seeded Duel
              </h2>
              <p className="text-xs font-bold text-[#5C11ED] dark:text-[#CEF818] tabular-nums">
                {roomCode}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[var(--kq-muted)] hover:bg-[var(--kq-surface-tint)]"
            aria-label="Close duel lobby"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!currentUid ? (
          <div className="space-y-3 p-4 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)]">
            <p className="text-xs text-[var(--kq-text)] leading-relaxed">
              Sign in with Google to join duel <strong>{roomCode}</strong> and play the exact same puzzle seed head-to-head with live cloud scoring.
            </p>
            <button
              onClick={() => void onSignIn()}
              className="w-full min-h-[44px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white text-xs font-bold"
            >
              Sign in with Google to Enter Duel
            </button>
          </div>
        ) : loading ? (
          <div className="py-8 text-center text-xs font-semibold text-[var(--kq-muted)]">
            Connecting to room {roomCode}...
          </div>
        ) : errorMsg || !room ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-2xl p-3">
              {errorMsg || 'Duel room unavailable.'}
            </p>
            <button
              onClick={onClose}
              className="w-full min-h-[42px] rounded-2xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)]"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            {/* Shareable URL Bar */}
            <div className="p-3 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-[var(--kq-muted)]">
                <span className="flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5" /> Shareable Duel Link
                </span>
                <span className="tabular-nums">{room.questionCount} Puzzles · Same Seed</span>
              </div>
              <div className="flex items-center gap-2">
                <p className="flex-1 min-w-0 text-xs font-semibold text-[var(--kq-text)] truncate bg-[var(--kq-surface)] px-2.5 py-2 rounded-xl border border-[var(--kq-border)]">
                  {shareUrl}
                </p>
                <button
                  onClick={handleCopyShareLink}
                  className="min-h-[36px] px-3 rounded-xl bg-[#5C11ED] text-white text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Live Head-to-Head Scoreboard */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                  Host {isHost ? '(You)' : ''}
                </p>
                <p className="text-sm font-bold text-[var(--kq-text)] truncate">{room.hostName}</p>
                {room.hostFinished ? (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {room.hostScore} pts · {room.hostCorrect}/{room.questionCount}
                  </p>
                ) : (
                  <p className="text-[11px] text-[var(--kq-muted)] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Not finished yet
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--kq-bg)] border border-[var(--kq-border)] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--kq-muted)]">
                  Challenger {isGuest ? '(You)' : ''}
                </p>
                <p className="text-sm font-bold text-[var(--kq-text)] truncate">
                  {room.guestName || 'Waiting for friend...'}
                </p>
                {room.guestFinished ? (
                  <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {room.guestScore} pts · {room.guestCorrect}/{room.questionCount}
                  </p>
                ) : room.guestUid ? (
                  <p className="text-[11px] text-[#5C11ED] dark:text-[#CEF818] flex items-center gap-1">
                    <Users className="w-3 h-3" /> In match
                  </p>
                ) : (
                  <p className="text-[11px] text-[var(--kq-muted)]">Share link to invite</p>
                )}
              </div>
            </div>

            {/* Result Banner or Action CTA */}
            {room.status === 'FINISHED' ? (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2B126E] to-[#1E0B5C] text-white border border-[#5C11ED] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy className="w-6 h-6 text-[#CEF818] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#CEF818] uppercase tracking-wider">
                      Duel Complete
                    </p>
                    <p className="text-sm font-bold truncate">
                      Winner: {room.winnerName || room.hostName}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="min-h-[36px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold shrink-0"
                >
                  Done
                </button>
              </div>
            ) : canJoin ? (
              <button
                disabled={joining}
                onClick={() => void handleJoinClick()}
                className="w-full min-h-[46px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Users className="w-4 h-4 text-[#CEF818]" />
                {joining ? 'Joining...' : `Join ${room.hostName}'s Duel`}
              </button>
            ) : (isHost || isGuest) && !myFinished ? (
              <button
                onClick={() => onStartSeededMatch(room)}
                className="w-full min-h-[46px] rounded-2xl bg-[#5C11ED] hover:bg-[#3A0AA8] text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 text-[#CEF818] fill-current" />
                Play Seeded Duel ({room.questionCount} Puzzles)
              </button>
            ) : myFinished ? (
              <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300 text-center">
                Your score is locked in! Waiting for your opponent to finish — results update live here.
              </div>
            ) : (
              <p className="text-xs text-[var(--kq-muted)] text-center">
                This room already has two active players.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};
