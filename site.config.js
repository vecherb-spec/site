/**
 * Единственное место с брендом, доменом и публичными контактами.
 * После правки выполните npm run build: токены попадут в HTML, sitemap и Open Graph.
 * Контакты ниже — опубликованные контакты партнёра MediaLive. Отдельную почту
 * Vecher Production не выдумываем, пока её нет.
 */
export const site = {
  brand: "Vecher Production",
  brandRu: "Вечер Продакшн",
  descriptor: "трансляции · съёмка · студия",
  siteUrl: "https://vecherproduction.ru",
  description:
    "Вечер Продакшн (Vecher Production) — прямые трансляции мероприятий, многокамерные эфиры, вебинары и гибрид, съёмка и монтаж, студия для эфиров и подкастов.",
  leadEndpoint: "/api/lead.php",
  partner: {
    name: "MediaLive",
    url: "https://medialive.tech",
  },
  phoneDisplay: "+7 (926) 335-39-35",
  phoneE164: "+79263353935",
  email: "info@medialive.ru",
  telegramHandle: "@medialiveled",
  telegramUrl: "https://t.me/medialiveled",
  address: "ул. Свободы, 22с1, Москва",
  mapUrl:
    "https://yandex.ru/maps/?text=" +
    encodeURIComponent("Москва, ул. Свободы, 22с1"),
};
