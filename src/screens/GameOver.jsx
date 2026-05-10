import { Home, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import PlayerCard from '../components/PlayerCard';
import { clearSession, loadSession, tallyVotes } from '../lib/gameHelpers';
import { supabase, withRetry } from '../lib/supabase';
import { useRoomState } from '../lib/useRoomState';

export default function GameOver() {
  const session = useMemo(() => loadSession(), []);
  const navigate = useNavigate();
  const notify = useToast();
  const { room, players, loading, error } = useRoomState(session?.roomCode);
  const [busy, setBusy] = useState('');

  const currentPlayer = players.find((player) => player.id === session?.playerId);
  const differentCricketerPlayer = players.find((player) => player.id === room?.imposter_player_id);
  const eliminated = players.find((player) => player.is_eliminated);
  const isHost = room?.host_player_id === session?.playerId;
  const votes = tallyVotes(players).counts;

  useEffect(() => {
    if (!session) navigate('/', { replace: true });
  }, [navigate, session]);

  useEffect(() => {
    if (room && room.status !== 'finished') navigate('/lobby', { replace: true });
  }, [navigate, room]);

  async function playAgain() {
    if (!room || !isHost) {
      notify({ type: 'error', message: 'Only the host can restart the room.' });
      return;
    }
    setBusy('again');
    try {
      await withRetry(() => supabase.from('messages').delete().eq('room_code', room.code));
      await Promise.all(
        players.map((player) =>
          withRetry(() =>
            supabase
              .from('players')
              .update({
                is_ready_to_vote: false,
                voted_for: null,
                is_eliminated: false,
              })
              .eq('id', player.id),
          ),
        ),
      );
      await withRetry(() =>
        supabase
          .from('rooms')
          .update({
            status: 'waiting',
            normal_cricketer: null,
            imposter_cricketer: null,
            imposter_player_id: null,
            winner: null,
            voting_deadline: null,
          })
          .eq('code', room.code),
      );
      navigate('/lobby');
    } catch (err) {
      notify({ type: 'error', message: err.message });
    } finally {
      setBusy('');
    }
  }

  async function endGame() {
    if (!room) return;
    setBusy('end');
    try {
      if (isHost) {
        await withRetry(() => supabase.from('messages').delete().eq('room_code', room.code));
        await withRetry(() => supabase.from('players').delete().eq('room_code', room.code));
        await withRetry(() => supabase.from('rooms').delete().eq('code', room.code));
      } else if (session?.playerId) {
        await withRetry(() => supabase.from('players').delete().eq('id', session.playerId));
      }
      clearSession();
      navigate('/');
    } catch (err) {
      notify({ type: 'error', message: err.message });
    } finally {
      setBusy('');
    }
  }

  if (!session) return null;
  if (loading) return <main className="page-shell"><LoadingSpinner label="Calculating result..." /></main>;
  if (error) return <main className="page-shell"><div className="glass-card page-inner">{error}</div></main>;
  if (!room || !currentPlayer) return null;

  return (
    <main className="page-shell">
      <section className="page-inner space-y-5">
        <div className="glass-card overflow-hidden">
          <div className="flex flex-col items-center text-center">
            <Trophy className={`h-16 w-16 ${room.winner === 'players' ? 'text-pitch-green' : 'text-pitch-gold'}`} />
            <p className="mt-4 text-sm font-extrabold uppercase tracking-[0.28em] text-pitch-gold">Game over</p>
            <h1 className="mt-2 animate-[pulse_1s_ease-in-out_1] font-display text-5xl font-bold text-pitch-text">
              {room.winner === 'players' ? 'Correct Guess!' : 'Wrong Guess!'}
            </h1>
            <p className="mt-4 max-w-2xl text-emerald-50/75">
              The player with the different cricketer was <span className="font-extrabold text-pitch-gold">{differentCricketerPlayer?.name ?? 'unknown'}</span>. Most players had: <span className="font-extrabold text-pitch-green">{room.normal_cricketer}</span>. Different cricketer: <span className="font-extrabold text-pitch-gold">{room.imposter_cricketer}</span>.
            </p>
            {eliminated ? <p className="mt-2 text-emerald-50/75">Eliminated player: <span className="font-bold text-pitch-red">{eliminated.name}</span>.</p> : null}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="glass-card">
            <h2 className="text-xl font-extrabold">Vote breakdown</h2>
            <div className="mt-4 space-y-3">
              {votes.map((entry) => {
                const player = players.find((item) => item.id === entry.playerId);
                return player ? (
                  <PlayerCard key={entry.playerId} player={player} isSelf={player.id === session.playerId} isHost={player.id === room.host_player_id} votes={entry.votes} />
                ) : null;
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={playAgain} disabled={busy !== ''} className="btn-primary flex-1 justify-center">
            <RotateCcw className="h-5 w-5" />
            Play Again
          </button>
          <button type="button" onClick={endGame} disabled={busy !== ''} className="btn-danger flex-1 justify-center">
            <Home className="h-5 w-5" />
            End Game
          </button>
        </div>
      </section>
    </main>
  );
}
