import { Crown, ShieldAlert, UserCheck } from 'lucide-react';
import { getAvatarColor, getInitials } from '../lib/gameHelpers';

export default function PlayerCard({
  player,
  isHost = false,
  isCurrent = false,
  isSelf = false,
  compact = false,
  votes = null,
  action = null,
}) {
  return (
    <div
      className={`rounded-lg border p-4 transition ${
        isCurrent
          ? 'border-pitch-green bg-pitch-green/15 shadow-neon'
          : 'border-emerald-300/15 bg-white/[0.06]'
      } ${player.is_eliminated ? 'opacity-60' : ''}`}
    >
      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-pitch-bg"
          style={{ backgroundColor: getAvatarColor(player.name) }}
        >
          {getInitials(player.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="break-words font-bold text-pitch-text">{player.name}</p>
            {isSelf ? <span className="badge border-pitch-green/30 text-pitch-green">You</span> : null}
            {isHost ? (
              <span className="badge border-pitch-gold/30 text-pitch-gold">
                <Crown className="h-3 w-3" />
                Host
              </span>
            ) : null}
          </div>
          {!compact ? (
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-emerald-100/70">
              {player.is_ready_to_vote ? (
                <span className="inline-flex items-center gap-1 text-pitch-green">
                  <UserCheck className="h-3 w-3" />
                  Ready
                </span>
              ) : null}
              {player.is_eliminated ? (
                <span className="inline-flex items-center gap-1 text-pitch-red">
                  <ShieldAlert className="h-3 w-3" />
                  Eliminated
                </span>
              ) : null}
              {votes !== null ? <span>{votes} vote{votes === 1 ? '' : 's'}</span> : null}
            </div>
          ) : null}
        </div>
        {action}
      </div>
    </div>
  );
}
