import { Check, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import PlayerCard from '../components/PlayerCard';
import Timer from '../components/Timer';
import { loadSession, routeForStatus, tallyVotes } from '../lib/gameHelpers';
import { supabase, withRetry } from '../lib/supabase';
import { useRoomState } from '../lib/useRoomState';

export default function VotingPhase() {
  const session = useMemo(() => loadSession(), []);
  const navigate = useNavigate();
  const notify = useToast();
  const { room, players, loading, error } = useRoomState(session?.roomCode);
  const [voting, setVoting] = useState('');
  const [finalizing, setFinalizing] = useState(false);

  const currentPlayer = players.find((player) => player.id === session?.playerId);
  const activePlayers = players.filter((player) => !player.is_eliminated);
  const hasVoted = Boolean(currentPlayer?.voted_for);
  const allVoted = activePlayers.length > 0 && activePlayers.every((player) => player.voted_for);

  const finalizeVoting = useCallback(async () => {
    if (!room || room.status !== 'voting' || finalizing || !activePlayers.length) return;
    setFinalizing(true);
    try {
      const { data: latestRoom, error: roomError } = await supabase.from('rooms').select('*').eq('code', room.code).maybeSingle();
      if (roomError) throw roomError;
      if (!latestRoom || latestRoom.status !== 'voting') return;

      const { data: latestPlayers, error: playersError } = await supabase.from('players').select('*').eq('room_code', room.code);
      if (playersError) throw playersError;
      const { counts, eliminatedPlayerId } = tallyVotes(latestPlayers ?? players);
      const eliminated = (latestPlayers ?? players).find((player) => player.id === eliminatedPlayerId);
      if (!eliminated) throw new Error('Could not finalize voting.');
      const winner = eliminated.id === room.imposter_player_id ? 'players' : 'imposter';

      await withRetry(() => supabase.from('players').update({ is_eliminated: true }).eq('id', eliminated.id));
      await withRetry(() =>
        supabase
          .from('rooms')
          .update({ status: 'finished', winner })
          .eq('code', room.code)
          .eq('status', 'voting'),
      );
      notify({
        type: 'info',
        message: `${eliminated.name} was eliminated with ${counts.find((entry) => entry.playerId === eliminated.id)?.votes ?? 0} vote(s).`,
      });
    } catch (err) {
      notify({ type: 'error', message: err.message });
      setFinalizing(false);
    }
  }, [activePlayers.length, finalizing, notify, players, room]);

  useEffect(() => {
    if (!session) navigate('/', { replace: true });
  }, [navigate, session]);

  useEffect(() => {
    if (room && room.status !== 'voting') navigate(routeForStatus(room.status), { replace: true });
  }, [navigate, room]);

  useEffect(() => {
    if (allVoted) finalizeVoting();
  }, [allVoted, finalizeVoting]);

  async function castVote(playerId) {
    if (!currentPlayer || playerId === currentPlayer.id || hasVoted) return;
    setVoting(playerId);
    try {
      await withRetry(() => supabase.from('players').update({ voted_for: playerId }).eq('id', currentPlayer.id).is('voted_for', null));
    } catch (err) {
      notify({ type: 'error', message: err.message });
    } finally {
      setVoting('');
    }
  }

  if (!session) return null;
  if (loading) return <main className="page-shell"><LoadingSpinner label="Opening vote..." /></main>;
  if (error) return <main className="page-shell"><div className="glass-card page-inner">{error}</div></main>;
  if (!room || !currentPlayer) return null;

  return (
    <main className="page-shell">
      <section className="page-inner space-y-5">
        <Timer deadline={room.voting_deadline} onExpire={finalizeVoting} />
        <div>
          <p className="text-sm font-extrabold uppercase tracking-[0.28em] text-pitch-gold">Voting phase</p>
          <h1 className="font-display text-4xl font-bold text-pitch-text">Vote for the odd cricketer</h1>
          <p className="mt-2 text-emerald-50/70">{players.filter((player) => player.voted_for).length} of {activePlayers.length} votes cast</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activePlayers.map((player) => {
            const isSelf = player.id === currentPlayer.id;
            const isSelected = currentPlayer.voted_for === player.id;
            return (
              <button
                key={player.id}
                type="button"
                disabled={isSelf || hasVoted || voting === player.id || finalizing}
                onClick={() => castVote(player.id)}
                className={`min-h-[112px] rounded-lg border p-0 text-left transition ${
                  isSelected
                    ? 'animate-pulseVote border-pitch-green bg-pitch-green/20'
                    : 'border-emerald-300/15 bg-white/[0.05] hover:border-pitch-green/60 hover:bg-pitch-green/10'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <PlayerCard
                  player={player}
                  isSelf={isSelf}
                  compact
                  action={
                    isSelected ? <Check className="h-6 w-6 text-pitch-green" /> : isSelf ? <ShieldAlert className="h-5 w-5 text-emerald-50/45" /> : null
                  }
                />
              </button>
            );
          })}
        </div>

        <div className="glass-card">
          <h2 className="text-xl font-extrabold">Voting rules</h2>
          <p className="mt-2 text-emerald-50/75">
            Vote for one other player. If votes tie, the eliminated player is chosen randomly from the tied leaders. If nobody votes before the timer ends, elimination is random.
          </p>
        </div>
      </section>
    </main>
  );
}
