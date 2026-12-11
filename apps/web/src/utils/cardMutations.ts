import { createCard, updateCard } from "@kan/api-client/hooks";

// Card create/update take a flat input (with Date due dates) so optimistic
// updates can read the mutation variables directly.

const toIso = (date: Date | null | undefined) =>
  date === undefined ? undefined : (date?.toISOString() ?? null);

export interface UpdateCardInput {
  cardPublicId: string;
  title?: string;
  description?: string;
  index?: number;
  listPublicId?: string;
  startDate?: Date | null;
  endDate?: Date | null;
  status?: "not_started" | "in_progress" | "pending_review" | "completed" | "blocked";
}

export const updateCardFromInput = async ({
  cardPublicId,
  ...fields
}: UpdateCardInput) =>
  (await updateCard(cardPublicId, {
    ...fields,
    startDate: toIso(fields.startDate),
    endDate: toIso(fields.endDate),
  })).data;

export interface CreateCardInput {
  title: string;
  description: string;
  listPublicId: string;
  labelPublicIds: string[];
  memberPublicIds: string[];
  position: "start" | "end";
  startDate?: Date | null;
  endDate?: Date | null;
  status?: "not_started" | "in_progress" | "pending_review" | "completed" | "blocked";
}

export const createCardFromInput = async ({
  ...fields
}: CreateCardInput) =>
  (await createCard({
    ...fields,
    startDate: toIso(fields.startDate),
    endDate: toIso(fields.endDate),
  })).data;
