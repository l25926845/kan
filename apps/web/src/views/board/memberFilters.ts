import type { BoardDetailDtoOutputWorkspaceMembersItemStatus } from "@kan/api-client/hooks";

import { formatMemberDisplayName } from "../../utils/helpers";

interface BoardFilterMember {
  publicId: string;
  status: BoardDetailDtoOutputWorkspaceMembersItemStatus;
  user: { name: string | null; email: string } | null;
}

export const getBoardFilterMembers = <T extends BoardFilterMember>(
  members: T[],
  assignedMemberPublicIds: ReadonlySet<string> | undefined,
  locale: string,
) => {
  // Locale ids have no separator (e.g. "ptbr", "zhcn"), which Intl rejects —
  // map them back to valid BCP47 tags before constructing the collator.
  const collatorLocale =
    locale === "ptbr"
      ? "pt-BR"
      : locale === "zhcn"
        ? "zh-CN"
        : locale;
  const memberNameCollator = new Intl.Collator(collatorLocale, {
    sensitivity: "base",
  });

  const name = (member: T) =>
    formatMemberDisplayName(
      member.user?.name ?? null,
      member.user?.email ?? null,
    );

  return members
    .filter((member) => assignedMemberPublicIds?.has(member.publicId))
    .sort(
      (a, b) =>
        Number(a.status === "paused") - Number(b.status === "paused") ||
        memberNameCollator.compare(name(a), name(b)),
    );
};
