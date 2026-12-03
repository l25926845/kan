import type { NextApiRequest, NextApiResponse } from "next";
import { createReadStream, existsSync } from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Pool } from "pg";

// Local-disk attachment download: streams a file stored by the API under
// ATTACHMENTS_LOCAL_DIR. The key in the query string is the unguessable
// attachment key (same bearer-token model as presigned URLs).
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    res.status(405).end();
    return;
  }

  // Server-only env vars (not NEXT_PUBLIC), read directly.
  /* eslint-disable no-restricted-properties */
  const dir = process.env.ATTACHMENTS_LOCAL_DIR;
  /* eslint-enable no-restricted-properties */
  const key = typeof req.query.key === "string" ? req.query.key : "";
  if (!dir || !key) {
    res.status(404).end();
    return;
  }

  const resolvedDir = path.resolve(dir);
  const filePath = path.resolve(resolvedDir, key);
  if (!filePath.startsWith(resolvedDir + path.sep)) {
    res.status(403).end();
    return;
  }
  if (!existsSync(filePath)) {
    res.status(404).end();
    return;
  }

  let contentType = "application/octet-stream";
  let filename = path.basename(filePath);
  try {
    /* eslint-disable no-restricted-properties */
    const pool = new Pool({ connectionString: process.env.POSTGRES_URL });
    /* eslint-enable no-restricted-properties */
    const result = await pool.query<{
      contentType: string;
      originalFilename: string;
    }>(
      'SELECT "contentType", "originalFilename" FROM "card_attachment" WHERE "s3Key" = $1 LIMIT 1',
      [key],
    );
    const row = result.rows[0];
    if (row) {
      contentType = row.contentType || contentType;
      filename = row.originalFilename || filename;
    }
    await pool.end();
  } catch {
    // Fall back to file-based defaults when the DB is unreachable.
  }

  const displayName =
    typeof req.query.filename === "string" ? req.query.filename : filename;
  const asciiName = displayName.replace(/[^\x20-\x7e]|["\\]/g, "_");
  res.setHeader("Content-Type", contentType);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(displayName)}`,
  );

  await pipeline(createReadStream(filePath), res);
}
