import type { Metadata } from "next";
import Link from "next/link";
import { PublicSiteHeader, PublicSiteFooter } from "../../../components/PublicSiteChrome";
import { SITE_URL, jsonLd } from "../../../lib/seo";
import styles from "./academy.module.css";

const academy = "https://academy-reset.org/";
const path = "/blog/reset-academy/";
const title = "RESET Academy — навчання фахівців естетичної медицини у Львові";
const description = "Освітній простір RESET Clinic: навчання косметологів, ін’єкційні та апаратні методики, доглядові протоколи. Дізнайтеся більше про програми RESET Academy.";
const cover = "/assets/academy/hero.jpg";

export const metadata: Metadata = {
  title, description, alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: SITE_URL + path, type: "website", locale: "uk_UA", siteName: "RESET Clinic", images: [{ url: cover, alt: "Практичне навчання RESET Academy" }] },
  twitter: { card: "summary_large_image", title, description, images: [cover] },
};

const benefits = [
  {title: "Експертність", text: "Досвід фахівців команди RESET Clinic", icon: 0},
  {title: "Практичне навчання", text: "Розбір клінічних випадків і практичних методик", icon: 1},
  {title: "Актуальні методики", text: "Сучасні протоколи та клінічні підходи", icon: 2},
  {title: "Професійний розвиток", text: "Програми для різного рівня підготовки", icon: 3},
];
const directions = [
  {title: "Ін’єкційні методики", photo: "/assets/academy/procedure.png", alt: "Ін’єкційна косметологія"},
  {title: "Апаратні технології", photo: "/assets/academy/apparatus.jpg", alt: "Апаратна косметологія"},
  {title: "Доглядові протоколи", photo: "/assets/academy/care.jpg", alt: "Доглядова косметологія"},
];
function Mark() { return <span className={styles.mark} aria-hidden="true" />; }
function Label() { return <div className={styles.label}><Mark/><span><b>RESET</b> ACADEMY</span></div>; }
function Arrow() { return <span aria-hidden="true">↗</span>; }
function BenefitIcon({index}:{index:number}) {
  return <svg viewBox="0 0 40 40" width="43" height="43" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {index===0 ? <><path d="M3 15 20 6l17 9-17 9L3 15Z"/><path d="M9 19v10c6 5 16 5 22 0V19M36 16v12"/></> :
    index===1 ? <><path d="m4 12 16-8 16 8-16 8-16-8Zm0 8 16 8 16-8M4 28l16 8 16-8"/></> :
    index===2 ? <><path d="m20 3 5 4 6 1 2 6 4 6-4 5-2 6-6 1-5 5-5-5-6-1-2-6-4-5 4-6 2-6 6-1 5-4Z"/><path d="m13 20 5 5 9-10"/></> :
    <><circle cx="20" cy="11" r="5"/><path d="M11 33v-6a9 9 0 0 1 18 0v6M3 31v-6a6 6 0 0 1 7-6m27 12v-6a6 6 0 0 0-7-6"/><circle cx="7" cy="13" r="3"/><circle cx="33" cy="13" r="3"/></>}
  </svg>;
}
export default function AcademyPage() {
  const breadcrumbs = {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{name:"Головна",url:SITE_URL+"/"},{name:"Блог",url:SITE_URL+"/blog/"},{name:"RESET Academy",url:SITE_URL+path}].map((item,i)=>({"@type":"ListItem",position:i+1,name:item.name,item:item.url}))};
  return <div className="seo-site reset-blog-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(breadcrumbs)}}/>
    <PublicSiteHeader />
    <main className={styles.page}>
      <div className={styles.shell}>
        <nav aria-label="Хлібні крихти" className={styles.crumbs}><Link href="/">Головна</Link><span>/</span><Link href="/blog/">Блог</Link><span>/</span><span aria-current="page">RESET Academy</span></nav>
        <section className={styles.hero} aria-labelledby="academy-title">
          <div className={styles.heroCopy}>
            <Label/>
            <h1 id="academy-title">RESET Academy —<br/> освітній простір для фахівців естетичної медицини</h1>
            <p>Освітній проєкт від команди RESET Clinic, який поєднує експертні знання, практичний досвід та сучасні підходи в естетичній медицині.</p>
            <a className={styles.primary} href={academy}>Перейти на сайт академії <Arrow/></a>
          </div>
          <div className={styles.heroArt}>
            <div className={styles.heroPhoto}><img src={cover} alt="Фахівці RESET Academy під час практичного навчання" fetchPriority="high" width="1206" height="2080"/></div>
            <div className={styles.heroArc} aria-hidden="true"/>
            <div className={styles.heroRibbon} aria-hidden="true"/>
            <div className={styles.photoBrand} aria-hidden="true">RESET<small>ACADEMY</small></div>
          </div>
        </section>
        <section className={styles.about} aria-labelledby="academy-about">
          <div className={styles.aboutPhoto}><img src="/assets/academy/procedure.png" alt="Практична робота з ін’єкційною методикою" loading="lazy" decoding="async"/></div>
          <div><h2 id="academy-about" className={styles.heading}><Mark/>Про академію</h2><p>RESET Academy — освітній напрям RESET Clinic, створений для професійного розвитку фахівців естетичної медицини. Ми ділимося практичним досвідом, сучасними методиками та знаннями, що ґрунтуються на доказовому підході й клінічній практиці.</p></div>
        </section>
        <section className={styles.benefits} aria-labelledby="academy-benefits">
          <h2 id="academy-benefits" className={styles.heading}><Mark/>Чому обирають RESET Academy</h2>
          <div className={styles.benefitGrid}>{benefits.map(b=><div className={styles.benefit} key={b.title}><BenefitIcon index={b.icon}/><h3>{b.title}</h3><p>{b.text}</p></div>)}</div>
        </section>
        <section className={styles.directions} aria-labelledby="academy-directions">
          <div className={styles.directionCopy}><h2 id="academy-directions" className={styles.heading}><Mark/>Напрями навчання</h2><p>Від базових знань до поглиблених практичних курсів. Обирайте серед програм з доглядової, ін’єкційної й апаратної косметології та інших напрямів академії.</p><a className={styles.secondary} href={academy}>Детальніше на сайті академії <Arrow/></a></div>
          <div className={styles.directionGrid}>{directions.map(d=><a href={academy} className={styles.directionCard} key={d.title} aria-label={d.title+" — перейти на сайт академії"}><div><img src={d.photo} alt={d.alt} loading="lazy" decoding="async"/></div><span>{d.title}<Arrow/></span></a>)}</div>
        </section>
        <section className={styles.banner} aria-label="Перейти на сайт RESET Academy">
          <div className={styles.bannerArt} aria-hidden="true"><i/><i/><i/></div>
          <div className={styles.bannerCopy}><Label/><h2>Дізнайтеся більше про програми та графік навчання на сайті академії</h2></div>
          <div className={styles.bannerAction}><a className={styles.primary} href={academy}>Перейти на academy-reset.org <Arrow/></a></div>
        </section>
      </div>
    </main>
    <PublicSiteFooter />
  </div>;
}
