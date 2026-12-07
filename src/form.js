import { site } from "../site.config.js";
import {
  cameraOptions,
  durations,
  eventTypes,
  intentLabel,
  placeTypes,
  platforms,
  stepIndexForField,
  steps,
  validateLead,
  validateStep,
} from "./lead-schema.js";

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function choiceList(name, options, type) {
  return options
    .map(
      (option) => `<label class="choice">
        <input type="${type}" name="${esc(name)}" value="${esc(option)}">
        <span>${esc(option)}</span>
      </label>`,
    )
    .join("");
}

function fieldError(name) {
  return `<p class="field-error" data-error-for="${esc(name)}" hidden></p>`;
}

export function initForm() {
  const form = document.querySelector("#lead-form");
  const root = document.querySelector("#quiz-root");
  const success = document.querySelector("#form-success");
  if (!form || !root || !success) return;

  root.innerHTML = `
    <div class="quiz__top">
      <p class="quiz__intent" id="intent-label">${esc(intentLabel.quote)}</p>
      <p class="quiz__count" id="step-label" aria-live="polite">Шаг 1 из ${steps.length}</p>
      <div class="progress" id="progress" aria-hidden="true">
        ${steps.map(() => "<span></span>").join("")}
      </div>
    </div>
    <div class="step is-current" data-step="0">
      <h3 tabindex="-1">${esc(steps[0].title)}</h3>
      <p class="hint">${esc(steps[0].hint)}</p>
      <div class="choices">${choiceList("eventType", eventTypes, "radio")}</div>
      ${fieldError("eventType")}
    </div>
    <div class="step" data-step="1" hidden>
      <h3 tabindex="-1">${esc(steps[1].title)}</h3>
      <p class="hint">${esc(steps[1].hint)}</p>
      <div class="choices">${choiceList("placeType", placeTypes, "radio")}</div>
      ${fieldError("placeType")}
      <label class="field">
        <span>Площадка или город, если уже известны</span>
        <input name="placeDetail" maxlength="300" autocomplete="off">
      </label>
      ${fieldError("placeDetail")}
    </div>
    <div class="step" data-step="2" hidden>
      <h3 tabindex="-1">${esc(steps[2].title)}</h3>
      <p class="hint">${esc(steps[2].hint)}</p>
      <label class="field">
        <span>Дата</span>
        <input name="date" type="date">
      </label>
      <label class="check">
        <input name="dateFlexible" type="checkbox" value="1">
        <span>Дата ещё не назначена</span>
      </label>
      ${fieldError("date")}
      <p class="field-label">Длительность</p>
      <div class="choices">${choiceList("duration", durations, "radio")}</div>
      ${fieldError("duration")}
    </div>
    <div class="step" data-step="3" hidden>
      <h3 tabindex="-1">${esc(steps[3].title)}</h3>
      <p class="hint">${esc(steps[3].hint)}</p>
      <div class="choices">${choiceList("cameras", cameraOptions, "radio")}</div>
      ${fieldError("cameras")}
    </div>
    <div class="step" data-step="4" hidden>
      <h3 tabindex="-1">${esc(steps[4].title)}</h3>
      <p class="hint">${esc(steps[4].hint)}</p>
      <div class="choices">${choiceList("platforms", platforms, "checkbox")}</div>
      ${fieldError("platforms")}
    </div>
    <div class="step" data-step="5" hidden>
      <h3 tabindex="-1">${esc(steps[5].title)}</h3>
      <p class="hint">${esc(steps[5].hint)}</p>
      <div class="fields">
        <label class="field">
          <span>Имя</span>
          <input name="name" autocomplete="name" maxlength="120">
          ${fieldError("name")}
        </label>
        <label class="field">
          <span>Телефон</span>
          <input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="32">
          ${fieldError("phone")}
        </label>
        <label class="field">
          <span>Почта, если нужно прислать КП письмом</span>
          <input name="email" type="email" autocomplete="email" maxlength="160">
          ${fieldError("email")}
        </label>
        <label class="field">
          <span>Комментарий</span>
          <textarea name="comment" rows="4" maxlength="2000"></textarea>
          ${fieldError("comment")}
        </label>
      </div>
      <label class="check">
        <input name="consent" type="checkbox" value="1">
        <span>Соглашаюсь на обработку персональных данных</span>
      </label>
      <a class="policy-link" href="/privacy.html">Политика обработки</a>
      ${fieldError("consent")}
      <div class="hp" aria-hidden="true">
        <label>Сайт<input name="website" tabindex="-1" autocomplete="off"></label>
      </div>
    </div>
    <p class="form-banner" id="form-banner" hidden></p>
    <div class="quiz__nav">
      <button class="btn btn--ghost" type="button" id="quiz-back" hidden>Назад</button>
      <button class="btn btn--solid" type="button" id="quiz-next">Дальше</button>
      <button class="btn btn--solid" type="submit" id="quiz-send" hidden>Отправить заявку</button>
    </div>
    <input type="hidden" name="intent" value="quote">
  `;

  const stepsEls = [...root.querySelectorAll(".step")];
  const back = root.querySelector("#quiz-back");
  const next = root.querySelector("#quiz-next");
  const send = root.querySelector("#quiz-send");
  const banner = root.querySelector("#form-banner");
  const count = root.querySelector("#step-label");
  const intentNode = root.querySelector("#intent-label");
  const progress = [...root.querySelectorAll("#progress span")];
  const dateInput = root.querySelector('input[name="date"]');
  const flexInput = root.querySelector('input[name="dateFlexible"]');
  let index = 0;

  function readLead() {
    const data = new FormData(form);
    return {
      intent: data.get("intent"),
      eventType: data.get("eventType"),
      placeType: data.get("placeType"),
      placeDetail: data.get("placeDetail"),
      date: data.get("date"),
      dateFlexible: data.get("dateFlexible") === "1",
      duration: data.get("duration"),
      cameras: data.get("cameras"),
      platforms: data.getAll("platforms"),
      name: data.get("name"),
      phone: data.get("phone"),
      email: data.get("email"),
      comment: data.get("comment"),
      consent: data.get("consent") === "1",
      website: data.get("website"),
    };
  }

  function showErrors(errors) {
    root.querySelectorAll("[data-error-for]").forEach((node) => {
      const message = errors[node.dataset.errorFor];
      node.hidden = !message;
      node.textContent = message || "";
    });
  }

  function showStep(nextIndex, focusTitle = false) {
    index = nextIndex;
    stepsEls.forEach((step, stepIndex) => {
      const current = stepIndex === index;
      step.hidden = !current;
      step.classList.toggle("is-current", current);
    });
    back.hidden = index === 0;
    next.hidden = index === steps.length - 1;
    send.hidden = index !== steps.length - 1;
    count.textContent = `Шаг ${index + 1} из ${steps.length}`;
    progress.forEach((bar, barIndex) => {
      bar.classList.toggle("is-on", barIndex <= index);
      bar.classList.toggle("is-now", barIndex === index);
    });
    banner.hidden = true;
    if (focusTitle) stepsEls[index].querySelector("h3")?.focus();
  }

  function check(name, value) {
    const input = root.querySelector(`input[name="${CSS.escape(name)}"][value="${CSS.escape(value)}"]`);
    if (input) input.checked = true;
  }

  flexInput.addEventListener("change", () => {
    dateInput.disabled = flexInput.checked;
    if (flexInput.checked) dateInput.value = "";
  });

  root.addEventListener("input", () => {
    if (!banner.hidden) banner.hidden = true;
  });

  back.addEventListener("click", () => showStep(Math.max(0, index - 1), true));
  next.addEventListener("click", () => {
    const result = validateStep(index, readLead());
    showErrors(result.errors);
    if (!result.ok) {
      banner.hidden = false;
      banner.textContent = "Проверьте поля на этом шаге.";
      return;
    }
    showErrors({});
    showStep(Math.min(steps.length - 1, index + 1), true);
  });

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-intent]");
    if (!trigger) return;
    const intent = trigger.dataset.intent;
    if (intent && intentLabel[intent]) {
      form.querySelector('input[name="intent"]').value = intent;
      intentNode.textContent = intentLabel[intent];
    }
    if (trigger.dataset.event) check("eventType", trigger.dataset.event);
    if (trigger.dataset.place) check("placeType", trigger.dataset.place);
    if (trigger.dataset.event || trigger.dataset.place) showStep(0);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const raw = readLead();
    if (raw.website) {
      banner.hidden = false;
      banner.textContent = "Заявку не удалось проверить.";
      return;
    }
    const result = validateLead(raw);
    if (!result.ok) {
      showErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      const target = stepIndexForField(first);
      if (target >= 0) showStep(target, true);
      showErrors(result.errors);
      banner.hidden = false;
      banner.textContent = "Остались поля, без которых заявку не отправить.";
      return;
    }

    const payload = {
      brand: site.brand,
      intent: result.lead.intent,
      eventType: result.lead.eventType,
      placeType: result.lead.placeType,
      placeDetail: result.lead.placeDetail,
      date: result.lead.dateFlexible ? "" : result.lead.date,
      dateFlexible: result.lead.dateFlexible,
      duration: result.lead.duration,
      cameras: result.lead.cameras,
      platforms: result.lead.platforms,
      name: result.lead.name,
      phone: result.lead.phone,
      email: result.lead.email,
      comment: result.lead.comment,
      consent: true,
      page: window.location.href,
      submittedAt: new Date().toISOString(),
    };

    send.disabled = true;
    send.textContent = "Отправляем…";
    banner.hidden = true;

    try {
      const response = await fetch(site.leadEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || data.ok !== true) {
        if (data?.fields) {
          showErrors(data.fields);
          const target = stepIndexForField(Object.keys(data.fields)[0]);
          if (target >= 0) showStep(target, true);
          showErrors(data.fields);
        }
        throw new Error(`lead ${response.status}`);
      }
      form.hidden = true;
      success.hidden = false;
      success.focus({ preventScroll: true });
      success.scrollIntoView({ block: "center", behavior: "instant" });
    } catch (error) {
      console.error(error);
      banner.hidden = false;
      banner.textContent = `Не получилось отправить. Позвоните ${site.phoneDisplay} или напишите на ${site.email} — так заявка дойдёт.`;
      send.disabled = false;
      send.textContent = "Отправить заявку";
    }
  });

  showStep(0);

  success.querySelector("#form-again")?.addEventListener("click", () => {
    form.reset();
    form.querySelector('input[name="intent"]').value = "quote";
    intentNode.textContent = intentLabel.quote;
    dateInput.disabled = false;
    showErrors({});
    showStep(0);
    success.hidden = true;
    form.hidden = false;
    send.disabled = false;
    send.textContent = "Отправить заявку";
  });
}
