import type { GscRow } from "./admin-data";
import { putJson, readJson } from "./admin-store";

const PATH = "reset/seo/protected-urls.json";

export type SeoProtection = {
  path: string;
  firstObserved: string;
  lastObserved: string;
  evidence: "click" | "top10";
};

export function protectionPath(value: string) {
  if (!value.trim()) return "";
  try {
    const url = new URL(value, "https://resetclinic.org");
    if (!["resetclinic.org", "www.resetclinic.org"].includes(url.hostname)) return "";
    return url.pathname.replace(/\/+$/, "") + "/";
  } catch {
    return "";
  }
}

export function mergeProtectionEvidence(existing: SeoProtection[], rows: GscRow[]): SeoProtection[] {
  const result = new Map(existing.map(item => [item.path, item]));
  for (const row of rows) {
    const path = protectionPath(row.page);
    if (!path || !row.date) continue;
    const evidence = row.clicks > 0 ? "click" : row.impressions > 0 && row.position > 0 && row.position <= 10 ? "top10" : null;
    if (!evidence) continue;
    const old = result.get(path);
    result.set(path, {
      path,
      firstObserved: old && old.firstObserved < row.date ? old.firstObserved : row.date,
      lastObserved: old && old.lastObserved > row.date ? old.lastObserved : row.date,
      evidence: old?.evidence === "click" || evidence === "click" ? "click" : "top10",
    });
  }
  return [...result.values()].sort((a,b) => a.path.localeCompare(b.path));
}

export function getSeoProtection() {
  return readJson<SeoProtection[]>(PATH, []);
}

export async function retainSeoProtection(rows: GscRow[]) {
  const existing = await getSeoProtection();
  const next = mergeProtectionEvidence(existing, rows);
  if (JSON.stringify(existing) !== JSON.stringify(next)) await putJson(PATH, next);
  return next;
}
