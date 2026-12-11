import { t } from "@lingui/core/macro";
import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { HiMiniPlus } from "react-icons/hi2";

import DateSelector from "~/components/DateSelector";
import { usePopup } from "~/providers/popup";
import { useWorkspace } from "~/providers/workspace";
import { useBoardCache } from "~/utils/boardCache";
import { useCardCache } from "~/utils/cardCache";
import { invalidateCard } from "~/utils/cardInvalidation";
import { updateCardFromInput } from "~/utils/cardMutations";

interface DateRangeSelectorProps {
  cardPublicId: string;
  /** ISO strings, as the API returns them. */
  startDate: string | null | undefined;
  endDate: string | null | undefined;
  isLoading?: boolean;
  disabled?: boolean;
}

type Field = "startDate" | "endDate";

export function DateRangeSelector({
  cardPublicId,
  startDate: startDateIso,
  endDate: endDateIso,
  isLoading = false,
  disabled = false,
}: DateRangeSelectorProps) {
  const { showPopup } = usePopup();
  const { workspace } = useWorkspace();
  const cardCache = useCardCache();
  const boardCache = useBoardCache();

  const startDate = useMemo(
    () =>
      startDateIso === undefined
        ? undefined
        : startDateIso
          ? new Date(startDateIso)
          : null,
    [startDateIso],
  );
  const endDate = useMemo(
    () =>
      endDateIso === undefined
        ? undefined
        : endDateIso
          ? new Date(endDateIso)
          : null,
    [endDateIso],
  );

  const [openField, setOpenField] = useState<Field | null>(null);
  const [pendingStart, setPendingStart] = useState<Date | null | undefined>(
    startDate,
  );
  const [pendingEnd, setPendingEnd] = useState<Date | null | undefined>(
    endDate,
  );

  useEffect(() => {
    if (!openField) {
      setPendingStart(startDate);
      setPendingEnd(endDate);
    }
  }, [startDate, endDate, openField]);

  const updateDates = useMutation({
    mutationFn: updateCardFromInput,
    onMutate: async (update) => {
      await cardCache.byId.cancel();

      const previousCard = cardCache.byId.getData({ cardPublicId });

      cardCache.byId.setData({ cardPublicId }, (oldCard) => {
        if (!oldCard) return oldCard;
        return {
          ...oldCard,
          startDate:
            update.startDate !== undefined
              ? (update.startDate?.toISOString() ?? null)
              : oldCard.startDate,
          endDate:
            update.endDate !== undefined
              ? (update.endDate?.toISOString() ?? null)
              : oldCard.endDate,
        };
      });

      return { previousCard };
    },
    onError: (_error, _update, context) => {
      cardCache.byId.setData({ cardPublicId }, context?.previousCard);
      showPopup({
        header: t`Unable to update dates`,
        message: t`Please try again later, or contact customer support.`,
        icon: "error",
      });
    },
    onSettled: async () => {
      await invalidateCard(cardCache, cardPublicId);
      await boardCache.invalidate();
    },
  });

  const isRangeInvalid =
    pendingStart instanceof Date &&
    pendingEnd instanceof Date &&
    pendingEnd < pendingStart;

  const saveField = (field: Field) => {
    if (disabled) return;
    setOpenField(null);
    const patch:
      | { startDate: Date | null }
      | { endDate: Date | null }
      | { startDate: Date | null; endDate: Date | null } =
      field === "startDate"
        ? { startDate: pendingStart ?? null }
        : { endDate: pendingEnd ?? null };
    updateDates.mutate({ cardPublicId, ...patch });
  };

  const renderField = (
    field: Field,
    value: Date | null | undefined,
    pending: Date | null | undefined,
    setPending: (d: Date | null | undefined) => void,
    label: string,
  ) => (
    <div className="relative flex w-full items-center text-left">
      <button
        type="button"
        onClick={() => !disabled && setOpenField(field)}
        disabled={isLoading || disabled}
        className={`flex h-full w-full items-center rounded-[5px] border border-light-50 py-1 pl-2 text-left text-xs text-neutral-900 dark:border-dark-50 dark:text-dark-1000 ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "hover:border-light-300 hover:bg-light-200 dark:hover:border-dark-200 dark:hover:bg-dark-100"
        }`}
      >
        {value ? (
          <span>{format(value, "MMM d, yyyy")}</span>
        ) : (
          <>
            <HiMiniPlus size={22} className="pr-2" />
            {label}
          </>
        )}
      </button>
      {openField === field && !disabled && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpenField(null)} />
          <div
            className="absolute top-full -left-8 z-20 mt-2 rounded-md border border-light-200 bg-light-50 shadow-lg dark:border-dark-200 dark:bg-dark-100"
            onClick={(e) => {
              e.stopPropagation();
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
            }}
          >
            <DateSelector
              selectedDate={pending ?? undefined}
              onDateSelect={(d) => {
                if (field === "startDate") setPendingStart(d);
                else setPendingEnd(d);
              }}
              weekStartsOn={workspace.weekStartDay}
            />
            <div className="flex items-center justify-between border-t border-light-200 px-3 py-2 dark:border-dark-200">
              <button
                type="button"
                onClick={() => saveField(field)}
                className="rounded-md bg-primary-gradient px-3 py-1 text-xs font-semibold text-white"
              >
                {t`Save`}
              </button>
              <button
                type="button"
                onClick={() => setOpenField(null)}
                className="ml-2 text-xs text-light-900 hover:underline dark:text-dark-900"
              >
                {t`Cancel`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-2">
      {renderField("startDate", startDate, pendingStart, setPendingStart, t`Set start date`)}
      {renderField("endDate", endDate, pendingEnd, setPendingEnd, t`Set end date`)}
      {isRangeInvalid && (
        <p className="text-xs text-red-600 dark:text-red-400">
          {t`End date must not be before start date`}
        </p>
      )}
    </div>
  );
}
