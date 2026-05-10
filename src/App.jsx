import { AnimatePresence, motion } from 'framer-motion';
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import LoadingSpinner from './components/LoadingSpinner';
import Toast from './components/Toast';
import { clearSession, loadSession, routeForStatus, sortPlayers } from './lib/gameHelpers';
import { supabase } from './lib/supabase';

const CreateGame = lazy(() => import('./screens/CreateGame'));
const GameOver = lazy(() => import('./screens/GameOver'));
const Home = lazy(() => import('./screens/Home'));
const JoinGame = lazy(() => import('./screens/JoinGame'));
const Lobby = lazy(() => import('./screens/Lobby'));
const RoleReveal = lazy(() => import('./screens/RoleReveal'));
const VotingPhase = lazy(() => import('./screens/VotingPhase'));

const ToastContext = createContext(null);

export function useToast() {
  return useContext(ToastContext);
}

function PageTransition({ children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
      {children}
    </motion.div>
  );
}

function SessionRestorer() {
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useToast();

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const session = loadSession();
      if (!session?.roomCode || !session?.playerId || !supabase) return;

      const { data: room, error: roomError } = await supabase.from('rooms').select('*').eq('code', session.roomCode).maybeSingle();
      if (cancelled) return;
      if (roomError) {
        notify({ type: 'error', message: roomError.message });
        return;
      }
      if (!room) {
        clearSession();
        if (location.pathname !== '/') navigate('/');
        return;
      }

      const { data: player } = await supabase.from('players').select('id').eq('id', session.playerId).maybeSingle();
      if (cancelled) return;
      if (!player) {
        clearSession();
        if (location.pathname !== '/') navigate('/');
        return;
      }

      const target = routeForStatus(room.status);
      const publicRoutes = ['/', '/create', '/join'];
      if (publicRoutes.includes(location.pathname) || (target !== location.pathname && location.pathname !== '/role-reveal')) {
        navigate(target, { replace: true });
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, [location.pathname, navigate, notify]);

  return null;
}

function RealtimePresence() {
  const notify = useToast();
  const location = useLocation();

  useEffect(() => {
    const session = loadSession();
    if (!session?.roomCode || !session?.playerId || !supabase) return undefined;

    const channel = supabase.channel(`presence-${session.roomCode}`, {
      config: {
        presence: {
          key: session.playerId,
        },
      },
    });

    async function reconcilePresence() {
      try {
        const state = channel.presenceState();
        const onlineIds = new Set(
          Object.values(state)
            .flat()
            .map((entry) => entry.playerId)
            .filter(Boolean),
        );

        if (!onlineIds.has(session.playerId)) return;

        const [{ data: room, error: roomError }, { data: players, error: playersError }] = await Promise.all([
          supabase.from('rooms').select('*').eq('code', session.roomCode).maybeSingle(),
          supabase.from('players').select('*').eq('room_code', session.roomCode),
        ]);

        if (roomError) throw roomError;
        if (playersError) throw playersError;
        if (!room || !players?.length) return;

        const orderedOnlinePlayers = sortPlayers(players).filter((player) => onlineIds.has(player.id));
        const electedHost = orderedOnlinePlayers[0];
        if (electedHost?.id === session.playerId && !onlineIds.has(room.host_player_id)) {
          await supabase.from('rooms').update({ host_player_id: electedHost.id }).eq('code', room.code);
          notify({ type: 'info', message: 'Host changed to the next online player.' });
        }
      } catch (error) {
        notify({ type: 'error', message: error.message });
      }
    }

    channel.on('presence', { event: 'sync' }, reconcilePresence);
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ playerId: session.playerId, onlineAt: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [location.pathname, notify]);

  return null;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<main className="page-shell"><LoadingSpinner /></main>}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/create" element={<PageTransition><CreateGame /></PageTransition>} />
          <Route path="/join" element={<PageTransition><JoinGame /></PageTransition>} />
          <Route path="/lobby" element={<PageTransition><Lobby /></PageTransition>} />
          <Route path="/role" element={<PageTransition><RoleReveal /></PageTransition>} />
          <Route path="/role-reveal" element={<Navigate to="/role" replace />} />
          <Route path="/vote" element={<PageTransition><VotingPhase /></PageTransition>} />
          <Route path="/voting" element={<Navigate to="/vote" replace />} />
          <Route path="/game-over" element={<PageTransition><GameOver /></PageTransition>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export default function App() {
  const [toast, setToast] = useState(null);

  const notify = useCallback((nextToast) => {
    setToast(nextToast);
    window.clearTimeout(notify.timeout);
    notify.timeout = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const toastApi = useMemo(() => notify, [notify]);

  return (
    <ToastContext.Provider value={toastApi}>
      <BrowserRouter>
        <SessionRestorer />
        <RealtimePresence />
        <AnimatedRoutes />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </BrowserRouter>
    </ToastContext.Provider>
  );
}
