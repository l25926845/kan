import Link from "next/link";
import { t } from "@lingui/core/macro";
import { useQuery } from "@tanstack/react-query";
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  endOfYear,
  format,
  isToday,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { useMemo, useState } from "react";
import { HiCalendarDays } from "react-icons/hi2";
import { twMerge } from "tailwind-merge";

import { getBoard } from "@kan/api-client";
import { useGetBoards } from "@kan/api-client/hooks";

import { useWorkspace } from "~/providers/workspace";
import { useLocalisation } from "~/hooks/useLocalisation";

type Granularity = "day" | "week" | "month" | "year";

const statusMeta: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  not_started: {
    label: "未开始",
    className:
      "bg-light-200 text-light-700 dark:bg-dark-300 dark:text-dark-800",
    dot: "bg-light-400 dark:bg-dark-500",
  },
  in_progress: {
    label: "进行中",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  pending_review: {
    label: "待评审",
    className:
      "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  completed: {
    label: "已完成",
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  blocked: {
    label: "已阻塞",
    className: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    dot: "bg-red-500",
  },
};

const metaOf = (status: string) =>
  statusMeta[status] ?? {
    label: "未开始",
    className: "text-neutral-600 dark:text-dark-800",
    dot: "bg-light-400 dark:bg-dark-500",
  };

interface ScheduleCard {
  publicId: string;
  title: string;
  boardName: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
}

interface DayBucket {
  key: string;
  date: Date;
  cards: ScheduleCard[];
  isCurrentPeriod: boolean;
  isToday: boolean;
}

const ScheduleView = () => {
  const { dateLocale } = useLocalisation();
  const { workspace } = useWorkspace();
  const [granularity, setGranularity] = useState<Granularity>("week");
  const [anchor, setAnchor] = useState<Date>(() => new Date());

  const { data: boards } = useGetBoards(workspace.publicId, undefined, {
    query: { enabled: !!workspace.publicId, select: (res) => res.data },
  });

  // Pull every card across all boards (summary view carries status + dates).
  const { data: allCards, isLoading } = useQuery({
    queryKey: ["schedule", boards?.map((b) => b.publicId)],
    queryFn: async () => {
      if (!boards?.length) return [];
      const results = await Promise.all(
        boards.map(async (board) => {
          const { data: boardData } = await getBoard(board.publicId, {
            type: "regular",
            cardView: "summary",
          });
          return boardData;
        }),
      );
      return results.flatMap((board) =>
        (board.lists ?? []).flatMap((list) =>
          (list.cards ?? []).map((card) => ({
            publicId: card.publicId,
            title: card.title,
            boardName: board.name,
            status: card.status ?? "not_started",
            startDate: card.startDate,
            endDate: card.endDate,
          })),
        ),
      );
    },
    enabled: !!boards?.length,
  });

  const buckets = useMemo<DayBucket[]>(() => {
    if (!allCards) return [];

    const periodStart =
      granularity === "day"
        ? startOfDay(anchor)
        : granularity === "week"
          ? startOfWeek(anchor)
          : granularity === "month"
            ? startOfMonth(anchor)
            : startOfYear(anchor);

    const periodEnd =
      granularity === "day"
        ? periodStart
        : granularity === "week"
          ? endOfWeek(anchor)
          : granularity === "month"
            ? endOfMonth(anchor)
            : endOfYear(anchor);

    const days = eachDayOfInterval({ start: periodStart, end: periodEnd });

    // Cards with an end date land on every day of their range (single day if
    // only an end date). Cards without any date go to the unscheduled bucket.
    const dayMap = new Map<string, ScheduleCard[]>();
    const unscheduled: ScheduleCard[] = [];

    for (const card of allCards) {
      const start = card.startDate ? new Date(card.startDate) : null;
      const end = card.endDate ? new Date(card.endDate) : null;
      if (!end) {
        unscheduled.push(card);
        continue;
      }
      const from = start && start < end ? start : end;
      for (let d = new Date(from); d <= end; d = addDays(d, 1)) {
        const key = format(d, "yyyy-MM-dd");
        const list = dayMap.get(key) ?? [];
        list.push(card);
        dayMap.set(key, list);
      }
    }

    return days.map((date) => ({
      key: format(date, "yyyy-MM-dd"),
      date,
      cards: dayMap.get(format(date, "yyyy-MM-dd")) ?? [],
      isCurrentPeriod: true,
      isToday: isToday(date),
    }));
  }, [allCards, granularity, anchor]);

  const unscheduledCards = useMemo<ScheduleCard[]>(() => {
    if (!allCards) return [];
    return allCards.filter((card) => !card.endDate);
  }, [allCards]);

  const periodLabel =
    granularity === "day"
      ? format(anchor, "yyyy年M月d日", { locale: dateLocale })
      : granularity === "week"
        ? `${format(startOfWeek(anchor), "M月d日")} – ${format(
            endOfWeek(anchor),
            "M月d日",
          )}`
        : granularity === "month"
          ? format(anchor, "yyyy年M月", { locale: dateLocale })
          : format(anchor, "yyyy年", { locale: dateLocale });

  const shift = (delta: number) => {
    const d = new Date(anchor);
    if (granularity === "day") d.setDate(d.getDate() + delta);
    else if (granularity === "week") d.setDate(d.getDate() + 7 * delta);
    else if (granularity === "month") d.setMonth(d.getMonth() + delta);
    else d.setFullYear(d.getFullYear() + delta);
    setAnchor(d);
  };

  const granularityOptions: { value: Granularity; label: string }[] = [
    { value: "day", label: t`Day` },
    { value: "week", label: t`Week` },
    { value: "month", label: t`Month` },
    { value: "year", label: t`Year` },
  ];

  return (
    <div className="h-full overflow-y-auto p-8">
      <h1 className="mb-6 text-[1.2rem] font-bold tracking-tight text-neutral-900 dark:text-dark-1000">
        {t`Schedule`}
      </h1>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md border border-light-300 bg-light-50 dark:border-dark-300 dark:bg-dark-50">
          {granularityOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setGranularity(option.value)}
              className={twMerge(
                "rounded-l-md px-3 py-1.5 text-xs font-semibold",
                granularity === option.value
                  ? "bg-light-1000 font-bold text-light-50 dark:bg-dark-1000 dark:text-dark-50"
                  : "text-light-900 hover:bg-light-200 dark:text-dark-900 dark:hover:bg-dark-200",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shift(-1)}
            className="rounded-md border border-light-300 px-3 py-1.5 text-xs text-light-900 hover:bg-light-200 dark:border-dark-300 dark:text-dark-900 dark:hover:bg-dark-200"
          >
            {t`Previous`}
          </button>
          <span className="px-3 py-1.5 text-sm font-semibold text-light-1000 dark:text-dark-1000">
            {periodLabel}
          </span>
          <button
            type="button"
            onClick={() => shift(1)}
            className="rounded-md border border-light-300 px-3 py-1.5 text-xs text-light-900 hover:bg-light-200 dark:border-dark-300 dark:text-dark-900 dark:hover:bg-dark-200"
          >
            {t`Next`}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 w-full animate-pulse rounded-md bg-light-200 dark:bg-dark-300" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-2">
              <HiCalendarDays className="h-4 w-4 text-light-700 dark:text-dark-800" />
              <h2 className="text-sm font-semibold text-light-1000 dark:text-dark-1000">
                {t`Unscheduled`}
              </h2>
              <span className="text-xs text-light-700 dark:text-dark-800">
                {t`${unscheduledCards.length} cards`}
              </span>
            </div>
            {unscheduledCards.length === 0 ? (
              <p className="text-sm text-light-900 dark:text-dark-900">
                {t`No unscheduled cards`}
              </p>
            ) : (
              <div className="space-y-1">
                {unscheduledCards.map((card) => (
                  <StatusCard key={card.publicId} card={card} />
                ))}
              </div>
            )}
          </div>

          {granularity === "year" ? (
            <YearView
              buckets={buckets}
              unscheduledCount={unscheduledCards.length}
              dateLocale={dateLocale}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-7">
              {buckets.map((bucket) => (
                <div
                  key={bucket.key}
                  className={twMerge(
                    "flex min-h-40 flex-col gap-1 rounded-md border p-2",
                    bucket.isToday
                      ? "border-accent-500 bg-accent-50 dark:border-accent-600 dark:bg-accent-500/10"
                      : "border-light-200 bg-light-50 dark:border-dark-200 dark:bg-dark-50",
                  )}
                >
                  <div
                    className={twMerge(
                      "px-1 pb-1 text-xs",
                      bucket.isToday
                        ? "font-bold text-accent-700 dark:text-accent-200"
                        : "text-light-700 dark:text-dark-800",
                    )}
                  >
                    {format(bucket.date, granularity === "day" ? "EEEE" : "d", {
                      locale: dateLocale,
                    })}
                    <span className="ml-1 text-[10px] text-light-500 dark:text-dark-700">
                      {format(bucket.date, "yyyy-MM-dd")}
                    </span>
                  </div>
                  {bucket.cards.map((card) => (
                    <StatusCard key={card.publicId} card={card} compact />
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface StatusCardProps {
  card: ScheduleCard;
  compact?: boolean;
}

const cardHref = (cardPublicId: string) => `/cards/${cardPublicId}`;

const StatusCard = ({ card, compact = false }: StatusCardProps) => {
  const meta = metaOf(card.status);
  return (
    <Link
      href={cardHref(card.publicId)}
      className={twMerge(
        "block rounded-md px-2 py-1 text-xs hover:bg-light-200 dark:hover:bg-dark-200",
      )}
    >
      <span className="flex items-center gap-1.5">
        <span className={`size-2 flex-none rounded-full ${meta.dot}`} />
        <span className={twMerge("flex-auto truncate", meta.className, compact ? "text-[11px]" : "")}>
          {card.title}
        </span>
      </span>
      {!compact && (
        <span className="mt-0.5 block text-[10px] text-light-500 dark:text-dark-700">
          {card.boardName}
        </span>
      )}
    </Link>
  );
};

interface YearViewProps {
  buckets: DayBucket[];
  unscheduledCount: number;
  dateLocale: ReturnType<typeof useLocalisation>["dateLocale"];
}

const YearView = ({ buckets, unscheduledCount, dateLocale }: YearViewProps) => {
  // Aggregate the daily buckets into months.
  const months = useMemo(() => {
    const byMonth = new Map<string, { label: string; cards: ScheduleCard[]; isCurrent: boolean }>();
    for (const bucket of buckets) {
      const key = format(bucket.date, "yyyy-MM");
      const entry = byMonth.get(key) ?? {
        label: format(bucket.date, "M月", { locale: dateLocale }),
        cards: [],
        isCurrent: false,
      };
      const seen = new Set<string>();
      for (const card of bucket.cards) {
        if (seen.has(card.publicId)) continue;
        seen.add(card.publicId);
        entry.cards.push(card);
      }
      byMonth.set(key, entry);
    }
    return [...byMonth.values()];
  }, [buckets, dateLocale]);

  const total = months.reduce((sum, m) => sum + m.cards.length, 0) + unscheduledCount;

  return (
    <div>
      <p className="mb-3 text-xs text-light-700 dark:text-dark-800">
        {t`${total} tasks across ${months.length} months`}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {months.map((month) => (
          <div
            key={month.label}
            className="rounded-md border border-light-200 bg-light-50 p-3 dark:border-dark-200 dark:bg-dark-50"
          >
            <h3 className="mb-2 text-sm font-semibold text-light-1000 dark:text-dark-1000">
              {month.label}
            </h3>
            <div className="space-y-1">
              {month.cards.length === 0 ? (
                <p className="text-xs text-light-500 dark:text-dark-700">
                  {t`Nothing`}
                </p>
              ) : (
                month.cards.map((card) => <StatusCard key={card.publicId} card={card} compact />)
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Small helpers used above without pulling in extra date-fns imports.
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export default ScheduleView;
