import { LogOut, Play, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import PlayerCard from '../components/PlayerCard';
import RoomCode from '../components/RoomCode';
import {
  clearSession,
  loadSession,
  pickCricketerPair,
  routeForStatus,
  saveSession,
  shuffleArray,
} from '../lib/gameHelpers';
import { supabase, withRetry } from '../lib/supabase';
import { useRoomState } from '../lib/useRoomState';

export default function Lobby() {
  const session = useMemo(() => loadSession(), []);
  const navigate = useNavigate();
  const notify = useToast();
  const { room, players, loading, error, refresh } = useRoomState(session?.roomCode);
  const [starting, setStarting] = useState(false);

  const currentPlayer = players.find((player) => player.id === session?.playerId);
  const isHost = room?.host_player_id === session?.playerId;
  const isFull = room && players.length >= room.num_players;

  useEffect(() => {
    if (!session) navigate('/', { replace: true });
  }, [navigate, session]);

  useEffect(() => {
    if (room && room.status !== 'waiting') navigate(routeForStatus(room.status), { replace: true });
  }, [navigate, room]);

  useEffect(() => {
    if (!loading && (!room || !currentPlayer)) {
      clearSession();
      navigate('/', { replace: true });
    }
  }, [currentPlayer, loading, navigate, room]);

  useEffect(() => {
    if (currentPlayer && session) {
      saveSession({ ...session, playerName: currentPlayer.name });
    }
  }, [currentPlayer, session]);

  useEffect(() => {
    async function repairHost() {
      if (!room || !players.length) return;
      if (players.some((player) => player.id === room.host_player_id)) return;
      const nextHost = players[0];
      await supabase.from('rooms').update({ host_player_id: nextHost.id }).eq('code', room.code);
      if (nextHost.id === session?.playerId) notify({ type: 'info', message: 'You are now the host.' });
    }

    repairHost();
  }, [notify, players, room, session?.playerId]);

  async function copyCode() {
    await navigator.clipboard.writeText(room.code);
    notify({ type: 'success', message: 'Room code copied.' });
  }

  async function startGame() {
    if (!room || !isHost) return;
    if (!isFull) {
      notify({ type: 'error', message: `Waiting for ${room.num_players - players.length} more player${room.num_players - players.length === 1 ? '' : 's'}.` });
      return;
    }

    setStarting(true);
    try {
      const latest = await refresh();
      const latestRoom = latest?.room ?? room;
      const latestPlayers = latest?.players ?? players;
      if (latestPlayers.length < latestRoom.num_players) {
        notify({ type: 'error', message: 'A player left before the match started.' });
        return;
      }
      const orderedPlayers = shuffleArray(latestPlayers);
      const imposter = orderedPlayers[Math.floor(Math.random() * orderedPlayers.length)];
      const pair = pickCricketerPair(latestRoom.difficulty);

      await withRetry(() => supabase.from('messages').delete().eq('room_code', latestRoom.code));
      await Promise.all(
        orderedPlayers.map((player, index) =>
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
            status: 'revealing',
            normal_cricketer: pair.normal,
            imposter_cricketer: pair.imposter,
            imposter_player_id: imposter.id,
            winner: null,
            voting_deadline: null,
          })
          .eq('code', latestRoom.code)
          .eq('status', 'waiting'),
      );
      navigate('/role');
    } catch (err) {
      notify({ type: 'error', message: err.message });
    } finally {
      setStarting(false);
    }
  }

  async function leaveRoom() {
    if (!session?.playerId || !session?.roomCode) return;
    try {
      await withRetry(() => supabase.from('players').delete().eq('id', session.playerId));
      if (room?.host_player_id === session.playerId) {
        const nextHost = players.find((player) => player.id !== session.playerId);
        if (nextHost) {
          await withRetry(() => supabase.from('rooms').update({ host_player_id: nextHost.id }).eq('code', session.roomCode));
        } else {
          await withRetry(() => supabase.from('rooms').delete().eq('code', session.roomCode));
        }
      }
      clearSession();
      navigate('/');
    } catch (err) {
      notify({ type: 'error', message: err.message });
    }
  }

  if (!session) return null;
  if (loading) return <main className="page-shell"><LoadingSpinner /></main>;
  if (error) return <main className="page-shell"><div className="glass-card page-inner">{error}</div></main>;
  if (!room || !currentPlayer) return null;

  return (
    <main className="page-shell">
      <section className="page-inner space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.28em] text-pitch-gold">Lobby</p>
            <h1 className="font-display text-4xl font-bold text-pitch-text">Build the XI</h1>
          </div>
          <button type="button" onClick={leaveRoom} className="btn-secondary justify-center">
            <LogOut className="h-4 w-4" />
            Leave
          </button>
        </div>

        <RoomCode code={room.code} onCopy={copyCode} />

        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="glass-card">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold">Players</h2>
                <p className="text-sm text-emerald-50/65">{players.length} of {room.num_players} joined</p>
              </div>
              <Users className="h-6 w-6 text-pitch-green" />
            </div>
            <div className="space-y-3">
              {players.map((player) => (
                <PlayerCard
                  key={player.id}
                  player={player}
                  isHost={player.id === room.host_player_id}
                  isSelf={player.id === session.playerId}
                  compact
                />
              ))}
            </div>
          </div>

          <aside className="glass-card h-fit">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-pitch-gold">Match settings</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-emerald-50/65">Difficulty</dt>
                <dd className="font-bold capitalize">{room.difficulty}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-emerald-50/65">Squad size</dt>
                <dd className="font-bold">{room.num_players}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-emerald-50/65">Host</dt>
                <dd className="max-w-[12rem] truncate font-bold">{players.find((player) => player.id === room.host_player_id)?.name ?? 'Assigning'}</dd>
              </div>
            </dl>
            <button type="button" onClick={startGame} disabled={!isHost || !isFull || starting} className="btn-primary mt-6 w-full justify-center">
              <Play className="h-5 w-5" />
              {starting ? 'Starting...' : 'Start Game'}
            </button>
            {!isHost ? <p className="mt-3 text-center text-sm text-emerald-50/60">Waiting for the host to start.</p> : null}
            {isHost && !isFull ? <p className="mt-3 text-center text-sm text-emerald-50/60">Start unlocks when the room is full.</p> : null}
          </aside>
        </div>
      </section>
    </main>
  );
}
