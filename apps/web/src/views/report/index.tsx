import { t } from "@lingui/core/macro";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, endOfWeek, addWeeks } from "date-fns";
import { useMemo, useState } from "react";
import { HiArrowDownTray, HiDocumentDuplicate } from "react-icons/hi2";
import { twMerge } from "tailwind-merge";

import { getBoard } from "@kan/api-client";
import { useGetBoards } from "@kan/api-client/hooks";

import Button from "~/components/Button";
import { useWorkspace } from "~/providers/workspace";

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

interface ReportCard {
  publicId: string;
  title: string;
  boardName: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  progress: number;
}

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

  const { data: boards } = useGetBoards(workspace.publicId, undefined, {
    query: { enabled: !!workspace.publicId, select: (res) => res.data },
  });

  const { data: allCards, isLoading } = useQuery({
    queryKey: ["report", boards?.map((b) => b.publicId)],
    queryFn: async () => {
      if (!boards?.length) return [];
      const results = await Promise.all(
        boards.map(async (board) => {
          const { data: boardData } = await getBoard(board.publicId, {
            type: "regular",
            cardView: "full",
          });
          return boardData;
        }),
      );
      return results.flatMap((board) =>
        (board.lists ?? []).flatMap((list) =>
          (list.cards ?? []).map((card) => {
            const total = (card.checklists ?? []).reduce(
              (sum, cl) => sum + (cl.items ?? []).length,
              0,
            );
            const done = (card.checklists ?? []).reduce(
              (sum, cl) =>
                sum + (cl.items ?? []).filter((item) => item.completed).length,
              0,
            );
            return {
              publicId: card.publicId,
              title: card.title,
              boardName: board.name,
              status: card.status ?? "not_started",
              startDate: card.startDate,
              endDate: card.endDate,
              progress: total > 0 ? Math.round((done / total) * 100) : 0,
            };
          }),
        ),
      );
    },
    enabled: !!boards?.length,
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

  const overdue = useMemo(() => {
    if (!allCards) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return allCards.filter(
      (card) =>
        card.status !== "completed" && card.endDate && new Date(card.endDate) < today,
    );
  }, [allCards]);

  const buildMarkdown = () => {
    const lines: string[] = [];
    lines.push(`# Leo's Kan ${preset === "this_year" ? "年报" : "周报"}（${rangeLabel}）`);
    lines.push("");
    lines.push(
      `概览：完成 ${counts.completed ?? 0} · 进行中 ${counts.in_progress ?? 0} · 待评审 ${
        counts.pending_review ?? 0
      } · 阻塞 ${counts.blocked ?? 0} · 未开始 ${counts.not_started ?? 0}`,
    );
    lines.push("");
    for (const group of grouped) {
      lines.push(`【${metaOf(group.status).label}】`);
      for (const card of group.cards) {
        const range =
          card.startDate && card.endDate
            ? `${format(new Date(card.startDate), "MM-dd")} → ${format(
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
                      <div
                        key={card.publicId}
                        className="flex items-center gap-3 rounded-md border border-light-200 px-3 py-2 dark:border-dark-200"
                      >
                        <span className="flex-auto truncate text-sm text-light-1000 dark:text-dark-1000">
                          {card.title}
                        </span>
                        <span className="hidden text-xs text-light-500 dark:text-dark-700 sm:block">
                          {card.boardName}
                        </span>
                        {(card.startDate || card.endDate) && (
                          <span className="hidden text-xs text-light-500 dark:text-dark-700 md:block">
                            {card.startDate && card.endDate
                              ? `${format(new Date(card.startDate), "MM-dd")} → ${format(new Date(card.endDate), "MM-dd")}`
                              : format(new Date(card.endDate ?? (card.startDate as string)), "MM-dd")}
                          </span>
                        )}
                        <ProgressBar value={card.progress} />
                        <span className="w-9 text-right text-xs text-light-700 dark:text-dark-800">
                          {card.progress}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {overdue.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-2 text-sm font-semibold text-red-700 dark:text-red-300">
                {t`Overdue`} · {overdue.length}
              </h2>
              <div className="space-y-1.5">
                {overdue.map((card) => (
                  <div
                    key={card.publicId}
                    className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm dark:border-red-500/30 dark:bg-red-500/10"
                  >
                    <span className="flex-auto truncate text-light-1000 dark:text-dark-1000">
                      {card.title}
                    </span>
                    <span className="text-xs text-red-700 dark:text-red-300">
                      {format(new Date(card.endDate as string), "MM-dd")}
                    </span>
                  </div>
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
