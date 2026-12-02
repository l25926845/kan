// Remembers the last move target (board + list) per source list, so batch and
// single-card moves can preselect the previous destination. Persisted in
// localStorage; keyed by the public ID of the list the cards were moved FROM.

const STORAGE_KEY = "kan-move-last-target";

export interface MoveTarget {
  boardPublicId: string;
  listPublicId: string;
}

type MoveTargetMap = Record<string, MoveTarget>;

const readMap = (): MoveTargetMap => {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MoveTargetMap) : {};
  } catch {
    return {};
  }
};

export function getLastMoveTarget(
  sourceListPublicId: string,
): MoveTarget | undefined {
  if (!sourceListPublicId) return undefined;
  return readMap()[sourceListPublicId];
}

export function saveLastMoveTarget(
  sourceListPublicId: string,
  target: MoveTarget,
): void {
  if (typeof window === "undefined" || !sourceListPublicId) return;
  try {
    const map = readMap();
    map[sourceListPublicId] = target;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Storage unavailable (private mode/quota) — memory is a convenience only.
  }
}
