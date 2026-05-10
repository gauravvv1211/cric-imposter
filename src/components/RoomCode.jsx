import { Copy } from 'lucide-react';

export default function RoomCode({ code, onCopy }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-emerald-300/20 bg-black/20 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-pitch-gold">Room Code</p>
        <p className="font-display text-4xl font-bold text-pitch-text">{code}</p>
      </div>
      <button type="button" onClick={onCopy} className="btn-secondary min-h-11 justify-center">
        <Copy className="h-4 w-4" />
        Copy
      </button>
    </div>
  );
}
