import { ArrowLeft, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../App';
import LoadingSpinner from '../components/LoadingSpinner';
import { difficulties } from '../data/cricketers';
import { generateUniqueCode, saveSession } from '../lib/gameHelpers';
import { isSupabaseConfigured, supabase, withRetry } from '../lib/supabase';

export default function CreateGame() {
  const [name, setName] = useState('');
  const [numPlayers, setNumPlayers] = useState(4);
  const [difficulty, setDifficulty] = useState('easy');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const notify = useToast();

  async function handleSubmit(event) {
    event.preventDefault();
    const playerName = name.trim().replace(/\s+/g, ' ');
    if (playerName.length < 2) {
      notify({ type: 'error', message: 'Enter a player name with at least 2 characters.' });
      return;
    }
    if (!isSupabaseConfigured) {
      notify({ type: 'error', message: 'Supabase env vars are missing. Add them to .env.local and restart Vite.' });
      return;
    }

    setLoading(true);
    try {
      const code = await generateUniqueCode(supabase);
      await withRetry(() =>
        supabase.from('rooms').insert({
          code,
          host_player_id: null,
          status: 'waiting',
          num_players: Number(numPlayers),
          difficulty,
          winner: null,
          voting_deadline: null,
        }),
      );

      const { data: host } = await withRetry(() =>
        supabase
          .from('players')
          .insert({
            room_code: code,
            name: playerName,
            is_ready_to_vote: false,
            voted_for: null,
            is_eliminated: false,
          })
          .select('*')
          .single(),
      );

      await withRetry(() => supabase.from('rooms').update({ host_player_id: host.id }).eq('code', code));
      saveSession({ roomCode: code, playerId: host.id, playerName: host.name });
      notify({ type: 'success', message: `Room ${code} created.` });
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
          <h1 className="font-display text-4xl font-bold text-pitch-text">Create Game</h1>
          <p className="mt-2 text-emerald-50/75">Set the squad size and difficulty, then share the room code.</p>

          {loading ? <LoadingSpinner label="Creating room..." /> : null}

          <form onSubmit={handleSubmit} className={loading ? 'hidden' : 'mt-6 space-y-5'}>
            <div className="space-y-2">
              <label className="label" htmlFor="name">Player name</label>
              <input id="name" className="field" value={name} onChange={(event) => setName(event.target.value)} maxLength={28} autoComplete="name" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="label" htmlFor="players">Number of players</label>
                <select id="players" className="field" value={numPlayers} onChange={(event) => setNumPlayers(event.target.value)}>
                  {[3, 4, 5, 6, 7, 8].map((count) => (
                    <option key={count} value={count}>{count} players</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label" htmlFor="difficulty">Difficulty</label>
                <select id="difficulty" className="field" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                  {difficulties.map((item) => (
                    <option key={item.id} value={item.id}>{item.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {difficulties.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDifficulty(item.id)}
                  className={`rounded-lg border p-4 text-left transition ${difficulty === item.id ? 'border-pitch-green bg-pitch-green/15' : 'border-emerald-300/15 bg-white/[0.04]'}`}
                >
                  <span className="block font-bold">{item.label}</span>
                  <span className="mt-1 block text-sm text-emerald-50/65">{item.detail}</span>
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary w-full justify-center">
              <Sparkles className="h-5 w-5" />
              Create Room
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
