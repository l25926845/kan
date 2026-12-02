import { t } from "@lingui/core/macro";
import { useMutation } from "@tanstack/react-query";
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { HiChevronDown } from "react-icons/hi2";
import { useState } from "react";

import { useGetBoard, useGetBoards, useGetCard } from "@kan/api-client/hooks";

import { useModal } from "~/providers/modal";
import { usePopup } from "~/providers/popup";
import { useWorkspace } from "~/providers/workspace";
import { useBoardCache } from "~/utils/boardCache";
import { useCardCache } from "~/utils/cardCache";
import { invalidateCard } from "~/utils/cardInvalidation";
import { updateCardFromInput } from "~/utils/cardMutations";
import { getLastMoveTarget, saveLastMoveTarget } from "~/utils/moveMemory";

export function CardContextMoveListModal() {
  const { entityId: cardPublicId, closeModal } = useModal();
  const { showPopup } = usePopup();
  const cardCache = useCardCache();
  const boardCache = useBoardCache();
  const { workspace } = useWorkspace();
  // Derived state: defaults to the card's current board until the user picks
  // another one, so no state-syncing effect is needed.
  const [explicitBoardPublicId, setExplicitBoardPublicId] = useState<
    string | null
  >(null);

  const { data: card, isLoading } = useGetCard(cardPublicId, {
    query: {
      enabled: !!cardPublicId && cardPublicId.length >= 12,
      select: (res) => res.data,
    },
  });

  const currentBoardPublicId = card?.list.board.publicId ?? "";

  // Cross-board moves: list every active board of the workspace, current first.
  const { data: boards } = useGetBoards(
    workspace.publicId,
    { type: "regular", archived: "false" },
    { query: { enabled: !!workspace.publicId, select: (res) => res.data } },
  );

  // Preselect the remembered target board for this card's list, when still valid.
  const remembered = card
    ? getLastMoveTarget(card.list.publicId)
    : undefined;
  const rememberedBoardId = remembered?.boardPublicId;
  const rememberedBoardValid = boards?.some(
    (board) => board.publicId === rememberedBoardId,
  );

  const selectedBoardPublicId =
    explicitBoardPublicId ??
    (rememberedBoardValid && rememberedBoardId
      ? rememberedBoardId
      : currentBoardPublicId);
  const setSelectedBoardPublicId = (boardPublicId: string) =>
    setExplicitBoardPublicId(boardPublicId);

  const isOtherBoard =
    !!selectedBoardPublicId && selectedBoardPublicId !== currentBoardPublicId;

  // Load the target board's lists only when another board is selected.
  const { data: otherBoard, isLoading: isTargetBoardLoading } = useGetBoard(
    selectedBoardPublicId,
    { type: "regular", cardView: "summary" },
    { query: { enabled: isOtherBoard, select: (res) => res.data } },
  );

  const updateCardList = useMutation({
    mutationFn: updateCardFromInput,
    onMutate: async (vars) => {
      if (!cardPublicId) return undefined;
      await cardCache.byId.cancel();
      const previous = cardCache.byId.getData({ cardPublicId });
      cardCache.byId.setData({ cardPublicId }, (old) => {
        if (!old) return old;
        const list = old.list.board.lists.find(
          (l) => l.publicId === vars.listPublicId,
        );
        if (!list) return old;
        return {
          ...old,
          list: { ...old.list, publicId: list.publicId, name: list.name },
        };
      });
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (cardPublicId && ctx?.previous) {
        cardCache.byId.setData({ cardPublicId }, ctx.previous);
      }
      showPopup({
        header: t`Unable to move card`,
        message: t`Please try again.`,
        icon: "error",
      });
    },
    onSettled: async () => {
      if (cardPublicId) {
        await invalidateCard(cardCache, cardPublicId);
        await boardCache.invalidate();
      }
    },
  });

  const lists = isOtherBoard
    ? (otherBoard?.lists ?? [])
    : (card?.list.board.lists ?? []);

  const currentListPublicId = card?.list.publicId;

  const selectedBoardName = isOtherBoard
    ? boards?.find((board) => board.publicId === selectedBoardPublicId)?.name
    : card?.list.board.name;

  const handleSelectList = (listPublicId: string) => {
    const sourceListPublicId = card?.list.publicId;
    const targetBoardPublicId = selectedBoardPublicId;
    if (listPublicId === currentListPublicId || !cardPublicId) return;
    updateCardList.mutate(
      { cardPublicId, listPublicId, index: 0 },
      {
        onSuccess: () => {
          if (sourceListPublicId) {
            saveLastMoveTarget(sourceListPublicId, {
              boardPublicId: targetBoardPublicId,
              listPublicId,
            });
          }
          closeModal();
        },
      },
    );
  };

  const isLastUsedTargetList = (listPublicId: string) =>
    remembered?.listPublicId === listPublicId &&
    rememberedBoardId === selectedBoardPublicId;

  if (!cardPublicId) return null;

  return (
    <div className="p-4">
      <h2 className="mb-4 text-lg font-semibold text-light-1000 dark:text-dark-1000">
        {t`Move to list`}
      </h2>
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-10 w-full animate-pulse rounded-sm bg-light-200 dark:bg-dark-300"
            />
          ))}
        </div>
      ) : (
        <>
          {(boards?.length ?? 0) > 1 && (
            <div className="mb-3">
              <Listbox
                value={selectedBoardPublicId}
                onChange={setSelectedBoardPublicId}
              >
                <div className="relative">
                  <ListboxButton className="w-full appearance-none rounded-md border-0 bg-light-50 py-2 pr-10 pl-3 text-left text-sm font-semibold text-light-1000 shadow-xs ring-1 ring-light-300 ring-inset dark:bg-dark-50 dark:text-dark-1000 dark:ring-dark-300">
                    {selectedBoardName ?? t`Board`}
                    <HiChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-light-900 dark:text-dark-900"
                    />
                  </ListboxButton>
                  <ListboxOptions className="absolute z-10 mt-1 max-h-[40vh] w-full overflow-auto rounded-md bg-light-50 py-1 text-sm shadow-lg ring-1 ring-light-300 dark:bg-dark-50 dark:ring-dark-300">
                    {boards?.map((board) => (
                      <ListboxOption
                        key={board.publicId}
                        value={board.publicId}
                        className={({ selected }) =>
                          `relative cursor-pointer py-2 pr-9 pl-3 select-none ${
                            selected
                              ? "font-bold text-light-1000 dark:text-dark-1000"
                              : "font-normal text-light-1000 dark:text-dark-1000"
                          }`
                        }
                      >
                        {board.name}
                      </ListboxOption>
                    ))}
                  </ListboxOptions>
                </div>
              </Listbox>
            </div>
          )}

          {isTargetBoardLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-10 w-full animate-pulse rounded-sm bg-light-200 dark:bg-dark-300"
                />
              ))}
            </div>
          ) : (
            <div className="scrollbar-track-rounded-[4px] scrollbar-thumb-rounded-[4px] scrollbar-w-[8px] scrollbar max-h-[60vh] scrollbar-thumb-light-400 scrollbar-track-light-200 overflow-y-auto pr-1 dark:scrollbar-thumb-dark-600 dark:scrollbar-track-dark-100">
              <ul className="space-y-1">
                {lists.map((list) => (
                  <li key={list.publicId}>
                    <button
                      type="button"
                      onClick={() => handleSelectList(list.publicId)}
                      disabled={list.publicId === currentListPublicId}
                      className="flex w-full items-center rounded-md px-3 py-2 text-left text-sm hover:bg-light-200 disabled:opacity-50 dark:hover:bg-dark-400"
                    >
                      {list.name}
                      {isLastUsedTargetList(list.publicId) && (
                          <span className="ml-2 rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-200">
                            {t`Last used`}
                          </span>
                        )}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
