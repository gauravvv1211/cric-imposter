import { Clock3 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatTime } from '../lib/gameHelpers';

export default function Timer({ deadline, onExpire }) {
  const end = useMemo(() => (deadline ? new Date(deadline).getTime() : 0), [deadline]);
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((end - Date.now()) / 1000)));

  useEffect(() => {
    if (!end) return undefined;
    let fired = false;
    const tick = () => {
      const next = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0 && !fired) {
        fired = true;
        onExpire?.();
      }
    };
    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [end, onExpire]);

  return (
    <div className="sticky top-3 z-20 mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-lg border border-pitch-gold/30 bg-pitch-surface/95 px-4 py-3 text-pitch-text shadow-gold backdrop-blur">
      <Clock3 className="h-5 w-5 text-pitch-gold" />
      <span className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-100/75">Vote timer</span>
      <span className="font-display text-2xl font-bold text-pitch-gold">{formatTime(remaining)}</span>
    </div>
  );
}
