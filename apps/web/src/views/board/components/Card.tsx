import { format, isBefore, isSameYear, startOfDay } from "date-fns";
import { HiOutlinePaperClip } from "react-icons/hi";
import {
  HiBars3BottomLeft,
  HiChatBubbleLeft,
  HiOutlineClock,
} from "react-icons/hi2";
import { twMerge } from "tailwind-merge";

import Avatar from "~/components/Avatar";
import Badge from "~/components/Badge";
import CircularProgress from "~/components/CircularProgress";
import LabelIcon from "~/components/LabelIcon";
import { useLocalisation } from "~/hooks/useLocalisation";
import { getAvatarUrl } from "~/utils/helpers";

const cardStatusMeta: Record<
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

const Card = ({
  title,
  ticketNumber,
  labels,
  members,
  summary,
  checklists,
  description,
  comments,
  attachments,
  startDate,
  endDate,
  status,
}: {
  title: string;
  ticketNumber?: string | null;
  labels: { name: string; colourCode: string | null }[];
  members: {
    publicId: string;
    email: string;
    status: string;
    user: { name: string | null; email: string; image: string | null } | null;
  }[];
  summary?: {
    hasDescription: boolean;
    attachmentCount: number;
    hasComments: boolean;
    checklistItemCount: number;
    completedChecklistItemCount: number;
  };
  checklists: {
    publicId: string;
    name: string;
    items: {
      publicId: string;
      title: string;
      completed: boolean;
      index: number;
    }[];
  }[];
  description: string | null;
  comments: { publicId: string }[];
  attachments: { publicId: string }[];
  startDate?: string | null;
  endDate?: string | null;
  status?: string;
}) => {
  const { dateLocale } = useLocalisation();
  const startDateIso = startDate;
  const endDateIso = endDate;
  const start = startDateIso ? new Date(startDateIso) : null;
  const end = endDateIso ? new Date(endDateIso) : null;
  const showYear = end ? !isSameYear(end, new Date()) : false;
  const isOverdue = end ? isBefore(end, startOfDay(new Date())) : false;
  const cardSummary = summary ?? {
    hasDescription:
      (description?.replace(/<[^>]*>/g, "").trim().length ?? 0) > 0,
    attachmentCount: attachments.length,
    hasComments: comments.length > 0,
    checklistItemCount: checklists.reduce(
      (count, checklist) => count + checklist.items.length,
      0,
    ),
    completedChecklistItemCount: checklists.reduce(
      (count, checklist) =>
        count + checklist.items.filter((item) => item.completed).length,
      0,
    ),
  };
  const progress =
    cardSummary.checklistItemCount > 0
      ? Math.round(
          (cardSummary.completedChecklistItemCount /
            cardSummary.checklistItemCount) *
            100,
        )
      : 0;
  const hasDueDate = !!end;

  return (
    <div className="flex flex-col overflow-hidden rounded-md border border-light-200 bg-light-50 px-3 py-2 text-sm text-neutral-900 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent-200 hover:shadow-md active:translate-y-0 dark:border-dark-200 dark:bg-dark-200 dark:text-dark-1000 dark:hover:border-accent-700 dark:hover:bg-dark-300 dark:hover:shadow-md">
      {ticketNumber && (
        <span className="mb-1 text-xs text-light-700 dark:text-dark-800">
          {ticketNumber}
        </span>
      )}
      <span className="wrap-break-word">{title}</span>
      {labels.length ||
      members.length ||
      cardSummary.checklistItemCount > 0 ||
      cardSummary.hasDescription ||
      cardSummary.hasComments ||
      hasDueDate ||
      cardSummary.attachmentCount > 0 ? (
        <div className="mt-2 flex flex-col justify-end">
          <div className="space-x-0.5">
            {labels.map((label) => (
              <Badge
                value={label.name}
                iconLeft={<LabelIcon colourCode={label.colourCode} />}
              />
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-1">
            <div className="flex items-center gap-2">
              {cardSummary.hasDescription && (
                <div className="flex items-center gap-1 text-light-700 dark:text-dark-800">
                  <HiBars3BottomLeft className="h-4 w-4" />
                </div>
              )}
              {(start || end) && (
                <div
                  className={twMerge(
                    "flex items-center gap-1",
                    isOverdue
                      ? "text-red-600 dark:text-red-400"
                      : "text-light-800 dark:text-dark-800",
                  )}
                >
                  <HiOutlineClock className="h-4 w-4" />
                  <span className="text-[11px]">
                    {start && end
                      ? `${format(start, showYear ? "do MMM yyyy" : "do MMM", {
                          locale: dateLocale,
                        })} → ${format(end, showYear ? "do MMM yyyy" : "do MMM", {
                          locale: dateLocale,
                        })}`
                      : format(end ?? start ?? new Date(0), showYear ? "do MMM yyyy" : "do MMM", {
                          locale: dateLocale,
                        })}
                  </span>
                </div>
              )}
              {status && cardStatusMeta[status] && (
                <span
                  className={twMerge(
                    "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                    cardStatusMeta[status].className,
                  )}
                >
                  <span
                    className={`size-1.5 rounded-full ${cardStatusMeta[status].dot}`}
                  />
                  {cardStatusMeta[status].label}
                </span>
              )}
              {cardSummary.hasComments && (
                <div className="flex items-center gap-1 text-light-700 dark:text-dark-800">
                  <HiChatBubbleLeft className="h-4 w-4" />
                </div>
              )}
              {cardSummary.attachmentCount > 0 && (
                <div className="flex items-center gap-1 text-light-700 dark:text-dark-800">
                  <HiOutlinePaperClip className="h-4 w-4" />
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-1">
              {cardSummary.checklistItemCount > 0 && (
                <div className="flex items-center gap-1 rounded-full border border-light-300 px-2 py-1 dark:border-dark-600">
                  <CircularProgress
                    progress={progress || 2}
                    size="sm"
                    className="shrink-0"
                  />
                  <span className="text-[10px] text-light-900 dark:text-dark-950">
                    {cardSummary.completedChecklistItemCount}/
                    {cardSummary.checklistItemCount}
                  </span>
                </div>
              )}
              {members.length > 0 && (
                <div className="isolate flex justify-end -space-x-1 overflow-hidden">
                  {members.map(({ publicId, user, email, status }) => {
                    const avatarUrl = user?.image
                      ? getAvatarUrl(user.image)
                      : undefined;

                    return (
                      <Avatar
                        key={publicId}
                        name={user?.name ?? ""}
                        email={user?.email ?? email}
                        imageUrl={avatarUrl}
                        size="sm"
                        paused={status === "paused"}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default Card;
