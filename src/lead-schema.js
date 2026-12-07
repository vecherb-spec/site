export const eventTypes = [
  "Конференция или форум",
  "Корпоратив",
  "Концерт или шоу",
  "Спорт",
  "Богослужение",
  "Презентация",
  "Вебинар или гибрид",
  "Подкаст в студии",
  "Съёмка и монтаж",
  "Другое",
];

export const placeTypes = [
  "Площадка заказчика",
  "Студия",
  "Только онлайн",
  "Пока не известно",
];

export const durations = [
  "До 2 часов",
  "2–4 часа",
  "4–8 часов",
  "Целый день или дольше",
  "Пока не известно",
];

export const cameraOptions = [
  "1 камера",
  "2–3 камеры",
  "4–6 камер",
  "Больше 6",
  "Нужна рекомендация",
];

export const platforms = [
  "YouTube",
  "VK Видео",
  "RuTube",
  "Telegram",
  "Сайт заказчика",
  "Закрытая платформа",
  "Zoom",
  "Microsoft Teams",
  "Другая вебинарная платформа",
  "Только запись, без эфира",
];

export const intentLabel = {
  quote: "Расчёт трансляции",
  proposal: "Запрос коммерческого предложения",
  studio: "Запрос студии",
};

const intents = new Set(Object.keys(intentLabel));

export const steps = [
  {
    id: "event",
    title: "Что транслируем?",
    hint: "Выберите ближайший формат. Редкая задача — это «Другое».",
    fields: ["eventType"],
  },
  {
    id: "place",
    title: "Где это будет?",
    hint: "Площадка, студия или только онлайн. Адрес можно добавить, если он уже известен.",
    fields: ["placeType", "placeDetail"],
  },
  {
    id: "when",
    title: "Когда и как долго?",
    hint: "Если дата ещё не назначена, отметьте это.",
    fields: ["date", "dateFlexible", "duration"],
  },
  {
    id: "cameras",
    title: "Сколько камер?",
    hint: "Если состав неясен, выберите рекомендацию — предложим его в КП.",
    fields: ["cameras"],
  },
  {
    id: "platforms",
    title: "Куда выводим эфир?",
    hint: "Можно отметить несколько площадок. «Только запись» — если прямой эфир не нужен.",
    fields: ["platforms"],
  },
  {
    id: "contact",
    title: "Как с вами связаться?",
    hint: "Ответим по телефону или почте. Почта нужна, только если удобно продублировать КП.",
    fields: ["name", "phone", "email", "comment", "consent", "website"],
  },
];

export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizePhone(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11 && (digits[0] === "7" || digits[0] === "8")) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 10) return `+7${digits}`;
  if (raw.startsWith("+") && digits.length >= 11 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

function asText(value) {
  return String(value ?? "").trim();
}

export function normalizeLead(input = {}) {
  const list = Array.isArray(input.platforms)
    ? input.platforms.map((item) => asText(item)).filter(Boolean)
    : [];
  let intent = asText(input.intent);
  if (!intents.has(intent)) intent = "quote";
  const flag = input.dateFlexible;
  const consent = input.consent;
  return {
    intent,
    eventType: asText(input.eventType),
    placeType: asText(input.placeType),
    placeDetail: asText(input.placeDetail),
    date: asText(input.date),
    dateFlexible: flag === true || flag === "1" || flag === "on",
    duration: asText(input.duration),
    cameras: asText(input.cameras),
    platforms: list,
    name: asText(input.name),
    phone: asText(input.phone),
    email: asText(input.email),
    comment: asText(input.comment),
    consent: consent === true || consent === "1" || consent === "on",
    website: asText(input.website),
  };
}

export function validateLead(input, ctx = {}) {
  const lead = normalizeLead(input);
  const errors = {};
  const today = ctx.today || todayISO();
  const phone = normalizePhone(lead.phone);

  if (lead.website) errors.website = "Заявку не удалось проверить.";
  if (!eventTypes.includes(lead.eventType)) errors.eventType = "Выберите тип мероприятия.";
  if (!placeTypes.includes(lead.placeType)) errors.placeType = "Укажите, где проходит событие.";
  if (lead.placeDetail.length > 300) errors.placeDetail = "Сократите описание площадки до 300 знаков.";

  if (!lead.dateFlexible && !lead.date) {
    errors.date = "Укажите дату или отметьте, что она ещё не назначена.";
  } else if (lead.date && !/^\d{4}-\d{2}-\d{2}$/.test(lead.date)) {
    errors.date = "Укажите дату в календаре.";
  } else if (lead.date && lead.date < today) {
    errors.date = "Эта дата уже прошла. Выберите другую или отметьте, что дата не назначена.";
  }

  if (!durations.includes(lead.duration)) errors.duration = "Укажите длительность.";
  if (!cameraOptions.includes(lead.cameras)) errors.cameras = "Выберите количество камер.";
  if (!lead.platforms.length) errors.platforms = "Отметьте хотя бы одну площадку.";
  else if (lead.platforms.some((item) => !platforms.includes(item))) {
    errors.platforms = "Выберите площадку из списка.";
  }

  if (lead.name.length < 2) errors.name = "Как к вам обращаться?";
  else if (lead.name.length > 120) errors.name = "Имя длиннее 120 знаков.";
  if (!phone) errors.phone = "Укажите телефон, по которому можно перезвонить.";
  if (lead.email && (lead.email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email))) {
    errors.email = "Похоже, в почте опечатка.";
  }
  if (lead.comment.length > 2000) errors.comment = "Комментарий длиннее 2000 знаков.";
  if (!lead.consent) errors.consent = "Нужно согласие на обработку персональных данных.";

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    lead: { ...lead, phone: phone || lead.phone },
  };
}

export function validateStep(index, input, ctx) {
  const result = validateLead(input, ctx);
  const fields = new Set(steps[index]?.fields || []);
  const errors = {};
  for (const [key, message] of Object.entries(result.errors)) {
    if (fields.has(key)) errors[key] = message;
  }
  return { ok: Object.keys(errors).length === 0, errors, lead: result.lead };
}

export function stepIndexForField(field) {
  return steps.findIndex((step) => step.fields.includes(field));
}
