import { t } from "@lingui/core/macro";
import { useMutation } from "@tanstack/react-query";
import type { CardDetailDtoOutput } from "@kan/api-client";
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { twMerge } from "tailwind-merge";

import { useCardCache } from "~/utils/cardCache";
import { useBoardCache } from "~/utils/boardCache";
import { invalidateCard } from "~/utils/cardInvalidation";
import { updateCardFromInput } from "~/utils/cardMutations";

export type CardStatusValue =
  | "not_started"
  | "in_progress"
  | "pending_review"
  | "completed"
  | "blocked";

const statusConfig: Record<
  CardStatusValue,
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
    className:
      "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    dot: "bg-red-500",
  },
};

interface StatusSelectorProps {
  cardPublicId: string;
  status: CardStatusValue | null | undefined;
  isLoading?: boolean;
  disabled?: boolean;
}

export function StatusSelector({
  cardPublicId,
  status,
  isLoading = false,
  disabled = false,
}: StatusSelectorProps) {
  const cardCache = useCardCache();
  const boardCache = useBoardCache();

  const updateStatus = useMutation({
    mutationFn: updateCardFromInput,
    onMutate: async (update) => {
      await cardCache.byId.cancel();
      const previousCard = cardCache.byId.getData({ cardPublicId });
      cardCache.byId.setData({ cardPublicId }, (oldCard) => {
        if (!oldCard) return oldCard;
        return {
          ...oldCard,
          status: (update.status ?? oldCard.status) as CardDetailDtoOutput["status"],
        };
      });
      return { previousCard };
    },
    onError: (_error, _update, context) => {
      cardCache.byId.setData({ cardPublicId }, context?.previousCard);
    },
    onSettled: async () => {
      await invalidateCard(cardCache, cardPublicId);
      await boardCache.invalidate();
    },
  });

  const current = status ? statusConfig[status] : null;

  return (
    <Listbox
      value={status ?? "not_started"}
      onChange={(value) =>
        updateStatus.mutate({ cardPublicId, status: value as CardStatusValue })
      }
      disabled={disabled}
    >
      <div className="relative">
        <ListboxButton
          className={twMerge(
            "flex h-full w-full items-center justify-between rounded-[5px] border border-light-50 py-1 pl-2 pr-6 text-left text-xs",
            current ? twMerge("font-medium", current.className) : "",
            disabled
              ? "cursor-not-allowed opacity-60"
              : "text-neutral-900 hover:border-light-300 dark:text-dark-1000",
          )}
        >
          <span>{current?.label ?? t`Set status`}</span>
        </ListboxButton>
        <ListboxOptions className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md bg-light-50 py-1 text-xs shadow-lg ring-1 ring-light-300 dark:bg-dark-50 dark:ring-dark-300">
          {(Object.keys(statusConfig) as CardStatusValue[]).map((value) => (
            <ListboxOption
              key={value}
              value={value}
              className={({ selected }) =>
                `flex cursor-pointer items-center gap-2 px-3 py-2 ${
                  selected ? "font-semibold" : ""
                }`
              }
            >
              <span
                className={twMerge(
                  "flex items-center gap-2",
                  statusConfig[value].className,
                )}
              >
                <span
                  className={`size-2 rounded-full ${statusConfig[value].dot}`}
                />
                {statusConfig[value].label}
              </span>
            </ListboxOption>
          ))}
        </ListboxOptions>
      </div>
    </Listbox>
  );
}
