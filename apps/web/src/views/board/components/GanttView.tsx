import { t } from "@lingui/core/macro";
import { format, isToday } from "date-fns";
import { useMemo } from "react";
import { twMerge } from "tailwind-merge";

interface GanttCard {
  publicId: string;
  title: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
}

interface GanttViewProps {
  cards: GanttCard[];
  cardPrefix?: string;
  cardNumbers?: Record<string, number | null>;
}

const statusBarClass: Record<string, string> = {
  not_started: "bg-light-400 dark:bg-dark-500",
  in_progress: "bg-blue-500",
  pending_review: "bg-amber-500",
  completed: "bg-emerald-500",
  blocked: "bg-red-500",
};

const dayWidth = 44; // px per day

const GanttView = ({ cards, cardPrefix, cardNumbers }: GanttViewProps) => {
  const { domainStart, domainEnd, totalDays } = useMemo(() => {
    let min: Date | null = null;
    let max: Date | null = null;
    for (const card of cards) {
      const start = card.startDate ? new Date(card.startDate) : null;
      const end = card.endDate ? new Date(card.endDate) : null;
      if (start && (!min || start < min)) min = start;
      if (end && (!max || end > max)) max = end;
    }
    if (!min || !max) {
      const now = new Date();
      min = new Date(now.getFullYear(), now.getMonth(), 1);
      max = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }
    // Pad a few days on each side so bars don't touch the edges.
    min = new Date(min.getFullYear(), min.getMonth(), min.getDate() - 3);
    max = new Date(max.getFullYear(), max.getMonth(), max.getDate() + 3);
    const days = Math.round(
      (max.getTime() - min.getTime()) / (24 * 60 * 60 * 1000),
    );
    return { domainStart: min, domainEnd: max, totalDays: Math.max(days, 1) };
  }, [cards]);

  const weekDays = useMemo(() => {
    const out: { date: Date; label: string; isToday: boolean }[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date(domainStart.getFullYear(), domainStart.getMonth(), domainStart.getDate() + i);
      out.push({
        date: d,
        label: format(d, "d"),
        isToday: isToday(d),
      });
    }
    return out;
  }, [domainStart, totalDays]);

  if (cards.length === 0) {
    return (
      <div className="flex h-full items-center justify-center py-20 text-sm text-light-900 dark:text-dark-900">
        {t`No dated cards on this board`}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-auto p-6">
      <div className="mb-2 flex items-center gap-2 text-xs text-light-700 dark:text-dark-800">
        <span className="w-56 flex-none">{t`Task`}</span>
        <div className="flex-1 overflow-x-auto">
          <div className="flex" style={{ width: totalDays * dayWidth }}>
            {weekDays.map((day) => (
              <div
                key={day.date.toISOString()}
                className={twMerge(
                  "flex w-[44px] flex-none items-center justify-center border-b border-light-200 text-center text-[10px] dark:border-dark-200",
                  day.isToday && "bg-accent-50 font-bold text-accent-700 dark:bg-accent-500/10 dark:text-accent-200",
                )}
              >
                {day.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto">
        {cards.map((card) => {
          const start = card.startDate ? new Date(card.startDate) : null;
          const end = card.endDate ? new Date(card.endDate) : null;
          if (!start || !end) return null;
          const startOffset = Math.max(
            Math.round(
              (start.getTime() - domainStart.getTime()) / (24 * 60 * 60 * 1000),
            ),
            0,
          );
          const duration = Math.max(
            Math.round(
              (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000),
            ) + 1,
            1,
          );
          const number = cardNumbers?.[card.publicId];
          return (
            <div key={card.publicId} className="flex items-center gap-2">
              <div className="flex w-56 flex-none items-center gap-2 overflow-hidden">
                  <span className="truncate text-sm text-light-1000 dark:text-dark-1000">
                    {card.title}
                  </span>
                  {number != null && (
                    <span className="flex-none text-xs text-light-500 dark:text-dark-700">
                      {cardPrefix}-{number}
                    </span>
                  )}
                </div>
                <div className="flex-1 overflow-x-auto">
                  <div
                    className="relative h-7"
                    style={{ width: totalDays * dayWidth }}
                  >
                    <div
                      className={twMerge(
                        "absolute top-1 h-5 rounded-full",
                        statusBarClass[card.status] ?? statusBarClass.not_started,
                      )}
                      style={{
                        left: startOffset * dayWidth + 2,
                        width: duration * dayWidth - 4,
                      }}
                      title={card.title}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
  );
};

export default GanttView;
