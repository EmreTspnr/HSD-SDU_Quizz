import type { Player } from '@/shared/contracts';

interface LeaderboardTableProps {
  players: Player[];
  highlightPlayerId?: string | null;
}

export function LeaderboardTable({ players, highlightPlayerId }: LeaderboardTableProps) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="w-full divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900/70">
      {sorted.map((player, index) => {
        const isHighlighted = highlightPlayerId === player.id;
        return (
          <div
            key={player.id}
            className={`flex items-center justify-between px-4 py-3 ${
              isHighlighted ? 'bg-indigo-600/20' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-200">
                {index + 1}
              </span>
              <span className="font-medium text-slate-100">{player.nickname}</span>
              {player.streak >= 2 && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
                  {player.streak}x seri
                </span>
              )}
            </div>
            <span className="font-bold text-indigo-300">{player.score} puan</span>
          </div>
        );
      })}
      {sorted.length === 0 && (
        <p className="px-4 py-6 text-center text-sm text-slate-400">Henüz oyuncu yok.</p>
      )}
    </div>
  );
}
