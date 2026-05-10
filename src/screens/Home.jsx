import { motion } from 'framer-motion';
import { LogIn, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <main className="page-shell pitch-lines relative flex items-center">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          className="absolute left-[8%] top-[18%] h-28 w-28 rounded-full border-4 border-pitch-green/35"
          animate={{ rotate: 360 }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="absolute bottom-[16%] right-[10%] h-20 w-20 rounded-full border-2 border-pitch-gold/40"
          animate={{ y: [0, -18, 0], rotate: [0, 20, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-pitch-green/10" />
      </div>

      <section className="page-inner relative grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="max-w-2xl">
          <p className="mb-3 text-sm font-extrabold uppercase tracking-[0.32em] text-pitch-gold">Realtime social deduction</p>
          <h1 className="font-display text-5xl font-extrabold leading-[0.95] text-pitch-text sm:text-6xl lg:text-7xl">
            Cricket Mystery
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-emerald-50/80">
            Everyone gets a cricketer name, but one player secretly has a different name. Figure out who has the odd cricketer during voting.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/create" className="btn-primary justify-center">
              <PlusCircle className="h-5 w-5" />
              Create Game
            </Link>
            <Link to="/join" className="btn-secondary justify-center">
              <LogIn className="h-5 w-5" />
              Join Game
            </Link>
          </div>
        </div>

        <motion.div
          className="glass-card animate-float"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.12 }}
        >
          <div className="relative mx-auto aspect-[4/5] max-w-sm overflow-hidden rounded-lg border border-emerald-300/15 bg-[#123411]">
            <div className="absolute inset-x-[26%] top-0 h-full border-x-2 border-pitch-gold/30" />
            <div className="absolute inset-x-[38%] top-[12%] h-[76%] rounded-full border border-pitch-green/35" />
            <div className="absolute left-1/2 top-[12%] h-[76%] w-[6px] -translate-x-1/2 rounded-full bg-pitch-green/30" />
            <motion.div
              className="absolute left-[18%] top-[20%] h-16 w-16 rounded-full bg-pitch-gold shadow-gold"
              animate={{ x: ['0%', '220%', '10%'], y: ['0%', '150%', '260%'] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="absolute bottom-5 left-5 right-5 rounded-lg border border-white/10 bg-black/25 p-4 backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-pitch-green">Current clue</p>
              <p className="mt-2 text-xl font-extrabold">“Ice in a chase, fire in a final.”</p>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
