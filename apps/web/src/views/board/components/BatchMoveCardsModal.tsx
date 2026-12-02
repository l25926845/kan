import { t } from "@lingui/core/macro";
import { useState } from "react";
import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { HiChevronDown } from "react-icons/hi2";

import { useGetBoard, useGetBoards } from "@kan/api-client/hooks";

import type { BoardCard } from "../types";
import { useModal } from "~/providers/modal";
import { usePopup } from "~/providers/popup";
import { useWorkspace } from "~/providers/workspace";
import { useBoardCache } from "~/utils/boardCache";
import { updateCardFromInput } from "~/utils/cardMutations";
import { getLastMoveTarget, saveLastMoveTarget } from "~/utils/moveMemory";

interface BatchMoveCardsModalProps {
  sourceListPublicId: string;
  boardPublicId: string;
  cards: BoardCard[];
}

export function BatchMoveCardsModal({
  sourceListPublicId,
  boardPublicId,
  cards,
}: BatchMoveCardsModalProps) {
  const { closeModal } = useModal();
  const { showPopup } = usePopup();
  const { workspace } = useWorkspace();
  const boardCache = useBoardCache();

  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(
    new Set(),
  );
  const [explicitBoardPublicId, setExplicitBoardPublicId] = useState<
    string | null
  >(null);
  const [explicitListPublicId, setExplicitListPublicId] = useState<
    string | null
  >(null);
  const [moving, setMoving] = useState<{ done: number; total: number } | null>(
    null,
  );

  // Remembered target for this source list, validated against live boards.
  const remembered = getLastMoveTarget(sourceListPublicId);

  const { data: boards } = useGetBoards(
    workspace.publicId,
    { type: "regular", archived: "false" },
    { query: { enabled: !!workspace.publicId, select: (res) => res.data } },
  );

  const rememberedBoardId = remembered?.boardPublicId;
  const rememberedBoardValid = boards?.some(
    (board) => board.publicId === rememberedBoardId,
  );

  const selectedBoardPublicId =
    explicitBoardPublicId ??
    (rememberedBoardValid && rememberedBoardId
      ? rememberedBoardId
      : boardPublicId);

  const { data: targetBoard } = useGetBoard(
    selectedBoardPublicId,
    { type: "regular", cardView: "summary" },
    { query: { enabled: !!selectedBoardPublicId, select: (res) => res.data } },
  );

  const targetLists = targetBoard?.lists ?? [];

  const rememberedListId =
    selectedBoardPublicId === rememberedBoardId
      ? remembered?.listPublicId
      : undefined;

  const rememberedListValid = targetLists.some(
    (list) => list.publicId === rememberedListId,
  );

  const fallbackListPublicId =
    rememberedListValid && rememberedListId !== undefined
      ? rememberedListId
      : "";
  const selectedListPublicId: string =
    explicitListPublicId ?? fallbackListPublicId;

  const toggleCard = (cardPublicId: string) => {
    setSelectedCardIds((current) => {
      const next = new Set(current);
      if (next.has(cardPublicId)) next.delete(cardPublicId);
      else next.add(cardPublicId);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedCardIds((current) =>
      current.size === cards.length
        ? new Set()
        : new Set(cards.map((card) => card.publicId)),
    );
  };

  const isAllSelected =
    cards.length > 0 && selectedCardIds.size === cards.length;

  const handleMove = async () => {
    const ids = [...selectedCardIds];
    const targetListPublicId: string = selectedListPublicId;
    if (
      ids.length === 0 ||
      targetListPublicId.length === 0 ||
      selectedBoardPublicId.length === 0 ||
      moving !== null
    )
      return;

    setMoving({ done: 0, total: ids.length });
    let failure = false;
    let moved = 0;
    for (const id of ids) {
      try {
        await updateCardFromInput({
          cardPublicId: id,
          listPublicId: targetListPublicId,
          index: moved,
        });
        moved++;
        setMoving({ done: moved, total: ids.length });
      } catch {
        failure = true;
        break;
      }
    }

    saveLastMoveTarget(sourceListPublicId, {
      boardPublicId: selectedBoardPublicId,
      listPublicId: selectedListPublicId,
    });
    await boardCache.invalidate();

    if (failure) {
      showPopup({
        header: t`Unable to move card`,
        message: t`Please try again.`,
        icon: "error",
      });
    }
    setMoving(null);
    if (!failure) closeModal();
  };

  const selectedCount = selectedCardIds.size;
  const movingDone = moving?.done ?? 0;
  const movingTotal = moving?.total ?? 0;
  const isMoving = moving !== null;

  const selectedBoardName = boards?.find(
    (board) => board.publicId === selectedBoardPublicId,
  )?.name;

  return (
    <div className="p-4">
      <h2 className="mb-3 text-lg font-semibold text-light-1000 dark:text-dark-1000">
        {t`Batch move cards`}
      </h2>

      {cards.length === 0 ? (
        <p className="py-6 text-center text-sm text-light-900 dark:text-dark-900">
          {t`No cards in this list`}
        </p>
      ) : (
        <div className="mb-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-light-1000 hover:bg-light-200 dark:text-dark-1000 dark:hover:bg-dark-300">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={toggleAll}
              className="h-4 w-4 accent-indigo-500"
            />
            {t`Select all`}
          </label>
          <div className="scrollbar-track-rounded-[4px] scrollbar-thumb-rounded-[4px] scrollbar-w-[8px] scrollbar max-h-[30vh] scrollbar-thumb-light-400 scrollbar-track-light-200 overflow-y-auto pr-1 dark:scrollbar-thumb-dark-600 dark:scrollbar-track-dark-100">
            <ul className="space-y-0.5">
              {cards.map((card) => (
                <li key={card.publicId}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-light-200 dark:hover:bg-dark-300">
                    <input
                      type="checkbox"
                      checked={selectedCardIds.has(card.publicId)}
                      onChange={() => toggleCard(card.publicId)}
                      className="mt-0.5 h-4 w-4 accent-indigo-500"
                    />
                    <span className="break-anywhere text-light-1000 dark:text-dark-1000">
                      {card.title}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-1 px-2 text-xs text-light-900 dark:text-dark-900">
            {t`${selectedCount} selected`}
          </p>
        </div>
      )}

      <div className="mb-3">
        <Listbox
          value={selectedBoardPublicId}
          onChange={setExplicitBoardPublicId}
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

      <div className="scrollbar-track-rounded-[4px] scrollbar-thumb-rounded-[4px] scrollbar-w-[8px] scrollbar max-h-[25vh] scrollbar-thumb-light-400 scrollbar-track-light-200 overflow-y-auto pr-1 dark:scrollbar-thumb-dark-600 dark:scrollbar-track-dark-100">
        <ul className="space-y-1">
          {targetLists.map((list) => (
            <li key={list.publicId}>
              <button
                type="button"
                onClick={() => setExplicitListPublicId(list.publicId)}
                className={`flex w-full items-center rounded-md px-3 py-2 text-left text-sm hover:bg-light-200 dark:hover:bg-dark-400 ${
                  list.publicId === selectedListPublicId
                    ? "bg-accent-500/10 font-medium text-accent-700 dark:bg-accent-400/15 dark:text-accent-200"
                    : "text-light-1000 dark:text-dark-1000"
                }`}
              >
                {list.name}
                {list.publicId === rememberedListId && (
                  <span className="ml-2 rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-200">
                    {t`Last used`}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t border-light-300 pt-3 dark:border-dark-600">
        <button
          type="button"
          onClick={closeModal}
          className="rounded-md px-3 py-2 text-sm text-light-1000 hover:bg-light-200 dark:text-dark-1000 dark:hover:bg-dark-300"
        >
          {t`Cancel`}
        </button>
        <button
          type="button"
          onClick={() => void handleMove()}
          disabled={
            selectedCardIds.size === 0 || !selectedListPublicId || isMoving
          }
          className="rounded-md bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:brightness-110 disabled:opacity-60"
        >
          {moving
            ? t`Moving ${movingDone}/${movingTotal}…`
            : t`Move ${selectedCount} cards`}
        </button>
      </div>
    </div>
  );
}
