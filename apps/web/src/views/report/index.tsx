import Link from "next/link";
import { t } from "@lingui/core/macro";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, endOfWeek, addWeeks, differenceInCalendarDays } from "date-fns";
import { useMemo, useState } from "react";
import { HiArrowDownTray, HiDocumentDuplicate } from "react-icons/hi2";
import { twMerge } from "tailwind-merge";

import Button from "~/components/Button";
import { useWorkspace } from "~/providers/workspace";
import { fetchWorkspaceCards, type WorkspaceCard as ReportCard } from "~/utils/workspaceCards";

type RangePreset = "this_week" | "last_week" | "this_month" | "last_month" | "this_year";

const statusMeta: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  not_started: {
    label: "未开始",
    className: "text-neutral-600 dark:text-dark-800",
    dot: "bg-light-400 dark:bg-dark-500",
  },
  in_progress: {
    label: "进行中",
    className: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  pending_review: {
    label: "待评审",
    className: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  completed: {
    label: "已完成",
    className: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  blocked: {
    label: "已阻塞",
    className: "text-red-700 dark:text-red-300",
    dot: "bg-red-500",
  },
};

const statusOrder = ["completed", "in_progress", "pending_review", "blocked", "not_started"] as const;

const metaOf = (status: string) =>
  statusMeta[status] ?? {
    label: "未开始",
    className: "text-neutral-600 dark:text-dark-800",
    dot: "bg-light-400 dark:bg-dark-500",
  };

const rangePresets: { value: RangePreset; label: string }[] = [
  { value: "this_week", label: t`This week` },
  { value: "last_week", label: t`Last week` },
  { value: "this_month", label: t`This month` },
  { value: "last_month", label: t`Last month` },
  { value: "this_year", label: t`This year` },
];

const ReportView = () => {
  const { workspace } = useWorkspace();
  const [preset, setPreset] = useState<RangePreset>("this_week");
  const [copied, setCopied] = useState(false);

  const { data: allCards, isLoading, error: cardsError } = useQuery({
    queryKey: ["report-cards", workspace.publicId],
    queryFn: () => fetchWorkspaceCards(workspace.publicId),
    enabled: !!workspace.publicId,
    staleTime: 60_000,
  });

  const { rangeStart, rangeEnd, rangeLabel } = useMemo(() => {
    const now = new Date();
    if (preset === "this_week") {
      const start = startOfWeek(now);
      return {
        rangeStart: start,
        rangeEnd: endOfWeek(now),
        rangeLabel: `${format(start, "M月d日")} – ${format(endOfWeek(now), "M月d日")}`,
      };
    }
    if (preset === "last_week") {
      const start = startOfWeek(addWeeks(now, -1));
      return {
        rangeStart: start,
        rangeEnd: endOfWeek(start),
        rangeLabel: `${format(start, "M月d日")} – ${format(endOfWeek(start), "M月d日")}`,
      };
    }
    if (preset === "this_month") {
      return {
        rangeStart: new Date(now.getFullYear(), now.getMonth(), 1),
        rangeEnd: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        rangeLabel: format(now, "yyyy年M月"),
      };
    }
    if (preset === "last_month") {
      return {
        rangeStart: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        rangeEnd: new Date(now.getFullYear(), now.getMonth(), 0),
        rangeLabel: format(new Date(now.getFullYear(), now.getMonth() - 1, 1), "yyyy年M月"),
      };
    }
    return {
      rangeStart: new Date(now.getFullYear(), 0, 1),
      rangeEnd: new Date(now.getFullYear(), 11, 31),
      rangeLabel: format(now, "yyyy年"),
    };
  }, [preset]);

  const cardsInRange = useMemo(() => {
    if (!allCards) return [];
    return allCards.filter((card) => {
      if (!card.endDate) return preset === "this_year";
      const end = new Date(card.endDate);
      if (card.startDate) {
        const start = new Date(card.startDate);
        return start <= rangeEnd && end >= rangeStart;
      }
      return end >= rangeStart && end <= rangeEnd;
    });
  }, [allCards, rangeStart, rangeEnd, preset]);

  const grouped = useMemo(() => {
    const map = new Map<string, ReportCard[]>();
    for (const card of cardsInRange) {
      const list = map.get(card.status) ?? [];
      list.push(card);
      map.set(card.status, list);
    }
    return statusOrder.map((status) => ({
      status,
      cards: (map.get(status) ?? []).sort(
        (a, b) => (a.endDate ?? "").localeCompare(b.endDate ?? ""),
      ),
    })).filter((group) => group.cards.length > 0);
  }, [cardsInRange]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const card of cardsInRange) c[card.status] = (c[card.status] ?? 0) + 1;
    return c;
  }, [cardsInRange]);

  const overallProgress =
    cardsInRange.length > 0
      ? Math.round(
          cardsInRange.reduce((sum, card) => sum + card.progress, 0) /
            cardsInRange.length,
        )
      : 0;

  const completionRate =
    cardsInRange.length > 0
      ? Math.round(((counts.completed ?? 0) / cardsInRange.length) * 100)
      : 0;

  const overdue = useMemo(() => {
    if (!allCards) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return allCards.filter(
      (card) =>
        card.status !== "completed" && card.endDate && new Date(card.endDate) < today,
    );
  }, [allCards]);

  const urgent = useMemo(() => {
    if (!allCards) return [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return allCards.filter(
      (card) =>
        (card.status === "in_progress" || card.status === "pending_review") &&
        card.endDate &&
        new Date(card.endDate) >= now &&
        new Date(card.endDate) < tomorrow,
    );
  }, [allCards]);

  const urgentIds = useMemo(
    () => new Set(urgent.map((c) => c.publicId)),
    [urgent],
  );

  const buildMarkdown = () => {
    const lines: string[] = [];
    lines.push(`# Leo's Kan ${preset === "this_year" ? "年报" : "周报"}（${rangeLabel}）`);
    lines.push("");
    lines.push(
      `概览：完成 ${counts.completed ?? 0} · 进行中 ${counts.in_progress ?? 0} · 待评审 ${
        counts.pending_review ?? 0
      } · 阻塞 ${counts.blocked ?? 0} · 未开始 ${counts.not_started ?? 0} · 完成率 ${completionRate}%`,
    );
    lines.push("");
    for (const group of grouped) {
      lines.push(`【${metaOf(group.status).label}】`);
      for (const card of group.cards) {
        const range =
          card.startDate && card.endDate
            ? `${format(new Date(card.startDate), "MM-dd")} -> ${format(
                new Date(card.endDate),
                "MM-dd",
              )}`
            : "";
        lines.push(
          `- ${card.title}（${card.boardName}）${range ? " " + range : ""} ${card.progress}%`,
        );
      }
      lines.push("");
    }
    if (urgent.length > 0) {
      lines.push(`【即将到期】`);
      for (const card of urgent) {
        lines.push(
          `- ${card.title}（${card.boardName}，${format(new Date(card.endDate as string), "MM-dd")}）`,
        );
      }
      lines.push("");
    }
    if (overdue.length > 0) {
      lines.push(`【逾期】`);
      for (const card of overdue) {
        lines.push(
          `- ${card.title}（${card.boardName}，${format(
            new Date(card.endDate as string),
            "MM-dd",
          )}）`,
        );
      }
    }
    return lines.join("\n");
  };

  const handleExport = async () => {
    const md = buildMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const blob = new Blob([md], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kan-report-${preset}.md`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const ProgressBar = ({ value }: { value: number }) => (
    <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-light-200 dark:bg-dark-300">
      <div
        className={twMerge(
          "h-full rounded-full",
          value >= 100
            ? "bg-emerald-500"
            : value > 0
              ? "bg-blue-500"
              : "bg-light-400 dark:bg-dark-500",
        )}
        style={{ width: `${Math.max(value, 2)}%` }}
      />
    </div>
  );

  return (
    <div className="h-full overflow-y-auto p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.2rem] font-bold tracking-tight text-neutral-900 dark:text-dark-1000">
          {t`Report`}
        </h1>
        <Button
          variant="primary"
          iconLeft={copied ? <HiDocumentDuplicate /> : <HiArrowDownTray />}
          onClick={handleExport}
        >
          {copied ? t`Copied!` : t`Export Markdown`}
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {rangePresets.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setPreset(option.value)}
            className={twMerge(
              "rounded-md border px-3 py-1.5 text-xs font-medium",
              preset === option.value
                ? "border-accent-500 bg-accent-500/10 font-semibold text-accent-700 dark:border-accent-600 dark:text-accent-200"
                : "border-light-300 text-light-900 hover:bg-light-200 dark:border-dark-300 dark:text-dark-900 dark:hover:bg-dark-200",
            )}
          >
            {option.label}
          </button>
        ))}
        <span className="text-sm font-semibold text-light-1000 dark:text-dark-1000">
          {rangeLabel}
        </span>
      </div>

      {cardsError && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {t`Failed to load cards`}: {String(cardsError.message)}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 w-full animate-pulse rounded-md bg-light-200 dark:bg-dark-300" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-6 rounded-md border border-light-200 bg-light-50 p-4 dark:border-dark-200 dark:bg-dark-50">
            <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {statusOrder.map((status) => (
                <span key={status} className="flex items-center gap-1.5">
                  <span className={twMerge("size-2 rounded-full", metaOf(status).dot)} />
                  <span className={metaOf(status).className}>
                    {metaOf(status).label} {counts[status] ?? 0}
                  </span>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-light-700 dark:text-dark-800">{t`Overall`}</span>
              <div className="h-2 w-48 overflow-hidden rounded-full bg-light-200 dark:bg-dark-300">
                <div
                  className="h-full rounded-full bg-primary-gradient"
                  style={{ width: `${Math.max(overallProgress, 2)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-light-1000 dark:text-dark-1000">
                {overallProgress}%
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-light-700 dark:text-dark-800">{t`Completion`}</span>
              <div className="h-2 w-48 overflow-hidden rounded-full bg-light-200 dark:bg-dark-300">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.max(completionRate, 2)}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-light-1000 dark:text-dark-1000">
                {completionRate}%
              </span>
            </div>
          </div>

          {grouped.length === 0 ? (
            <p className="text-sm text-light-900 dark:text-dark-900">
              {t`No cards in this period`}
            </p>
          ) : (
            <div className="space-y-6">
              {grouped.map((group) => (
                <div key={group.status}>
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-light-1000 dark:text-dark-1000">
                    <span className={twMerge("size-2 rounded-full", metaOf(group.status).dot)} />
                    {metaOf(group.status).label}
                    <span className="text-xs font-normal text-light-500 dark:text-dark-700">
                      {t`${group.cards.length} cards`}
                    </span>
                  </h2>
                  <div className="space-y-1.5">
                    {group.cards.map((card) => (
                      <Link
                        key={card.publicId}
                        href={`/cards/${card.publicId}`}
                        className="flex flex-col gap-1.5 rounded-md border border-light-200 px-3 py-2 transition-colors hover:bg-light-100 md:flex-row md:items-center md:gap-3 dark:border-dark-200 dark:hover:bg-dark-200"
                      >
                        <span className="flex-auto truncate text-sm text-light-1000 dark:text-dark-1000">
                          {card.title}
                        </span>
                        <div className="flex items-center gap-2 md:hidden">
                          <span className="rounded bg-light-200 px-1.5 py-0.5 text-[11px] font-medium text-light-700 dark:bg-dark-300 dark:text-dark-800">
                            {card.boardName}
                          </span>
                          {(card.startDate || card.endDate) && (
                            <span className="text-xs font-medium text-blue-600 dark:text-blue-300">
                              {card.startDate && card.endDate
                                ? `${format(new Date(card.startDate), "MM-dd")} -> ${format(new Date(card.endDate), "MM-dd")}`
                                : format(new Date(card.endDate ?? (card.startDate as string)), "MM-dd")}
                            </span>
                          )}
                          {card.startDate && card.endDate && (
                            <span className="text-[11px] font-medium text-neutral-500 dark:text-dark-600">
                              {differenceInCalendarDays(new Date(card.endDate), new Date(card.startDate)) + 1}天
                            </span>
                          )}
                        </div>
                        <span className="hidden shrink-0 rounded bg-light-200 px-1.5 py-0.5 text-[11px] font-medium text-light-700 dark:bg-dark-300 dark:text-dark-800 sm:block">
                          {card.boardName}
                        </span>
                        {(card.startDate || card.endDate) && (
                          <span className="hidden shrink-0 text-xs font-medium text-blue-600 dark:text-blue-300 md:block">
                            {card.startDate && card.endDate
                              ? `${format(new Date(card.startDate), "MM-dd")} -> ${format(new Date(card.endDate), "MM-dd")}`
                              : format(new Date(card.endDate ?? (card.startDate as string)), "MM-dd")}
                          </span>
                        )}
                        {card.startDate && card.endDate && (
                          <span className="hidden shrink-0 rounded bg-light-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 dark:bg-dark-200 dark:text-dark-600 md:block">
                            {differenceInCalendarDays(new Date(card.endDate), new Date(card.startDate)) + 1}天
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <ProgressBar value={card.progress} />
                          <span className="w-9 shrink-0 text-right text-xs text-light-700 dark:text-dark-800">
                            {card.progress}%
                          </span>
                        </div>
                        {urgentIds.has(card.publicId) && (
                          <span className="hidden shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 md:block">
                            {t`Urgent`}
                          </span>
                        )}
                        {urgentIds.has(card.publicId) && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 md:hidden">
                            {t`Urgent`}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {urgent.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                {t`Urgent`} ﾷ {urgent.length}
              </h2>
              <div className="space-y-1.5">
                {urgent.map((card) => (
                  <Link
                    key={card.publicId}
                    href={`/cards/${card.publicId}`}
                    className="flex flex-col gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 transition-colors hover:bg-amber-100 text-sm md:flex-row md:items-center md:gap-3 dark:border-amber-500/30 dark:bg-amber-500/10 dark:hover:bg-amber-500/20"
                  >
                    <span className="flex-auto truncate text-light-1000 dark:text-dark-1000">
                      {card.title}
                    </span>
                    <div className="flex items-center gap-2 md:hidden">
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                        {card.boardName}
                      </span>
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                        {format(new Date(card.endDate as string), "MM-dd")}
                      </span>
                    </div>
                    <span className="hidden shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 sm:block">
                      {card.boardName}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {format(new Date(card.endDate as string), "MM-dd")}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {overdue.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-semibold text-red-700 dark:text-red-300">
                {t`Overdue`} · {overdue.length}
              </h2>
              <div className="space-y-1.5">
                {overdue.map((card) => (
                  <Link
                    key={card.publicId}
                    href={`/cards/${card.publicId}`}
                    className="flex flex-col gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 transition-colors hover:bg-red-100 text-sm md:flex-row md:items-center md:gap-3 dark:border-red-500/30 dark:bg-red-500/10 dark:hover:bg-red-500/20"
                  >
                    <span className="flex-auto truncate text-light-1000 dark:text-dark-1000">
                      {card.title}
                    </span>
                    <div className="flex items-center gap-2 md:hidden">
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-500/20 dark:text-red-300">
                        {card.boardName}
                      </span>
                      <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                        {format(new Date(card.endDate as string), "MM-dd")}
                      </span>
                    </div>
                    <span className="hidden shrink-0 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-500/20 dark:text-red-300 sm:block">
                      {card.boardName}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-red-700 dark:text-red-300">
                      {format(new Date(card.endDate as string), "MM-dd")}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ReportView;
