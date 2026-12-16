import type { GscRow, SeoPage } from "./admin-data";
import { aggregateRows, shiftDate, seoFocusForPage } from "./seo-command-center";
import { ALL_SEO_LANDINGS } from "./seo-page-resolver";
import { protectionPath, type SeoProtection } from "./seo-protection";

export type SearchIntent = "booking" | "price" | "procedure" | "symptom" | "information" | "comparison" | "brand" | "unknown";
export type GrowthDirection = "cosmetology" | "dermatology";
type Guard = "protected" | "review" | "candidate";

const labels: Record<SearchIntent, string> = {
  booking: "Запис / консультація", price: "Ціна / вартість", procedure: "Послуга / процедура",
  symptom: "Проблема / симптом", information: "Інформаційний", comparison: "Порівняння", brand: "Брендовий / адресний", unknown: "Не визначено",
};
export const INTENT_LABELS = labels;

// Planning only: these rules never write public metadata or change indexability.
const rules: { direction: GrowthDirection; path: string; query: RegExp; problem?: boolean }[] = [
  { direction: "cosmetology", path: "/cosmetology/injection/biorevitalization/", query: /біоревітал|биоревитал|biorevital/i },
  { direction: "cosmetology", path: "/cosmetology/injection/botulinum-therapy/", query: /ботокс|ботул|botox|botulin/i },
  { direction: "cosmetology", path: "/cosmetology/injection/lip-contouring/", query: /збільшенн.{0,8}губ|увеличен.{0,8}губ|контурн.{0,15}губ|філер.{0,10}губ/i },
  { direction: "cosmetology", path: "/cosmetology/injection/face-contouring/", query: /контурн.{0,15}(облич|лиц)/i },
  { direction: "cosmetology", path: "/cosmetology/injection/polynucleotides/", query: /полінуклеот|полинуклеот/i },
  { direction: "cosmetology", path: "/cosmetology/injection/mesotherapy/", query: /мезотерап/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/microneedle-rf/", query: /мікроголков.{0,12}rf|микроигольчат|rf[ -]?(ліфт|лифт)|rf lifting/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/ipl/", query: /\bipl\b|фототерап/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/led-therapy/", query: /\bled\b/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/aquapure/", query: /aquapure/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/skin-diagnostics/", query: /діагностик.{0,12}шкір/i },
  { direction: "cosmetology", path: "/skin-problems/uneven-skin-tone/", query: /нерівн.{0,5}тон|вирівнят.{0,8}тон/i, problem: true },
  { direction: "cosmetology", path: "/skin-problems/uneven-skin-texture/", query: /нерівн.{0,5}рельєф|вирівнят.{0,8}рельєф/i, problem: true },
  { direction: "cosmetology", path: "/skin-problems/enlarged-pores/", query: /розширен.{0,5}пор/i, problem: true },
  { direction: "cosmetology", path: "/skin-problems/wrinkles/", query: /зморш|морщин/i, problem: true },
  { direction: "cosmetology", path: "/cosmetology/injection/", query: /ін[’ʼ']?єкційн.{0,12}косметолог/i },
  { direction: "cosmetology", path: "/cosmetology/hardware/", query: /апаратн.{0,12}косметолог/i },
  { direction: "cosmetology", path: "/cosmetology/", query: /косметолог|kosmetolog/i },
  { direction: "dermatology", path: "/dermatology/dermoscopy/", query: /дерматоскоп/i },
  { direction: "dermatology", path: "/dermatology/moles-skin-lesions/", query: /родим|невус|новоутвор/i, problem: true },
  { direction: "dermatology", path: "/dermatology/post-acne-treatment/", query: /постакне|пост[ -]акне/i, problem: true },
  { direction: "dermatology", path: "/dermatology/acne-treatment/", query: /акне|вугров/i, problem: true },
  { direction: "dermatology", path: "/dermatology/rosacea-treatment/", query: /розаце/i, problem: true },
  { direction: "dermatology", path: "/dermatology/pigmentation-treatment/", query: /пігмент|пигмент/i, problem: true },
  { direction: "dermatology", path: "/dermatology/eczema-treatment/", query: /екзем|экзем/i, problem: true },
  { direction: "dermatology", path: "/dermatology/dermatitis/", query: /дерматит/i, problem: true },
  { direction: "dermatology", path: "/dermatology/dermatologist-lviv/", query: /дерматолог|dermatolog/i },
];
const excluded = /трих|trich|trych|алопец|alopec|волосс|волос|hair loss|scalp|лупа|перхот|biopatid|біопат[іи]д|hydropeptide|нутриціолог|нутрициолог|дієтолог|академі|academy|курс.{0,12}косметолог/i;

export const canonicalPath = protectionPath;

export function queryIntent(query: string): SearchIntent {
  const q = query.toLowerCase().trim();
  if (/^(reset|ресет|reset clinic|ресет клініка)( львів)?$|кульпарківськ|кульпарковск/.test(q)) return "brand";
  if (/чи краще|що краще|відмін|різниц|порівня|\bvs\b|или|або/.test(q)) return "comparison";
  if (/що таке|що це|як (працює|проходить|роблять|підготуват)|скільки триває|протипоказ|після процедури|побічн|як часто|чи можна/.test(q)) return "information";
  if (/ціна|ціни|вартіст|вартість|коштує|прайс|цена|стоимост|cena/.test(q)) return "price";
  if (/запис|записат|консультац|прийом|прием|записаться|клінік|клиник/.test(q)) return "booking";
  if (/причин|симптом|як позбути|як лікуват|що робити|чому|як вирівняти/.test(q)) return "symptom";
  const rule = rules.find((r) => r.query.test(q));
  if (rule) return rule.problem && !/львів|львов|lviv|лікуван|лечен/.test(q) ? "symptom" : "procedure";
  return "unknown";
}

export function buildIntentPlan(rows: GscRow[], pages: SeoPage[], endDate: string, savedProtection: SeoProtection[] = []) {
  const historical = new Map(savedProtection.map(item => [item.path, item]));
  const inventory = new Set(ALL_SEO_LANDINGS.map((p) => p.path));
  const pageIndex = new Map(pages.map((p) => [canonicalPath(p.path), p]));
  const recent = rows.filter((r) => r.date >= shiftDate(endDate, -89) && r.date <= endDate);
  const last28 = recent.filter((r) => r.date >= shiftDate(endDate, -27));
  const byPath = new Map<string, GscRow[]>();
  const byQuery = new Map<string, GscRow[]>();
  for (const r of recent) {
    const path = canonicalPath(r.page);
    if (!path) continue;
    const pr = byPath.get(path) ?? []; pr.push(r); byPath.set(path, pr);
    const q = (r.query || "").trim().toLowerCase();
    if (q) { const qr = byQuery.get(q) ?? []; qr.push(r); byQuery.set(q, qr); }
  }
  const allPaths = new Set([...inventory, ...pageIndex.keys(), ...byPath.keys(), ...historical.keys()]);
  const hasHistory = recent.some(r => r.date <= shiftDate(endDate, -80));
  const guards = [...allPaths].filter(Boolean).map((path) => {
    const source = byPath.get(path) ?? [];
    const metric = aggregateRows(source);
    const inspected = pageIndex.get(path)?.indexed_status ?? "";
    const indexPass = /^(PASS|INDEXED)(?:\s*·|$)/i.test(inspected.trim()) && !/BLOCKED|NOINDEX/i.test(inspected);
    // A single click or observed top-ten appearance is enough to freeze a URL.
    const top10 = source.some((r) => r.impressions > 0 && r.position > 0 && r.position <= 10);
    const saved = historical.get(path);
    const protectedPage = !!saved || metric.clicks > 0 || top10;
    const direction = seoFocusForPage(path);
    const guard: Guard = protectedPage ? "protected" : !source.length || !hasHistory || !indexPass || !inventory.has(path) || direction === "maintenance" ? "review" : "candidate";
    const reason = protectedPage ? (saved ? `Історичний захист · ${saved.evidence === "click" ? "органічний клік" : "ТОП-10"} · до ${saved.lastObserved}` : metric.clicks > 0 ? "Є органічні кліки за 90 днів" : "Є покази у ТОП-10 за 90 днів") : !source.length ? "Немає рядків GSC — не доказ відсутності трафіку" : !hasHistory ? "Недостатня історія GSC для рішення" : !indexPass ? "Індексацію не підтверджено" : direction === "maintenance" ? "Поза активним просуванням" : !inventory.has(path) ? "Не в реєстрі SEO-посадкових" : "Є дані, немає кліків і ТОП-10; потрібне погодження";
    return { path, direction, guard, reason, inspected, ...metric };
  });
  const guardMap = new Map(guards.map((p) => [p.path, p]));
  const queries = [...byQuery.entries()].flatMap(([query, source]) => {
    if (excluded.test(query)) return [];
    const intent = queryIntent(query);
    if (intent === "brand" || intent === "unknown") return [];
    const rule = rules.find((r) => r.query.test(query));
    if (!rule) return [];
    const recentRows = source.filter((r) => r.date >= shiftDate(endDate, -27));
    const metric = aggregateRows(recentRows);
    if (!metric.impressions) return [];
    const paths = [...new Set(recentRows.map((r) => canonicalPath(r.page)))].filter(Boolean).map((path) => ({
      path, ...aggregateRows(recentRows.filter((r) => canonicalPath(r.page) === path)),
    })).sort((a,b) => b.clicks-a.clicks || b.impressions-a.impressions);
    const current = paths[0]?.path ?? "";
    // An informational query must not automatically be assigned a commercial page.
    const target = intent === "information" || intent === "comparison" || intent === "symptom"
      ? (rule.problem && rule.path.startsWith("/skin-problems/") && inventory.has(rule.path) ? rule.path : "")
      : inventory.has(rule.path) ? rule.path : "";
    const involvedProtected = [...source.map((r) => canonicalPath(r.page)), target].some((p) => guardMap.get(p)?.guard === "protected");
    const overlap = paths.filter((p) => p.impressions >= 2).length > 1;
    const targetGuard = guardMap.get(target)?.guard;
    const action = involvedProtected ? "Захистити — не змінювати" : overlap ? "Перевірити перетин URL" : !target ? "Уточнити інтент / URL" : current !== target ? "Перевірити відповідність URL" : targetGuard !== "candidate" ? "Перевірити індексацію та дані" : "Підготувати зміни на погодження";
    return [{ query, direction: rule.direction, intent, current, target, paths, overlap, protected: involvedProtected, action, ...metric }];
  }).sort((a,b) => Number(a.direction !== "cosmetology") - Number(b.direction !== "cosmetology") || b.impressions-a.impressions);
  const workQueue = queries.filter((q) => q.action === "Підготувати зміни на погодження");
  const intentMetrics = (["cosmetology","dermatology"] as const).flatMap(direction =>
    (Object.keys(labels) as SearchIntent[]).filter(intent => intent !== "brand" && intent !== "unknown").map(intent => {
      const group = queries.filter(q => q.direction === direction && q.intent === intent);
      const impressions = group.reduce((s,q)=>s+q.impressions,0);
      const clicks = group.reduce((s,q)=>s+q.clicks,0);
      return { direction, intent, queries: group.length, clicks, impressions, ctr: impressions ? clicks/impressions : 0 };
    }));
  return { guards, queries, workQueue, intentMetrics, availableDates: new Set(last28.map(r=>r.date)).size, seedMap: rules.filter(r=>inventory.has(r.path)).map(r=>({direction:r.direction,path:r.path,problem:!!r.problem,title:ALL_SEO_LANDINGS.find(p=>p.path===r.path)?.h1 ?? r.path})) };
}
