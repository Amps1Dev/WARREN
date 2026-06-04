type RiskLevel = 'High' | 'Medium' | 'Low';

export function RiskBadge({ level }: { level: RiskLevel }) {
  const styles = {
    High: 'bg-red-500/15 text-red-400 border-red-500/30',
    Medium: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    Low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[level]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${level === 'High' ? 'bg-red-400' : level === 'Medium' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
      {level}
    </span>
  );
}
