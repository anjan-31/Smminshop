export function cleanServiceName(rawName: string, maxLength = 46): string {
  let cleaned = (rawName || "SMM Service")
    .split("|")[0]
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*(non-drop|refill|guarantee|fast|instant|speed|server|tms|indsmm)[^)]*\)/gi, " ")
    .replace(/\b\d+[KM]?\/Day\b/gi, " ")
    .replace(/[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    cleaned = rawName.replace(/\s+/g, " ").trim() || "SMM Service";
  }

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${lastSpace > 18 ? sliced.slice(0, lastSpace) : sliced.trimEnd()}…`;
}

export function cleanLocationCity(rawCity?: string): string {
  if (!rawCity) return "";
  let text = rawCity.trim();
  if (!text || text.toLowerCase() === "unknown") return "";
  try {
    text = decodeURIComponent(text);
  } catch {
    // Keep original trimmed string if malformed URI sequence
  }
  return text.toLowerCase() === "unknown" ? "" : text;
}

export interface DiversifiableOrder {
  id: string;
  userId: string;
  firstName: string;
  city: string;
  platform: string;
  service: string;
  quantity: number;
  status: string;
  createdAt: string | Date;
}

/**
 * Collapses rapid multi-link duplicates from the same buyer/service and
 * interleaves rows so consecutive live notifications rotate across distinct
 * buyers and distinct services whenever multiple exist in the database.
 */
export function diversifyRecentOrders<T extends DiversifiableOrder>(
  rows: T[],
  maxItems = 24
): T[] {
  if (rows.length <= 1) return rows.slice(0, maxItems);

  // Deduplicate identical (buyer firstName, service) pairs so multi-link combo bursts
  // or secondary test accounts with the same first name never repeat back-to-back.
  const seenPair = new Set<string>();
  const pool: T[] = [];

  for (const row of rows) {
    const pairKey = `${row.firstName.trim().toLowerCase()}::${row.service.toLowerCase()}`;
    if (!seenPair.has(pairKey)) {
      seenPair.add(pairKey);
      pool.push(row);
    }
  }

  // Greedy round-robin picking entries whose buyer AND service differ
  // from the immediately preceding entries.
  const remaining = [...pool];
  const result: T[] = [];

  while (remaining.length > 0 && result.length < maxItems) {
    const prev = result[result.length - 1];
    const prev2 = result[result.length - 2];

    const sameUser = (a: T, b?: T) =>
      Boolean(b && (a.userId === b.userId || a.firstName.toLowerCase() === b.firstName.toLowerCase()));

    let pickIdx = remaining.findIndex(
      (cand) =>
        (!sameUser(cand, prev) && cand.service !== prev?.service) &&
        (!sameUser(cand, prev2) && cand.service !== prev2?.service)
    );

    if (pickIdx === -1 && prev) {
      pickIdx = remaining.findIndex(
        (cand) => !sameUser(cand, prev) && cand.service !== prev.service
      );
    }

    if (pickIdx === -1 && prev) {
      pickIdx = remaining.findIndex(
        (cand) => !sameUser(cand, prev) || cand.service !== prev.service
      );
    }

    if (pickIdx === -1) {
      pickIdx = 0;
    }

    const [picked] = remaining.splice(pickIdx, 1);
    result.push(picked);
  }

  return result;
}
