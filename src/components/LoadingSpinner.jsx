export default function LoadingSpinner({ label = 'Loading match...' }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-4 text-pitch-text">
      <div className="h-12 w-12 rounded-full border-4 border-pitch-green/20 border-t-pitch-green animate-spin" />
      <p className="text-sm font-semibold text-emerald-100/80">{label}</p>
    </div>
  );
}
