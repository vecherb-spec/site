# Vecher Production

Сайт «Вечер Продакшн» (Vecher Production): онлайн-трансляции и видеопродакшн мероприятий. Статическая сборка для nginx.

Бренд, домен и контакты лежат в `site.config.js`. После правки нужна новая сборка.

## Сборка

```bash
npm install
npm test
npm run build
```

На сервер выкладывается содержимое папки `dist/` — это корень сайта.

Рядом, не внутрь `dist/`, кладётся `api/lead.php`. Nginx должен отдавать статику из `dist/` и выполнять PHP по адресу `/api/lead.php`.

```nginx
root /var/www/vecherproduction/dist;
index index.html;

location / {
  try_files $uri $uri/ =404;
}

location = /api/lead.php {
  include fastcgi_params;
  fastcgi_pass unix:/run/php/php-fpm.sock;
  fastcgi_param SCRIPT_FILENAME /var/www/vecherproduction/api/lead.php;
}
```

Для страницы 404 можно указать `error_page 404 /404.html;`.

## Форма

Форма отправляет `POST` с телом JSON на `/api/lead.php`. Файл `api/lead.php` — заглушка: проверяет поля, пишет заявку в `error_log` PHP и отвечает `{ "ok": true, "stub": true }`. Письмо само не уходит. Подключите почту или CRM в блоке «ДОСТАВКА» и поставьте `LEAD_STUB` в `false`.

Пока заглушка не заменена, успешный ответ значит только «заявка попала в журнал PHP».

## Перед публикацией

- Домен уже указан как `https://vecherproduction.ru`. Если адрес другой — поменяйте `siteUrl` и пересоберите: обновятся canonical, Open Graph, `robots.txt` и `sitemap.xml`.
- В `index.html` и `privacy.html` блок Яндекс.Метрики закомментирован. Вставьте ID вместо `XXXXXX` и раскомментируйте.

## Изображения

Кадры в `public/images/` скачаны с Unsplash (лицензия [Unsplash License](https://unsplash.com/license)) и не выдаются за съёмки заказчиков:

- `concert.webp` — photo-1470229722913-7c0e2dbbafd3
- `conference.webp` — photo-1540575467063-178a50c2df87
- `podcast.webp` — photo-1478737270239-2f02b77fc618

Логотип: `public/logo.svg` и знак в шапке. Красная точка на линии — и свет вечера, и лампа ON AIR.
