# Мастерская — интерфейс
Node.js 22, HTML/CSS/JavaScript, без внешних npm-зависимостей.

Сервер: `ghcr.io/OWNER/masterclass-backend:latest` (замените OWNER после публикации).
```sh
docker run --rm -p 8000:8000 -v masterclass-data:/data ghcr.io/OWNER/masterclass-backend:latest
```
Откройте опубликованный сайт, введите `http://localhost:8000`. При запросе браузера разрешите доступ к локальной сети. Если браузер блокирует подключение из HTTPS Pages, используйте локальный интерфейс для диагностики и проверьте настройки браузера/HTTPS API перед защитой.
Локальный интерфейс: `npm run build`, `npm run dev`, открыть http://localhost:5173.
Проверки: `npm test`, `npm run lint` (синтаксическая проверка JS), `npm run build`.
GitHub Pages: Settings → Pages → Source → GitHub Actions. Добавьте URL сайта в About.
Учебная демонстрация: управление и список записей не защищены авторизацией. Используйте вымышленные данные.
