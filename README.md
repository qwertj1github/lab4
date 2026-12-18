# Запись на мастер-классы — сервер

Курсовая работа по DevOps. Сервер на FastAPI хранит мастер-классы и заявки в SQLite. API позволяет создавать и редактировать занятия, выбирать обложки, записывать участников и отменять заявки. Сервер проверяет дату, наличие мест и повторные записи по электронной почте.

[Документация API](https://qwertj1github.github.io/cursv/) · [Интерфейс](https://qwertj1github.github.io/lab4/) · [Код интерфейса](https://github.com/qwertj1github/lab4)

## Запуск опубликованного образа

```sh
docker pull ghcr.io/qwertj1github/cursv:latest
docker run --rm -p 127.0.0.1:8080:8000 -v masterclass-data:/data ghcr.io/qwertj1github/cursv:latest
```

Укажите в интерфейсе адрес `http://127.0.0.1:8080`. [Проверка сервера](http://127.0.0.1:8080/health) · [Интерактивный Swagger](http://127.0.0.1:8080/docs). Данные остаются в томе masterclass-data. При первом запуске каталог пуст.

## Сборка из исходников

```sh
docker build -t cursv-local .
docker run --rm -p 127.0.0.1:8080:8000 -v masterclass-data:/data cursv-local
```

## Разработка и тесты (Python 3.12)

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m uvicorn app:app --port 8080
```

При создании Pull Request запускается pytest. После изменений в main GitHub Actions проверяет код, публикует образ в GHCR и обновляет документацию OpenAPI на GitHub Pages.

Учебный проект без авторизации. Используйте вымышленные данные и запускайте сервер локально.
