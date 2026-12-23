import { env } from "@kan/shared/env";

export interface WorkspaceCard {
  publicId: string;
  title: string;
  status: string;
  startDate: string | null;
  endDate: string | null;
  externalTaskId: string | null;
  boardName: string;
  boardPublicId: string;
  progress: number;
}

/**
 * Fetch every card across a workspace's boards in one request, through the
 * same-origin /api/v1 proxy (no CORS, no cross-port cookie concerns).
 */
export const fetchWorkspaceCards = async (
  workspacePublicId: string,
): Promise<WorkspaceCard[]> => {
  const base = env("NEXT_PUBLIC_BASE_URL") ?? "";
  const res = await fetch(`${base}/api/v1/workspaces/${workspacePublicId}/cards`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error(`cards request failed: HTTP ${res.status}`);
  return (await res.json()) as WorkspaceCard[];
};
