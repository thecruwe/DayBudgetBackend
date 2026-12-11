# DayBudget API

Бэкенд приложения DayBudget: дневной бюджет «от зарплаты до зарплаты».
NestJS 12 · Prisma 7 · PostgreSQL · JWT.

Фронтенд: репозиторий `DayBudget` (Vue 3).

## Запуск локально

Нужен Node.js 22+. Если `npm install` падает с ошибкой `edgesOut`, используй `npx npm@11 install`.

```bash
npm install                 # заодно генерирует клиент Prisma
cp .env.example .env        # и впиши JWT_SECRET (команда генерации есть в файле)

npm run db:local            # терминал 1: встроенный Postgres (PGlite) на 5433, ставить ничего не нужно
npm run db:migrate          # терминал 2: создать таблицы
npm run start:dev           # API на http://localhost:3000/api
```

Вместо `db:local` можно поднять настоящий Postgres в Docker: `docker compose up -d`
и поменять `DATABASE_URL` в `.env` (адрес есть в `.env.example`).

## Команды

| Команда | Что делает |
| --- | --- |
| `npm run start:dev` | сервер с перезапуском при изменениях |
| `npm test` | unit-тесты (формула бюджета, даты) |
| `npm run test:e2e` | проверки HTTP-слоя (база не нужна) |
| `npm run build` | сборка в `dist/` |
| `npm run db:local` | локальная база PGlite в `data/` |
| `npm run db:migrate` | применить миграции |
| `npm run db:new-migration -- --name <имя>` | новая миграция после изменения `prisma/schema.prisma` (нужен настоящий Postgres) |

## API

Подробная шпаргалка с телами запросов, ответами и ошибками: [docs/API.md](docs/API.md).

Все маршруты начинаются с `/api`. Кроме отмеченных «публичный», нужен заголовок
`Authorization: Bearer <accessToken>`. Без него ответ 401.

| Метод и путь | Что делает |
| --- | --- |
| `GET /health` | публичный, проверка для хостинга |
| `POST /auth/register` | публичный. `{ name, email, password }` → `{ accessToken, expiresIn, user }`. 409 `email_taken` |
| `POST /auth/login` | публичный. `{ email, password }` → то же. 401 `invalid_credentials` |
| `GET /auth/me` | текущий пользователь |
| `GET /budget` | бюджет из онбординга. 404 `budget_not_found`, если онбординг не пройден |
| `PUT /budget` | сохранить онбординг или настройки. Тело = `formData` онбординга + `payday` (1–31, по умолчанию 1) + `timezone` (по умолчанию `Europe/Moscow`) |
| `POST /budget/estimate` | публичный. Расчёт лимита по черновику онбординга, без сохранения |
| `GET /dashboard` | «Шкала дня»: `dailyLimit`, `spentToday`, `availableToday`, `periodBudget`, `daysUntilPayday`, `onTrack`, `recentExpenses` |
| `POST /expenses` | `{ amount, category?, note?, spentAt? }` |
| `GET /expenses?limit=20&cursor=…&from=…&to=…` | история, новые сверху. Следующая страница: `cursor = nextCursor` |
| `PATCH /expenses/:id` | изменить трату |
| `DELETE /expenses/:id` | удалить трату (204) |

Ошибки валидации — 400 со списком сообщений в `message`.

## Как считается лимит

`src/budget/budget.calculator.ts`:

1. **Свободные деньги на период** = доход − обязательные расходы (отмеченные «обязательно» и свои) − платежи по долгам.
2. **Лимит на сегодня** = (свободные − потрачено в периоде до сегодня) / дней до зарплаты, включая сегодня.
   Перерасход уменьшает лимит на оставшиеся дни, экономия увеличивает.
3. **«В пределах плана»** — потрачено не больше доли свободных денег, положенной к концу сегодняшнего дня.

## Структура

```
src/
  auth/        регистрация, вход, проверка JWT
  users/       запросы к таблице users
  budget/      онбординг и настройки, формула лимита
  expenses/    траты
  dashboard/   «Шкала дня»
  common/      даты и таймзоны
  prisma/      подключение к базе
prisma/        схема и миграции
```
