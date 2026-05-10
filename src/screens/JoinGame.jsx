import { ArrowLeft, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import { makeUniquePlayerName, saveSession } from '../lib/gameHelpers';
import { isSupabaseConfigured, supabase, withRetry } from '../lib/supabase';

export default function JoinGame() {
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const notify = useToast();

  async function handleSubmit(event) {
    event.preventDefault();
    const playerName = name.trim().replace(/\s+/g, ' ');
    const code = roomCode.trim();

    if (playerName.length < 2) {
      notify({ type: 'error', message: 'Enter a player name with at least 2 characters.' });
      return;
    }
    if (!/^\d{4}$/.test(code)) {
      notify({ type: 'error', message: 'Room code must be 4 digits.' });
      return;
    }
    if (!isSupabaseConfigured) {
      notify({ type: 'error', message: 'Supabase env vars are missing. Add them to .env.local and restart Vite.' });
      return;
    }

    setLoading(true);
    try {
      const { data: room, error: roomError } = await supabase.from('rooms').select('*').eq('code', code).maybeSingle();
      if (roomError) throw roomError;
      if (!room) throw new Error('Room not found.');
      if (room.status !== 'waiting') throw new Error('Game already in progress.');

      const { data: players, error: playersError } = await supabase.from('players').select('*').eq('room_code', code);
      if (playersError) throw playersError;
      if ((players ?? []).length >= room.num_players) throw new Error('Room is full.');

      const uniqueName = makeUniquePlayerName(playerName, players ?? []);
      const { data: player } = await withRetry(() =>
        supabase
          .from('players')
          .insert({
            room_code: code,
            name: uniqueName,
            is_ready_to_vote: false,
            voted_for: null,
            is_eliminated: false,
          })
          .select('*')
          .single(),
      );

      saveSession({ roomCode: code, playerId: player.id, playerName: player.name });
      notify({ type: 'success', message: uniqueName === playerName ? 'Joined room.' : `Joined as ${uniqueName}.` });
      navigate('/lobby');
    } catch (error) {
      notify({ type: 'error', message: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="page-inner max-w-2xl">
        <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-100/75 hover:text-pitch-green">
          <ArrowLeft className="h-4 w-4" />
          Home
        </Link>
        <div className="glass-card">
          <h1 className="font-display text-4xl font-bold text-pitch-text">Join Game</h1>
          <p className="mt-2 text-emerald-50/75">Enter the 4-digit room code from the host.</p>
          {loading ? <LoadingSpinner label="Joining room..." /> : null}
          <form onSubmit={handleSubmit} className={loading ? 'hidden' : 'mt-6 space-y-5'}>
            <div className="space-y-2">
              <label className="label" htmlFor="join-name">Player name</label>
              <input id="join-name" className="field" value={name} onChange={(event) => setName(event.target.value)} maxLength={28} autoComplete="name" />
            </div>
            <div className="space-y-2">
              <label className="label" htmlFor="room-code">Room code</label>
              <input
                id="room-code"
                className="field text-center text-3xl font-extrabold tracking-[0.35em]"
                value={roomCode}
                onChange={(event) => setRoomCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </div>
            <button type="submit" className="btn-primary w-full justify-center">
              <LogIn className="h-5 w-5" />
              Join Room
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
