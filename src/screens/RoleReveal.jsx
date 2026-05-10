import { CheckCircle2, Eye, ShieldQuestion } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import PlayerCard from '../components/PlayerCard';
import { loadSession, routeForStatus } from '../lib/gameHelpers';
import { supabase, withRetry } from '../lib/supabase';
import { useRoomState } from '../lib/useRoomState';

export default function RoleReveal() {
  const session = useMemo(() => loadSession(), []);
  const navigate = useNavigate();
  const notify = useToast();
  const { room, players, loading, error } = useRoomState(session?.roomCode);
  const [revealed, setRevealed] = useState(false);
  const [readying, setReadying] = useState(false);

  const currentPlayer = players.find((player) => player.id === session?.playerId);
  const hasDifferentCricketer = room?.imposter_player_id === session?.playerId;
  const assignedCricketer = hasDifferentCricketer ? room?.imposter_cricketer : room?.normal_cricketer;
  const allReady = players.length > 0 && players.every((player) => player.is_ready_to_vote);

  useEffect(() => {
    if (!session) navigate('/', { replace: true });
  }, [navigate, session]);

  useEffect(() => {
    if (room && room.status !== 'revealing') navigate(routeForStatus(room.status), { replace: true });
  }, [navigate, room]);

  useEffect(() => {
    async function advance() {
      if (!room || !allReady || room.status !== 'revealing') return;
      const deadline = new Date(Date.now() + 120_000).toISOString();
      try {
        await Promise.all(players.map((player) => withRetry(() => supabase.from('players').update({ voted_for: null, is_ready_to_vote: false }).eq('id', player.id))));
        await withRetry(() =>
          supabase
            .from('rooms')
            .update({ status: 'voting', voting_deadline: deadline })
            .eq('code', room.code)
            .eq('status', 'revealing'),
        );
      } catch (err) {
        notify({ type: 'error', message: err.message });
      }
    }

    advance();
  }, [allReady, notify, players, room]);

  async function markReady() {
    if (!currentPlayer) return;
    setReadying(true);
    try {
      await withRetry(() => supabase.from('players').update({ is_ready_to_vote: true }).eq('id', currentPlayer.id));
    } catch (err) {
      notify({ type: 'error', message: err.message });
    } finally {
      setReadying(false);
    }
  }

  if (!session) return null;
  if (loading) return <main className="page-shell"><LoadingSpinner label="Preparing roles..." /></main>;
  if (error) return <main className="page-shell"><div className="glass-card page-inner">{error}</div></main>;
  if (!room || !currentPlayer) return null;

  return (
    <main className="page-shell">
      <section className="page-inner max-w-3xl space-y-5">
        <div>
          <p className="text-sm font-extrabold uppercase tracking-[0.28em] text-pitch-gold">Your Cricketer</p>
          <h1 className="font-display text-4xl font-bold text-pitch-text">Memorize your cricketer</h1>
        </div>

        <div className="glass-card">
          <div className="[perspective:1000px]">
            <div className={`card-flip relative min-h-[300px] ${revealed ? 'is-flipped' : ''}`}>
              <div className="card-face absolute inset-0 flex flex-col items-center justify-center rounded-lg border border-emerald-300/15 bg-black/25 p-6 text-center">
                <ShieldQuestion className="h-16 w-16 text-pitch-green" />
                <h2 className="mt-4 font-display text-3xl font-bold">Your cricketer is hidden</h2>
                <button type="button" onClick={() => setRevealed(true)} className="btn-primary mt-6 justify-center">
                  <Eye className="h-5 w-5" />
                  Reveal
                </button>
              </div>
              <div className="card-face card-back absolute inset-0 flex flex-col items-center justify-center rounded-lg border border-pitch-green/35 bg-pitch-surface p-6 text-center shadow-neon">
                <h2 className="mt-3 font-display text-5xl font-bold text-pitch-text">{assignedCricketer}</h2>
                <p className="mt-4 max-w-md text-emerald-50/70">
                  Memorize this cricketer. You'll need to figure out who has the different cricketer during voting.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-extrabold">Ready check</h2>
            <p className="text-sm text-emerald-50/65">{players.filter((player) => player.is_ready_to_vote).length} of {players.length} ready</p>
          </div>
          <div className="space-y-3">
            {players.map((player) => (
              <PlayerCard key={player.id} player={player} isSelf={player.id === session.playerId} isHost={player.id === room.host_player_id} compact />
            ))}
          </div>
          <button type="button" onClick={markReady} disabled={!revealed || currentPlayer.is_ready_to_vote || readying} className="btn-primary mt-5 w-full justify-center">
            <CheckCircle2 className="h-5 w-5" />
            {currentPlayer.is_ready_to_vote ? 'Ready' : "I'm Ready"}
          </button>
        </div>
      </section>
    </main>
  );
}
