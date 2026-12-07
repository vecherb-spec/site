<?php
/**
 * Заглушка приёма заявки Vecher Production.
 *
 * Принимает POST JSON (форма сайта) и обычный POST.
 * Проверяет поля, пишет заявку в error_log PHP и отвечает успехом.
 * Письмо и CRM сами не подключаются: замените блок «ДОСТАВКА».
 *
 * LEAD_STUB = true означает, что заявка никуда, кроме журнала PHP, не уходит.
 * Пока заглушка включена, сайт честно показывает успех только после записи в журнал.
 * Подключите доставку и поставьте LEAD_STUB в false, когда письмо или CRM реально уходят.
 */
declare(strict_types=1);

const LEAD_STUB = true;

const EVENT_TYPES = [
    'Конференция или форум', 'Корпоратив', 'Концерт или шоу', 'Спорт',
    'Богослужение', 'Презентация', 'Вебинар или гибрид', 'Подкаст в студии',
    'Съёмка и монтаж', 'Другое',
];
const PLACE_TYPES = ['Площадка заказчика', 'Студия', 'Только онлайн', 'Пока не известно'];
const DURATIONS = ['До 2 часов', '2–4 часа', '4–8 часов', 'Целый день или дольше', 'Пока не известно'];
const CAMERAS = ['1 камера', '2–3 камеры', '4–6 камер', 'Больше 6', 'Нужна рекомендация'];
const PLATFORMS = [
    'YouTube', 'VK Видео', 'RuTube', 'Telegram', 'Сайт заказчика',
    'Закрытая платформа', 'Zoom', 'Microsoft Teams',
    'Другая вебинарная платформа', 'Только запись, без эфира',
];

function u_len(string $value): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($value);
    }
    return preg_match_all('/./u', $value) ?: 0;
}

function u_cut(string $value, int $max): string
{
    if (u_len($value) <= $max) {
        return $value;
    }
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max);
    }
    preg_match('/^.{0,' . $max . '}/u', $value, $match);
    return $match[0] ?? '';
}

header('X-Content-Type-Options: nosniff');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$asJson = str_contains($contentType, 'application/json')
    || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

if ($method !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'method']);
}

$raw = file_get_contents('php://input');
if ($raw !== false && strlen($raw) > 65536) {
    respond(413, ['ok' => false, 'error' => 'too_large']);
}

if (str_contains($contentType, 'application/json')) {
    $data = json_decode($raw ?: '', true);
    if (!is_array($data)) {
        respond(400, ['ok' => false, 'error' => 'invalid_json']);
    }
} else {
    $data = $_POST;
}

$text = static function (mixed $value, int $max): string {
    $clean = trim(preg_replace('/\s+/u', ' ', strip_tags((string) $value)) ?? '');
    $clean = u_cut($clean, $max);
    return $clean;
};

$comment = trim(strip_tags((string) ($data['comment'] ?? '')));
$comment = u_cut($comment, 2000);

$platforms = $data['platforms'] ?? [];
if (!is_array($platforms)) {
    $platforms = [$platforms];
}
$platforms = array_values(array_filter(array_map(
    static fn ($item) => $text($item, 80),
    $platforms
)));

$lead = [
    'brand' => $text($data['brand'] ?? 'Vecher Production', 80),
    'intent' => $text($data['intent'] ?? 'quote', 40),
    'eventType' => $text($data['eventType'] ?? '', 80),
    'placeType' => $text($data['placeType'] ?? '', 80),
    'placeDetail' => $text($data['placeDetail'] ?? '', 300),
    'date' => $text($data['date'] ?? '', 20),
    'dateFlexible' => filter_var($data['dateFlexible'] ?? false, FILTER_VALIDATE_BOOLEAN)
        || ($data['dateFlexible'] ?? '') === '1',
    'duration' => $text($data['duration'] ?? '', 80),
    'cameras' => $text($data['cameras'] ?? '', 80),
    'platforms' => $platforms,
    'name' => $text($data['name'] ?? '', 120),
    'phone' => $text($data['phone'] ?? '', 32),
    'email' => $text($data['email'] ?? '', 160),
    'comment' => $comment,
    'consent' => filter_var($data['consent'] ?? false, FILTER_VALIDATE_BOOLEAN)
        || ($data['consent'] ?? '') === '1',
    'website' => $text($data['website'] ?? '', 200),
    'page' => $text($data['page'] ?? '', 300),
];

$errors = [];
if ($lead['website'] !== '') {
    $errors['website'] = 'Заявку не удалось проверить.';
}
if (!in_array($lead['eventType'], EVENT_TYPES, true)) {
    $errors['eventType'] = 'Выберите тип мероприятия.';
}
if (!in_array($lead['placeType'], PLACE_TYPES, true)) {
    $errors['placeType'] = 'Укажите, где проходит событие.';
}
if (!$lead['dateFlexible'] && $lead['date'] === '') {
    $errors['date'] = 'Укажите дату или отметьте, что она ещё не назначена.';
}
if (!in_array($lead['duration'], DURATIONS, true)) {
    $errors['duration'] = 'Укажите длительность.';
}
if (!in_array($lead['cameras'], CAMERAS, true)) {
    $errors['cameras'] = 'Выберите количество камер.';
}
if ($lead['platforms'] === [] || array_diff($lead['platforms'], PLATFORMS)) {
    $errors['platforms'] = 'Отметьте хотя бы одну площадку.';
}
if (u_len($lead['name']) < 2) {
    $errors['name'] = 'Как к вам обращаться?';
}
$digits = preg_replace('/\D/', '', $lead['phone']) ?? '';
if (strlen($digits) < 10 || strlen($digits) > 15) {
    $errors['phone'] = 'Укажите телефон, по которому можно перезвонить.';
}
if ($lead['email'] !== '' && !filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Похоже, в почте опечатка.';
}
if (!$lead['consent']) {
    $errors['consent'] = 'Нужно согласие на обработку персональных данных.';
}

if ($errors) {
    respond(422, ['ok' => false, 'error' => 'validation', 'fields' => $errors]);
}

unset($lead['website']);

// ДОСТАВКА. Сейчас заявка только попадает в журнал PHP.
// Подключите почту или CRM и выставьте LEAD_STUB = false.
if (LEAD_STUB) {
    error_log('vecher-lead ' . json_encode($lead, JSON_UNESCAPED_UNICODE));
}

respond(200, ['ok' => true, 'stub' => LEAD_STUB]);

function respond(int $status, array $payload): void
{
    global $asJson;
    http_response_code($status);
    if ($asJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $ok = !empty($payload['ok']);
    $title = $ok ? 'Заявка отправлена' : 'Заявку не удалось отправить';
    $text = $ok
        ? 'Мы ответим по телефону или почте, которые вы указали.'
        : 'Проверьте поля и отправьте форму ещё раз или позвоните +7 (926) 335-39-35.';
    echo '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'
        . htmlspecialchars($title, ENT_QUOTES, 'UTF-8')
        . '</title><body style="margin:0;background:#0b0a09;color:#f4f0e6;font-family:sans-serif"><main style="max-width:36rem;margin:0 auto;padding:4rem 1.25rem"><h1>'
        . htmlspecialchars($title, ENT_QUOTES, 'UTF-8')
        . '</h1><p>'
        . htmlspecialchars($text, ENT_QUOTES, 'UTF-8')
        . '</p><p><a style="color:#f4f0e6" href="/">На главную</a></p></main></body></html>';
    exit;
}
