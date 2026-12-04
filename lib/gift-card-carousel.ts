const photos = [
  [
    "IMG_5045.JPG",
    "Подарункова картка RESET Clinic та чорна подарункова коробка"
  ],
  [
    "IMG_5046.JPG",
    "Подарунковий сертифікат RESET Clinic у фірмовому пакуванні"
  ],
  [
    "IMG_5047.JPG",
    "Подарунковий набір RESET Clinic з фірмовим пакетом"
  ],
  [
    "IMG_5048.JPG",
    "Деталі подарункових карток RESET Clinic"
  ]
];

export function insertGiftCardCarousel(html: string, route: string) {
  if (route !== "/") return html;
  const slides = photos.map(([file, alt], index) =>
    `<div class="reset-gift-slide" role="group" aria-label="${index + 1} з ${photos.length}"><img src="/assets/gift-cards/${file}" alt="${alt}" loading="lazy" decoding="async"></div>`
  ).join("");
  const gallery = `
    <section class="reset-gift" data-reset-gift aria-label="Подарункові сертифікати RESET Clinic">
      <div class="reset-gift-inner">
        <div class="reset-gift-copy">
          <p class="reset-gift-eyebrow">RESET CLINIC / GIFT CARD</p>
          <h2>Подарункові<br>сертифікати</h2>
          <p>Подаруйте турботу та можливість обрати догляд у RESET Clinic.</p>
          <a class="reset-gift-cta" data-gift-cta href="#form">Дізнатися більше <span aria-hidden="true">↗</span></a>
        </div>
        <div class="reset-gift-gallery" role="group" aria-label="Фотографії сертифікатів">
          <div class="reset-gift-track" data-gift-track tabindex="0" aria-label="Гортайте фотографії">${slides}</div>
          <div class="reset-gift-nav">
            <span data-gift-count aria-live="polite">1 / 4</span>
            <div class="reset-gift-arrows">
              <button type="button" data-gift-prev aria-label="Попереднє фото" disabled>←</button>
              <button type="button" data-gift-next aria-label="Наступне фото">→</button>
            </div>
          </div>
        </div>
      </div>
    </section>`;
  return html.replace(/<div\b(?=[^>]*\bdata-elementor-type="footer")[^>]*>/, (footer) => gallery + footer);
}
