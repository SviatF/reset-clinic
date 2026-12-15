import LegacyBookingEnhancer from "./LegacyBookingEnhancer";
import GiftCardCarousel from "./GiftCardCarousel";
import { insertGiftCardCarousel } from "../lib/gift-card-carousel";
import LegacyEnhancer from "./LegacyEnhancer";
import LegacyRouteFixes from "./LegacyRouteFixes";
import { linkLegacyMoneyPageServices } from "../lib/legacy-internal-links";

export type LegacyPageData = {
  title: string;
  bodyClass: string;
  stylesheets: string[];
  inlineStyles: string[];
  html: string;
};

export type MobilePageData = {
  bodyClass: string;
  html: string;
  referenceHeight: number;
};

const HOME_CATEGORY_LINKS: Record<string, string> = {
  "Дерматологія": "/dermatology/",
  "Доглядова косметологія": "/cosmetology/",
  "Ін’єкційна косметологія": "/cosmetology/injection/",
  "Апаратна косметологія": "/cosmetology/hardware/",
  "Трихологія": "/dermatology/trichologist-lviv/",
  "Сімейна медицина та нутриціологія": "/nutrition/",
};

const MOBILE_ASSET_REWRITES: Record<string, Array<[string, string]>> = {
  "/about/": [
    [
      "/wp-content/uploads/2026/08/IMG_9170-scaled.jpg",
      "/assets/desktop-3febdea9eeb32b25099c039d28f1c2a2fd197d0f.jpg",
    ],
  ],
};

function plainHeadingText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function linkHomepageCategoryHeadings(html: string, route: string) {
  if (route !== "/") return html;

  return html.replace(
    /<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (full, tag: string, attrs: string, inner: string) => {
      const href = HOME_CATEGORY_LINKS[plainHeadingText(inner)];
      if (!href || /<a\b/i.test(inner)) return full;
      return `<${tag}${attrs}><a class="reset-home-category-link" href="${href}">${inner}</a></${tag}>`;
    },
  );
}

function fixHomepageCopy(html: string, route: string) {
  if (route !== "/") return html;
  return html.replace(/медична\s+експертиза/gi, (match) =>
    match[0] === match[0]?.toUpperCase() ? "МЕДИЧНА ЕКСПЕРТНІСТЬ" : "медична експертність",
  );
}

function repairMobileAssets(html: string, route: string) {
  return (MOBILE_ASSET_REWRITES[route] ?? []).reduce(
    (result, [from, to]) => result.split(from).join(to),
    html,
  );
}

function stripLegacyAgencyBranding(html: string) {
  return html
    .replace(
      /<a\b[^>]*>\s*<img\b[^>]*desktop-753a672ef96753a806c9c12d76d5bfe8077a44e6\.svg[^>]*>\s*<\/a>/gi,
      "",
    )
    .replace(
      /<img\b[^>]*desktop-753a672ef96753a806c9c12d76d5bfe8077a44e6\.svg[^>]*>/gi,
      "",
    )
    .replace(/розробка(?:\s|&nbsp;)+сайту/gi, "");
}

function stripRetiredWeightLossContent(html: string, route: string) {
  if (route !== "/price/") return html;

  return html
    .replace(
      /<h2\b[^>]*>\s*Ін(?:ʼ|’|')єкційна\s+терапія\s+контролю\s+ваги\s*<\/h2>/gi,
      "",
    )
    .replace(
      /<div\s+class=["'][^"']*\bprice-row\b[^"']*["'][^>]*>\s*<div\s+class=["'][^"']*\bservice-name\b[^"']*["'][^>]*>\s*Biopatid\b[\s\S]*?<\/div>\s*<div\s+class=["'][^"']*\bservice-price\b[^"']*["'][^>]*>[\s\S]*?<\/div>\s*<\/div>/gi,
      "",
    )
    .replace(
      /<div\s+class=["'][^"']*\bprice-table\b[^"']*["'][^>]*>\s*<\/div>/gi,
      "",
    );
}

function optimizePriceCopy(html: string, route: string) {
  if (route !== "/price/") return html;
  const groups: Record<string, string> = {
    "Дерматолог": "Консультації лікарів — ціни",
    "Ботулінотерапія (жінки)": "Ін’єкційна косметологія — ціни",
    "Aquapure": "Апаратна косметологія — ціни",
    "Глибоке очищення та чистки шкіри": "Доглядова косметологія — ціни",
  };
  return html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (full, attrs: string, inner: string) => {
    const heading = plainHeadingText(inner);
    if (heading === "Прайс-лист") return `<h1${attrs}>Ціни на послуги RESET Clinic у Львові</h1><p>Ознайомтеся з актуальною вартістю консультацій лікарів, косметологічних процедур, діагностики та професійного догляду в RESET Clinic.</p>`;
    if (heading === "Залишити заявку") return `<h2${attrs}>Від чого залежить вартість косметологічних процедур?</h2><p>Вартість визначається відповідно до обраної послуги, препарату, зони проведення та обсягу процедури.</p><p>Індивідуальний план процедур формується після консультації спеціаліста.</p><h2${attrs}>Записатися до косметолога у Львові</h2><p>Для уточнення вартості послуг та запису на консультацію зверніться до адміністратора RESET Clinic.</p><p>Львів, вул. Кульпарківська, 93/2. <a href="tel:+380932828888">+380 93 282 88 88</a>.</p><p><a href="/booking/">Записатися на консультацію</a></p>${full}`;
    const group = groups[heading];
    if (group) {
      const link = heading === "Ботулінотерапія (жінки)" ? "/cosmetology/injection/" : heading === "Aquapure" ? "/cosmetology/hardware/" : heading === "Глибоке очищення та чистки шкіри" ? "/cosmetology/" : null;
      return `<h2${attrs}>${link ? `<a class="reset-seo-service-link" href="${link}">${group}</a>` : group}</h2><h3${attrs}>${inner}</h3>`;
    }
    return full;
  });
}

const markup = "<section class=\"reset-pts-partnership\" aria-label=\"Цифровий розвиток клініки\"><div class=\"reset-pts-partnership-inner\"><h2>Цифровий розвиток клініки</h2><div class=\"reset-pts-partnership-row\"><span class=\"reset-pts-partnership-mark\" aria-hidden=\"true\"><img src=\"/partners/pts-mark.svg\" alt=\"\" width=\"34\" height=\"22\" loading=\"lazy\" decoding=\"async\"></span><p>Розробку нинішнього сайту RESET Clinic та performance-маркетинг реалізовано у співпраці з командою <a href=\"https://pts-cooperation.com/?utm_source=resetclinic&amp;utm_medium=referral&amp;utm_campaign=client_partners&amp;utm_content=about_page\" rel=\"nofollow\">PTS Cooperation</a>. Цифрове партнерство спрямоване на доступність інформації про послуги клініки та розвиток онлайн-каналів звернення пацієнтів.</p></div></div></section>";

function insert(html: string, route: string){if(route!=="/about/")return html;const footer='<div data-elementor-type="footer"';if(html.split(footer).length!==2||html.includes('class="reset-pts-partnership"'))return html;return html.replace(footer,markup+footer)}

export default function LegacyPage({
  data,
  mobile,
  route,
}: {
  data: LegacyPageData;
  mobile?: MobilePageData;
  route: string;
}) {
  const desktopHtml = optimizePriceCopy(linkLegacyMoneyPageServices(
    stripRetiredWeightLossContent(
      stripLegacyAgencyBranding(
        fixHomepageCopy(linkHomepageCategoryHeadings(data.html, route), route),
      ),
      route,
    ),
    route,
  ), route);
  const mobileHtml = mobile
    ? optimizePriceCopy(linkLegacyMoneyPageServices(
        stripRetiredWeightLossContent(
          stripLegacyAgencyBranding(
            fixHomepageCopy(
              repairMobileAssets(linkHomepageCategoryHeadings(mobile.html, route), route),
              route,
            ),
          ),
          route,
        ),
        route,
      ), route)
    : undefined;

  return (
    <>
      {data.stylesheets.map((href, index) => (
        <link
          key={index}
          rel="stylesheet"
          href={href}
          precedence="legacy"
          data-reset-legacy-stylesheet="true"
        />
      ))}
      {data.inlineStyles.map((css, index) => (
        <style key={index} dangerouslySetInnerHTML={{ __html: css }} />
      ))}

      <style>{`
        .legacy-page footer .legacy-live-booking,
        .legacy-page [data-elementor-type="footer"] .legacy-live-booking,
        .legacy-page .elementor-location-footer .legacy-live-booking,
        .legacy-page [class*="footer"] .legacy-live-booking {
          display: none !important;
        }
        .legacy-page img[src*="desktop-753a672ef96753a806c9c12d76d5bfe8077a44e6.svg"] {
          display: none !important;
        }
        .legacy-page .reset-seo-service-link {
          color: inherit !important;
          font: inherit !important;
          letter-spacing: inherit !important;
          text-decoration: none !important;
        }
        .legacy-page .reset-seo-service-link:hover,
        .legacy-page .reset-seo-service-link:focus-visible {
          text-decoration: underline !important;
          text-underline-offset: 0.16em;
        }
      `}</style>

      {route === "/about/" ? (
        <>
          <style>{".legacy-page .reset-pts-partnership{padding:24px clamp(18px,5vw,64px) 40px;background:#f5f4ed;color:#29201b;font-family:Manrope,Arial,sans-serif;box-sizing:border-box}\n.legacy-page .reset-pts-partnership-inner{width:100%;max-width:1180px;margin:0 auto;border-top:1px solid #d8d3c8;padding-top:24px}\n.legacy-page .reset-pts-partnership h2{font-family:inherit;font-size:11px;font-weight:600;line-height:1.5;letter-spacing:.12em;text-transform:uppercase;color:#62584f;margin:0 0 14px}\n.legacy-page .reset-pts-partnership-row{display:flex;align-items:flex-start;gap:14px}\n.legacy-page .reset-pts-partnership-mark{width:48px;height:44px;flex:0 0 48px;display:grid;place-items:center;border:1px solid #d8d3c8;border-radius:9px;background:#fbfaf7}\n.legacy-page .reset-pts-partnership-mark img{width:34px;height:22px;object-fit:contain;display:block}\n.legacy-page .reset-pts-partnership p{min-width:0;max-width:780px;margin:0;color:#51483e;font-size:14px;line-height:1.65}\n.legacy-page .reset-pts-partnership a{color:#29201b;text-decoration:underline;text-underline-offset:3px;font-weight:700;white-space:nowrap}\n.legacy-page .reset-pts-partnership a:focus-visible{outline:2px solid #29201b;outline-offset:3px}\n@media(max-width:767px){.legacy-page .reset-pts-partnership{padding-bottom:28px}.legacy-page .reset-pts-partnership-row{gap:12px}}"}</style>
          <noscript><style>{".legacy-page.legacy-styles-pending{visibility:visible!important}"}</style></noscript>
        </>
      ) : null}

      {route === "/price/" ? (
        <style>{`
          .legacy-page [data-id="9e3b686"],
          .legacy-page [data-id="48976d6"] {
            display: none !important;
            height: 0 !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: hidden !important;
          }
        `}</style>
      ) : null}

      {route === "/" ? (
        <style>{`
          @media (max-width: 767px) {
            .legacy-mobile .elementor-element-153f2e1,
            .legacy-mobile [data-id="153f2e1"] {
              display: none !important;
              height: 0 !important;
              min-height: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
              overflow: hidden !important;
            }
          }
        `}</style>
      ) : null}

      <div
        className={`legacy-page legacy-styles-pending legacy-desktop ${data.bodyClass}`}
        dangerouslySetInnerHTML={{ __html: insert(insertGiftCardCarousel(desktopHtml, route), route) }}
      />

      {mobile && mobileHtml ? (
        <div
          className={`legacy-page legacy-styles-pending legacy-mobile ${mobile.bodyClass}`}
          dangerouslySetInnerHTML={{ __html: insert(insertGiftCardCarousel(mobileHtml, route), route) }}
        />
      ) : null}

      <div
        id="reset-menu-overlay"
        className="reset-menu-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Головне меню"
        aria-hidden="true"
      >
        <button id="reset-menu-close" className="reset-menu-close" aria-label="Закрити меню">
          ×
        </button>
        <nav className="reset-menu-card" aria-label="Навігація сайту">
          <a href="/">Головна</a>
          <a href="/about/">Про клініку</a>
          <a href="/services/">Послуги</a>
          <a href="/dermatology/">Дерматологія</a>
          <a href="/cosmetology/">Косметологія</a>
          <a href="/skin-problems/">Проблеми шкіри</a>
          <a href="/nutrition/">Нутриціологія</a>
          <a href="/doctors/">Лікарі</a>
          <a href="/price/">Прайс</a>
          <a href="/blog/">Блог</a>
          <a href="/contacts/">Контакти</a>
          <a className="reset-menu-book" href="/booking/">
            Записатись на прийом
          </a>
        </nav>
      </div>

      {route === "/" ? <GiftCardCarousel /> : null}
      <LegacyRouteFixes route={route} />
      <LegacyEnhancer bodyClass={data.bodyClass} />
      <LegacyBookingEnhancer bodyClass={data.bodyClass} />
    </>
  );
}
