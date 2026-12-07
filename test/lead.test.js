import assert from "node:assert/strict";
import test from "node:test";
import { site } from "../site.config.js";
import { normalizePhone, validateLead, validateStep } from "../src/lead-schema.js";

const today = "2026-12-07";

function valid(overrides = {}) {
  return {
    intent: "quote",
    eventType: "Конференция или форум",
    placeType: "Площадка заказчика",
    placeDetail: "Москва, зал на 200 мест",
    date: "2026-12-20",
    dateFlexible: false,
    duration: "4–8 часов",
    cameras: "2–3 камеры",
    platforms: ["YouTube", "VK Видео"],
    name: "Анна",
    phone: "+7 (926) 335-39-35",
    email: "anna@example.com",
    comment: "Нужен запасной канал",
    consent: true,
    website: "",
    ...overrides,
  };
}

test("бренд и домен заданы в одном конфиге", () => {
  assert.equal(site.brand, "Vecher Production");
  assert.equal(site.brandRu, "Вечер Продакшн");
  assert.equal(site.siteUrl, "https://vecherproduction.ru");
  assert.equal(site.descriptor, "трансляции · съёмка · студия");
});

test("телефон приводится к международному виду", () => {
  assert.equal(normalizePhone("+7 (926) 335-39-35"), "+79263353935");
  assert.equal(normalizePhone("8 926 335 39 35"), "+79263353935");
  assert.equal(normalizePhone("9263353935"), "+79263353935");
  assert.equal(normalizePhone("+44 20 7946 0958"), "+442079460958");
  assert.equal(normalizePhone("123"), null);
});

test("полная заявка проходит проверку", () => {
  const result = validateLead(valid(), { today });
  assert.equal(result.ok, true);
  assert.equal(result.lead.phone, "+79263353935");
  assert.equal(result.lead.intent, "quote");
});

test("пустая почта допустима, битая — нет", () => {
  assert.equal(validateLead(valid({ email: "" }), { today }).ok, true);
  assert.equal(validateLead(valid({ email: "нет" }), { today }).ok, false);
});

test("без согласия, площадки и с прошедшей датой заявка не уходит", () => {
  const result = validateLead(
    valid({ consent: false, platforms: [], date: "2020-01-01" }),
    { today },
  );
  assert.equal(result.ok, false);
  assert.ok(result.errors.consent);
  assert.ok(result.errors.platforms);
  assert.ok(result.errors.date);
});

test("дата может быть не назначена", () => {
  const result = validateLead(valid({ date: "", dateFlexible: true }), { today });
  assert.equal(result.ok, true);
});

test("первый шаг не требует телефона", () => {
  const result = validateStep(0, valid({ phone: "" }), { today });
  assert.equal(result.ok, true);
  const blocked = validateStep(0, valid({ eventType: "" }), { today });
  assert.equal(blocked.ok, false);
  assert.ok(blocked.errors.eventType);
});

test("скрытое поле останавливает заявку", () => {
  const result = validateLead(valid({ website: "http://spam.test" }), { today });
  assert.equal(result.ok, false);
  assert.ok(result.errors.website);
});

test("неизвестный intent становится расчётом", () => {
  const result = validateLead(valid({ intent: "hack" }), { today });
  assert.equal(result.lead.intent, "quote");
});
