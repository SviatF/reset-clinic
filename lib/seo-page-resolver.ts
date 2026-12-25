import { getPublishedPricesForLanding } from "./price-data";
import { SECONDARY_SEO_LANDINGS } from "./seo-secondary-pages";
import { SEO_WAVE2_LANDINGS } from "./seo-wave2-pages";
import { SEO_WAVE3_LANDINGS } from "./seo-wave3-pages";
import { SEO_WAVE4_LANDINGS } from "./seo-wave4-pages";
import { SEO_WAVE5_LANDINGS } from "./seo-wave5-pages";
import { applyMarketingCopy } from "./seo-marketing-copy";
import { applyExtraMarketingCopy } from "./seo-marketing-copy-extra";
import { sanitizeSeoLandingPublicCopy } from "./seo-public-copy";
import { applyPrioritySeoEnhancements } from "./seo-priority-pages";
import { applyFinalSeoCopyPolish } from "./seo-final-polish";
import { applyNewPageConversionCopy } from "./seo-new-page-conversion";
import { SEO_LANDINGS, normalizeSeoPath, type SeoLanding } from "./seo-pages";

const RETIRED_SEO_PATHS = new Set([
  "/nutrition/medical-weight-loss/",
]);

function isRetiredSeoPath(path: string) {
  return RETIRED_SEO_PATHS.has(normalizeSeoPath(path));
}

function stripRetiredInternalLinks(landing: SeoLanding): SeoLanding {
  const related = landing.related
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !isRetiredSeoPath(item.href)),
    }))
    .filter((group) => group.items.length > 0);

  return related.length === landing.related.length &&
    related.every((group, index) => group.items.length === landing.related[index]?.items.length)
    ? landing
    : { ...landing, related };
}

function normalizeWave2Landing(landing: SeoLanding): SeoLanding {
  const description = landing.description.replace(
    " у Львові у RESET Clinic у Львові",
    " у RESET Clinic у Львові",
  );

  if (
    landing.path.startsWith("/dermatology/dermatitis/") &&
    landing.path !== "/dermatology/dermatitis/"
  ) {
    const current = landing.breadcrumbs[landing.breadcrumbs.length - 1];
    return {
      ...landing,
      description,
      breadcrumbs: [
        { name: "Головна", href: "/" },
        { name: "Дерматологія", href: "/dermatology/" },
        { name: "Дерматити", href: "/dermatology/dermatitis/" },
        current,
      ],
    };
  }

  return { ...landing, description };
}

function normalizeHeadingTypography(landing: SeoLanding): SeoLanding {
  // Cormorant Garamond's short hyphen is visibly angled at large display sizes.
  // Keep the heading font intact, but use its straight en-dash glyph for
  // tightly joined compounds such as IPL-терапія, LED-терапія and RF-ліфтинг.
  const h1 = landing.h1.replace(/(\S)-(?=\S)/g, "$1–");
  return h1 === landing.h1 ? landing : { ...landing, h1 };
}

function enhanceStructuralLinks(landing: SeoLanding): SeoLanding {
  if (landing.path === "/cosmetology/injection/botulinum-therapy/") {
    const sections = landing.sections.map((section) => {
      if (section.title !== "Які зони можуть коригуватися") return section;
      const bullets = section.bullets ?? [];
      const masseter = "жувальні м’язи (масетери) — лише за показаннями";
      return { ...section, bullets: bullets.includes(masseter) ? bullets : [...bullets, masseter] };
    });

    const hasMasseterSection = sections.some((section) => section.title.includes("Масетери"));
    const nextSections = hasMasseterSection
      ? sections
      : [
          ...sections,
          {
            title: "Масетери та жувальні м’язи",
            text: [
              "Ботулінотерапія жувальних м’язів має окремі анатомічні та функціональні показання. Доцільність корекції визначає лікар після оцінки м’язової активності, анатомії, скарг і очікуваного результату.",
            ],
          },
        ];

    const hasHyperhidrosis = landing.related.some((group) =>
      group.items.some((item) => item.href === "/dermatology/hyperhidrosis-treatment/"),
    );

    return {
      ...landing,
      sections: nextSections,
      related: hasHyperhidrosis
        ? landing.related
        : [
            ...landing.related,
            {
              title: "Інший медичний напрям ботулінотерапії",
              items: [
                { label: "Лікування гіпергідрозу", href: "/dermatology/hyperhidrosis-treatment/" },
              ],
            },
          ],
    };
  }

  if (
    landing.path === "/dermatology/hair-loss-treatment/" ||
    landing.path === "/skin-problems/hair-loss/"
  ) {
    const hasTrichology = landing.related.some((group) =>
      group.items.some((item) => item.href === "/dermatology/trichologist-lviv/"),
    );
    return hasTrichology
      ? landing
      : {
          ...landing,
          related: [
            ...landing.related,
            {
              title: "Трихологія",
              items: [
                { label: "Консультація трихолога", href: "/dermatology/trichologist-lviv/" },
                { label: "Трихоскопія", href: "/dermatology/trichoscopy/" },
              ],
            },
          ],
        };
  }

  return landing;
}

function dedupeByPath(landings: SeoLanding[]) {
  const seen = new Set<string>();
  return landings.filter((landing) => {
    const path = normalizeSeoPath(landing.path);
    if (seen.has(path)) return false;
    seen.add(path);
    return true;
  });
}


type RelatedItem = SeoLanding["related"][number]["items"][number];

function addQueryLinks(landing: SeoLanding, items: RelatedItem[]): SeoLanding["related"] {
  const seen = new Set(landing.related.flatMap((group) => group.items.map((item) => normalizeSeoPath(item.href))));
  const missing = items.filter((item) => normalizeSeoPath(item.href) !== landing.path && !seen.has(normalizeSeoPath(item.href)));
  if (!missing.length) return landing.related;
  return [...landing.related, { title: "Пов’язані послуги та інформація", items: missing }];
}

function applyDecemberQuerySeo(landing: SeoLanding): SeoLanding {
  switch (landing.path) {
    case "/dermatology/trichologist-lviv/":
      return {
        ...landing,
        title: "Трихолог у Львові — консультація, послуги та ціни | RESET Clinic",
        description: "Послуги трихолога у Львові: консультація з трихоскопією, оцінка випадіння волосся та стану шкіри голови. Актуальні ціни й запис у RESET Clinic.",
        sections: landing.sections.map((section) =>
          section.title === "Трихологія у Львові"
            ? { ...section, title: "Послуги трихолога у Львові", text: [
                "У RESET Clinic доступні консультація трихолога з трихоскопією, повторний прийом і консультація з підбору догляду за волоссям. Формат візиту обирають відповідно до скарг і стану шкіри голови.",
                ...(section.text ?? []),
              ] }
            : section),
        faq: landing.faq.map((item) => item.question === "Як проходить консультація трихолога?"
          ? { ...item, question: "Що входить у консультацію у трихолога?", answer: "Лікар збирає анамнез, оглядає волосся та шкіру голови, проводить трихоскопію в межах відповідної консультації та визначає, чи потрібні додаткові обстеження. Після прийому пацієнт отримує індивідуальні рекомендації." }
          : item),
        related: addQueryLinks(landing, [
          { label: "Трихоскопія у Львові", href: "/dermatology/trichoscopy/" },
          { label: "Випадіння волосся", href: "/skin-problems/hair-loss/" },
          { label: "Актуальні ціни на послуги трихолога", href: "/price/" },
        ]),
      };
    case "/dermatology/dermoscopy/": {
      const prices = getPublishedPricesForLanding(landing.path).filter((row) => /дерматоскоп/i.test(row.service));
      const priceText = prices.length
        ? prices.map((row) => row.service + " — " + row.price).join("; ") + "."
        : "Актуальну вартість дерматоскопії уточнюйте у прайсі RESET Clinic або під час запису.";
      return {
        ...landing,
        title: "Дерматоскопія Львів — перевірка родимок, ціни | RESET Clinic",
        description: "Дерматоскопія у Львові в RESET Clinic: перевірка родимок та новоутворень, оцінка лікаря, актуальна вартість і запис на огляд.",
        sections: [
          ...landing.sections.map((section) => section.title === "Коли дерматоскопія особливо доречна"
            ? { ...section, title: "Коли потрібно перевірити родимки у дерматолога" } : section),
          { title: "Ціна дерматоскопії у Львові", text: [priceText, "Необхідний обсяг огляду визначає лікар; уточніть умови прийому під час запису."] },
        ],
        faq: [
          ...landing.faq,
          { question: "Скільки коштує дерматоскопія у Львові?", answer: priceText },
          { question: "Де перевірити родимки у Львові?", answer: "У RESET Clinic можна записатися на огляд родимок та дерматоскопію. Лікар оцінить утворення і визначить подальші дії." },
        ],
        related: addQueryLinks(landing, [
          { label: "Родимки та новоутворення шкіри", href: "/dermatology/moles-skin-lesions/" },
          { label: "Консультація дерматолога", href: "/dermatology/dermatologist-lviv/" },
          { label: "Прайс дерматології", href: "/price/" },
        ]),
      };
    }
    case "/dermatology/moles-skin-lesions/":
      return {
        ...landing,
        title: "Родимки у Львові — огляд перед видаленням | RESET Clinic",
        description: "Плануєте видалення родимки у Львові? Почніть з огляду дерматолога та дерматоскопії за показаннями в RESET Clinic. Рекомендації щодо подальших дій.",
        sections: landing.sections.map((section) => section.title === "Не видаляємо «наосліп»"
          ? { ...section, title: "Що потрібно знати перед видаленням родимки", text: ["Перед видаленням родимки важливо визначити характер утворення. Лікар оцінює його та за показаннями проводить дерматоскопію, рекомендує спостереження або направляє на подальше обстеження чи видалення."] }
          : section),
        faq: [...landing.faq, { question: "З чого почати, якщо хочу видалити родимку у Львові?", answer: "Почніть з огляду дерматолога. За потреби лікар проведе дерматоскопію та пояснить, чи потрібне видалення і куди звернутися для відповідного втручання." }],
        related: addQueryLinks(landing, [
          { label: "Перевірка родимок — дерматоскопія", href: "/dermatology/dermoscopy/" },
          { label: "Консультація дерматолога у Львові", href: "/dermatology/dermatologist-lviv/" },
        ]),
      };
    case "/cosmetology/injection/face-contouring/":
      return {
        ...landing,
        title: "Контурна пластика обличчя у Львові — ціни | RESET Clinic",
        description: "Контурна пластика обличчя у Львові: ін’єкційна корекція пропорцій філерами за показаннями. Консультація лікаря, актуальний прайс та запис.",
        h1: "Контурна пластика обличчя у Львові",
        sections: landing.sections.map((section) => section.title === "Як приймається рішення"
          ? { ...section, title: "Як планують контурну пластику обличчя" } : section),
        faq: [...landing.faq, { question: "Від чого залежить ціна контурної пластики обличчя?", answer: "Вартість залежить від зони, обраного препарату та необхідного об’єму. Ознайомитися з актуальними цінами можна у прайсі RESET Clinic; індивідуальний план визначає лікар після консультації." }],
        related: addQueryLinks(landing, [
          { label: "Естетична косметологія у Львові", href: "/cosmetology/" },
          { label: "Ін’єкційна косметологія", href: "/cosmetology/injection/" },
          { label: "Контурна пластика губ", href: "/cosmetology/injection/lip-contouring/" },
          { label: "Ціни на косметологічні процедури", href: "/price/" },
        ]),
      };
    case "/cosmetology/":
      return {
        ...landing,
        title: "Косметолог у Львові — естетична косметологія | RESET Clinic",
        description: "Естетична косметологія у Львові: консультація дермато-косметолога, ін’єкційні, апаратні та доглядові процедури. Ціни й запис у RESET Clinic.",
        intro: "RESET Clinic — клініка естетичної косметології у Львові. Консультація косметолога допомагає підібрати професійний догляд, ін’єкційні або апаратні процедури відповідно до стану шкіри, показань та індивідуальних потреб.",
        sections: landing.sections.map((section) => section.title === "Послуги косметології в RESET Clinic"
          ? { ...section, title: "Послуги естетичної косметології у Львові" } : section),
        related: addQueryLinks(landing, [
          { label: "Контурна пластика обличчя", href: "/cosmetology/injection/face-contouring/" },
          { label: "Діагностика стану шкіри", href: "/cosmetology/hardware/skin-diagnostics/" },
          { label: "Нерівний тон шкіри", href: "/skin-problems/uneven-skin-tone/" },
          { label: "Ціни на косметологію", href: "/price/" },
        ]),
      };
    case "/skin-problems/uneven-skin-tone/":
      return {
        ...landing,
        title: "Нерівний тон шкіри — причини та як вирівняти | RESET Clinic",
        description: "Чому виникає нерівний тон шкіри обличчя: пігментація, почервоніння та сліди постакне. Діагностика й індивідуальний підбір корекції у Львові.",
        sections: landing.sections.map((section) => {
          if (section.title === "Що може створювати нерівномірний тон") return { ...section, title: "Причини нерівного тону шкіри обличчя" };
          if (section.title === "Які напрямки можуть комбінуватися") return { ...section, title: "Як вирівняти тон шкіри: догляд і професійна корекція" };
          return section;
        }),
        faq: [...landing.faq, { question: "Чи можна вирівняти тон шкіри лише домашнім доглядом?", answer: "Це залежить від причини нерівномірності. Фотозахист та відповідний догляд можуть бути частиною плану, але стійкі плями, почервоніння чи постакне варто оцінити зі спеціалістом перед вибором процедур." }],
        related: addQueryLinks(landing, [
          { label: "Діагностика шкіри обличчя", href: "/cosmetology/hardware/skin-diagnostics/" },
          { label: "Лікування пігментації", href: "/dermatology/pigmentation-treatment/" },
          { label: "Консультація косметолога у Львові", href: "/cosmetology/" },
        ]),
      };
    default:
      return landing;
  }
}

// Query opportunities observed in December: keep existing canonical routes and medical copy.
function applyDecemberOpportunities(landing: SeoLanding): SeoLanding {
  switch (landing.path) {
    case "/cosmetology/injection/biorevitalization/":
      return {
        ...landing,
        title: "Біоревіталізація у Львові — ціни та консультація | RESET Clinic",
        description: "Біоревіталізація обличчя у Львові: консультація косметолога, підбір препарату за показаннями, актуальні ціни та запис у RESET Clinic.",
        intro: "Біоревіталізація у Львові в RESET Clinic починається з оцінки стану шкіри. Лікар визначає, чи доцільна ін’єкційна процедура, підбирає препарат і протокол та пояснює можливі реакції й відновлення.",
        sections: landing.sections.map((section) => {
          if (section.title === "Препарат підбирається під задачу") return { ...section, title: "Препарати для біоревіталізації: як обирає лікар" };
          if (section.title === "Курс не визначається автоматично") return { ...section, title: "Скільки процедур біоревіталізації потрібно" };
          return section;
        }),
        faq: [...landing.faq, { question: "Від чого залежить ціна біоревіталізації у Львові?", answer: "Вартість залежить від обраного препарату, зони та обсягу процедури. Актуальні ціни наведені у прайсі RESET Clinic; індивідуальний план визначає лікар." }],
        related: addQueryLinks(landing, [
          { label: "Ін’єкційна косметологія", href: "/cosmetology/injection/" },
          { label: "Консультація косметолога у Львові", href: "/cosmetology/" },
          { label: "Мезотерапія", href: "/cosmetology/injection/mesotherapy/" },
          { label: "Ціни на біоревіталізацію", href: "/price/" },
        ]),
      };
    case "/skin-problems/uneven-skin-tone/":
      return {
        ...landing,
        h1: "Нерівний тон шкіри обличчя",
        intro: "Нерівний тон шкіри обличчя може проявлятися пігментними плямами, почервонінням, слідами постакне або тьмяністю. Щоб підібрати догляд чи професійну корекцію, важливо визначити причину зміни кольору шкіри.",
        related: addQueryLinks(landing, [
          { label: "Нерівний рельєф шкіри: причини та корекція", href: "/skin-problems/uneven-skin-texture/" },
          { label: "Сліди постакне", href: "/skin-problems/post-acne/" },
        ]),
      };
    case "/skin-problems/uneven-skin-texture/":
      return {
        ...landing,
        title: "Нерівний рельєф шкіри — причини та як вирівняти | RESET Clinic",
        description: "Нерівний рельєф шкіри обличчя: розширені пори, комедони та рубці постакне. Як визначити причину і підібрати корекцію в RESET Clinic у Львові.",
        h1: "Нерівний рельєф шкіри обличчя",
        intro: "Нерівний рельєф шкіри обличчя — це зміни її текстури: помітні пори, комедони, поверхнева нерівність або рубці після акне. На відміну від нерівного тону, тут йдеться насамперед про структуру поверхні шкіри. Підхід до корекції залежить від причини.",
        sections: landing.sections.map((section) => {
          if (section.title === "Що може створювати нерівний рельєф") return { ...section, title: "Причини нерівного рельєфу шкіри" };
          if (section.title === "Як обирається метод") return { ...section, title: "Як вирівняти рельєф шкіри: вибір методу" };
          return section;
        }),
        faq: [...landing.faq, { question: "Чим нерівний рельєф відрізняється від нерівного тону шкіри?", answer: "Рельєф описує текстуру та структуру поверхні, а тон — її колір. Ці зміни можуть поєднуватися, тому метод корекції обирають після оцінки шкіри." }],
        related: addQueryLinks(landing, [
          { label: "Нерівний тон шкіри", href: "/skin-problems/uneven-skin-tone/" },
          { label: "Діагностика стану шкіри", href: "/cosmetology/hardware/skin-diagnostics/" },
          { label: "Консультація косметолога", href: "/cosmetology/" },
        ]),
      };
    default:
      return landing;
  }
}

function applyCtrPriorities(landing: SeoLanding): SeoLanding {
  const titles: Record<string, string> = {
    "/cosmetology/": "Косметолог у Львові — ціни на послуги косметолога | RESET Clinic",
    "/cosmetology/injection/": "Ін’єкційна косметологія у Львові — ціни на процедури | RESET Clinic",
    "/cosmetology/hardware/": "Апаратна косметологія у Львові — процедури та ціни | RESET Clinic",
  };
  const links: Record<string, RelatedItem[]> = {
    "/cosmetology/": [
      { label: "Колагеностимуляція у Львові", href: "/cosmetology/injection/collagen-stimulation/" },
    ],
    "/cosmetology/injection/": [
      { label: "Колагеностимуляція: Radiesse та полімолочна кислота ZQ-II", href: "/cosmetology/injection/collagen-stimulation/" },
      { label: "Апаратна косметологія", href: "/cosmetology/hardware/" },
    ],
    "/cosmetology/hardware/": [
      { label: "Ін’єкційна косметологія", href: "/cosmetology/injection/" },
    ],
    "/cosmetology/injection/collagen-stimulation/": [
      { label: "Ін’єкційна косметологія у Львові", href: "/cosmetology/injection/" },
      { label: "Ціни на косметологію", href: "/price/" },
    ],
    "/dermatology/": [
      { label: "Консультація дерматолога у Львові", href: "/dermatology/dermatologist-lviv/" },
      { label: "Лікування акне у Львові", href: "/dermatology/acne-treatment/" },
      { label: "Дерматоскопія у Львові", href: "/dermatology/dermoscopy/" },
    ],
  };
  const title = titles[landing.path];
  const related = links[landing.path];
  return title || related ? {
    ...landing,
    title: title ?? landing.title,
    related: related ? addQueryLinks(landing, related) : landing.related,
  } : landing;
}

const NORMALIZED_WAVE2_LANDINGS = SEO_WAVE2_LANDINGS.map(normalizeWave2Landing);

const RAW_SEO_LANDINGS = [
  ...SEO_LANDINGS,
  ...SECONDARY_SEO_LANDINGS,
  ...NORMALIZED_WAVE2_LANDINGS,
  ...SEO_WAVE3_LANDINGS,
  ...SEO_WAVE4_LANDINGS,
  ...SEO_WAVE5_LANDINGS,
];

export const ALL_SEO_LANDINGS = dedupeByPath(RAW_SEO_LANDINGS)
  .filter((landing) => !isRetiredSeoPath(landing.path))
  .map(enhanceStructuralLinks)
  .map(applyMarketingCopy)
  .map(applyExtraMarketingCopy)
  .map(applyPrioritySeoEnhancements)
  .map(sanitizeSeoLandingPublicCopy)
  .map(applyFinalSeoCopyPolish)
  .map(applyNewPageConversionCopy)
  .map(applyDecemberQuerySeo)
  .map(applyDecemberOpportunities)
  .map(applyCtrPriorities)
  .map(normalizeHeadingTypography)
  .map(stripRetiredInternalLinks);

export function resolveSeoLanding(path: string) {
  const normalized = normalizeSeoPath(path);
  return ALL_SEO_LANDINGS.find((item) => item.path === normalized);
}
