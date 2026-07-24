# Flashcards — приложение для изучения карточек с интервальным повторением

Веб-приложение для изучения карточек (как Anki/Quizlet) с алгоритмом интервального
повторения **SM-2**: система сама рассчитывает, когда показать карточку снова, в
зависимости от того, насколько легко пользователь её вспомнил.

## Возможности

- Регистрация и авторизация (JWT)
- Колоды и карточки: создание, редактирование, удаление
- Публичные колоды — доступны для изучения всем пользователям
- Режим повторения с переворачивающейся карточкой и 4 уровнями оценки
  (Не помню / Трудно / Хорошо / Легко), которые управляют алгоритмом SM-2
- Дашборд статистики: график повторений за 30 дней, разбивка карточек по статусу
  (новые / в процессе / изучено), серия дней подряд
- Импорт и экспорт колод в форматах JSON и CSV
- Массовое добавление карточек списком (вставка из таблицы или текста)
- Готовые публичные колоды с базовой лексикой (английский/испанский/немецкий/французский)

## Стек

- **Backend:** Django, Django REST Framework, PostgreSQL, JWT (`djangorestframework-simplejwt`)
- **Frontend:** React (Vite), Tailwind CSS, React Router, Recharts, Axios
- **Инфраструктура:** Docker Compose

## Запуск через Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api
- Django admin: http://localhost:8000/admin (создайте суперпользователя: `docker compose exec backend python manage.py createsuperuser`)
- **Adminer (просмотр базы данных):** http://localhost:8080 — система `PostgreSQL`, сервер `db`,
  логин/пароль/база — значения `DB_USER`/`DB_PASSWORD`/`DB_NAME` из `.env`

Подключиться к Postgres напрямую (psql, TablePlus, DBeaver и т.п.) можно по адресу
`localhost:5433` (проброшен из контейнера `db`) с теми же учётными данными из `.env`.

## Доступ с другого компьютера

Есть два разных сценария — в зависимости от того, что нужно.

**1. Открыть с другого устройства в той же сети (LAN)**, пока `docker compose up` крутится
на этом компьютере: узнайте IP этого компьютера в локальной сети —

```bash
ipconfig getifaddr en0   # macOS, Wi-Fi
# или: hostname -I       # Linux
# или: ipconfig           # Windows, смотрите IPv4-адрес
```

и откройте `http://<этот-IP>:5173` на другом устройстве (в той же Wi-Fi/локальной сети).
Фронтенд сам определяет, на каком хосте его открыли, и обращается к API на том же адресе,
порт `8000` — специально настраивать ничего не нужно. Если не открывается — проверьте, что
файрвол на этом компьютере разрешает входящие подключения (macOS может спросить об этом
при первом запуске `docker compose up`).

**2. Перенести проект на другой компьютер целиком** (например, для сдачи проекта или работы
в другом месте): скопируйте репозиторий или склонируйте его через git, затем на новом
компьютере:

```bash
cp .env.example .env
docker compose up --build
```

Всё самодостаточно — Postgres, бэкенд и фронтенд поднимаются в контейнерах, никаких
дополнительных зависимостей на хосте не нужно, кроме Docker.

**3. Запустить на другом компьютере через Docker Hub** (без переноса исходного кода —
только готовые образы): образы `backend` и `frontend` собраны и опубликованы на Docker Hub
как [`k1ego/artem`](https://hub.docker.com/r/k1ego/artem) (теги `backend` и `frontend`).
На новом компьютере нужны только два файла — `docker-compose.hub.yml` и `.env`
(скопируйте их откуда угодно: почта, облако, флешка, git):

```bash
cp .env.example .env
docker compose -f docker-compose.hub.yml pull
docker compose -f docker-compose.hub.yml up -d
```

Docker сам скачает образы с Docker Hub — устанавливать Python, Node.js или клонировать
репозиторий не требуется, нужен только Docker.

Образы мультиархитектурные (amd64 + arm64) — работают что на Intel/AMD (Windows/Linux), что
на Apple Silicon.

Чтобы обновить образы на Docker Hub после изменений в коде (с компьютера, где есть исходники):

```bash
docker login
docker buildx build --platform linux/amd64,linux/arm64 -t k1ego/artem:backend --push ./backend
docker buildx build --platform linux/amd64,linux/arm64 -t k1ego/artem:frontend --push ./frontend
```

## Готовые колоды для изучения языков

```bash
docker compose exec backend python manage.py seed_decks
```

Создаёт 4 публичные колоды (английский, испанский, немецкий, французский) по 55 карточек
базовой лексики — они сразу видны всем пользователям во вкладке «Публичные» и готовы к
изучению. Команда идемпотентна: при повторном запуске уже существующие колоды не дублируются.

Если порт `5432` на хосте уже занят локальным Postgres, в `docker-compose.yml`
используется проброс `5433:5432` — внутри docker-сети сервисы всё равно общаются
по имени `db` и порту `5432`.

## Локальный запуск без Docker

**Backend:**

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Поднимите PostgreSQL и укажите переменные окружения из .env.example
python manage.py migrate
python manage.py runserver
```

**Frontend:**

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Тесты

```bash
cd backend
source .venv/bin/activate
python manage.py test
```

Тесты покрывают:
- алгоритм SM-2 (`decks/tests/test_spaced_repetition.py`) — прогрессию интервалов,
  сброс при низкой оценке, нижнюю границу ease factor;
- полный сценарий API (`decks/tests/test_api.py`) — регистрацию, вход, создание
  колоды и карточки, режим повторения, статистику, права доступа к публичным
  колодам, экспорт/импорт.

## Структура проекта

```
backend/
  config/            # настройки Django, urls
  decks/             # модели (Deck, Card, Review, ReviewLog), SM-2, API, тесты
frontend/
  src/
    api/             # axios-клиент с JWT-интерцептором, обёртки над эндпоинтами
    context/         # AuthContext
    components/      # Layout, ProtectedRoute, ImportDeckModal
    pages/           # Login, Register, DecksList, DeckDetail, Study, Stats
docker-compose.yml
```

## Алгоритм SM-2

Реализация в [`backend/decks/spaced_repetition.py`](backend/decks/spaced_repetition.py).
После каждой оценки карточки пересчитываются:

- `repetitions` — число успешных повторений подряд;
- `interval` — через сколько дней показать карточку снова;
- `ease_factor` — «коэффициент лёгкости», влияющий на рост интервала (не опускается ниже 1.3).

Оценка "Не помню" сбрасывает прогресс карточки, остальные оценки увеличивают интервал.
