# Шпаргалка по API DayBudget

Базовый адрес локально: `http://localhost:3000/api`.
CORS разрешён для `http://localhost:5173`: список адресов задаётся в `CORS_ORIGIN` в `.env`.

Примеры ответов ниже взяты из запросов к запущенному серверу.

## Общие правила

- Тело запроса и ответа в JSON. Заголовок `Content-Type: application/json` axios ставит сам.
- **Деньги — целые рубли** (`number`, без копеек).
- **Время** приходит строкой ISO в UTC: `"2026-12-09T09:16:34.820Z"`. В `new Date(...)` её можно передать как есть.
- **Даты без времени** (`nextPayday`, `periodStart`, `lastPayday`) приходят как `"2026-12-10T00:00:00.000Z"`, но смысл у них «календарный день». Бери только часть до `T`: `value.slice(0, 10)`. Через `new Date()` не переводи, иначе часовой пояс может сдвинуть день.
- **Авторизация.** Все маршруты, кроме помеченных 🌐, требуют заголовок
  `Authorization: Bearer <accessToken>`. Токен живёт 30 дней, refresh-токена нет: когда токен истёк, нужно войти заново.

### Ошибки

| Код | Когда | Тело |
|---|---|---|
| 400 | не прошла проверка полей | `{ "message": ["email: Invalid email address", "password: Too small: …"], "error": "Bad Request", "statusCode": 400 }`. `message` — массив строк вида `поле: что не так` |
| 401 | нет токена, он кривой или истёк | `{ "message": "malformed token", "error": "Unauthorized", "statusCode": 401 }` |
| 401 | неверный email или пароль (только `/auth/login`) | `{ "message": "Invalid email or password", "errorCode": "invalid_credentials" }` |
| 404 | бюджет ещё не настроен | `{ "message": "Budget is not set up yet", "errorCode": "budget_not_found" }` |
| 404 | трата не найдена (или она чужая) | `{ "message": "Expense not found", "error": "Not Found", "statusCode": 404 }` |
| 409 | email уже занят | `{ "message": "Email is already registered", "errorCode": "email_taken" }` |

На фронте удобно смотреть на `error.response.data.errorCode`: по нему понятно, какой текст показать пользователю. Если ответа нет совсем (`error.response === undefined`), сервер не запущен или недоступен.

---

## Проверка, что сервер жив

### 🌐 `GET /health`
→ `200 { "status": "ok" }`

---

## Авторизация

### 🌐 `POST /auth/register`
```json
{ "name": "Гоша", "email": "gosha@test.ru", "password": "password1" }
```
- `name`: от 1 до 100 символов.
- `email`: регистр и пробелы по краям не важны, сервер сам приведёт к нижнему регистру.
- `password`: от 8 до 200 символов.

→ `201`
```json
{
  "accessToken": "eyJhbGciOi…",
  "expiresIn": 2592000,
  "user": { "id": "89122707-…", "email": "gosha@test.ru", "name": "Гоша" }
}
```
`expiresIn` — сколько секунд живёт токен (30 дней).
Ошибки: `400` (поля), `409 email_taken`.

### 🌐 `POST /auth/login`
```json
{ "email": "gosha@test.ru", "password": "password1" }
```
→ `200` с тем же ответом, что и у регистрации.
Ошибки: `400`, `401 invalid_credentials`.

### `GET /auth/me`
→ `200 { "id": "…", "email": "…", "name": "…" }`

Удобно вызывать при старте приложения: если в localStorage есть токен, этот запрос покажет, чей он и жив ли ещё. `401` значит, что токен нужно удалить и отправить пользователя на вход.

---

## Бюджет (онбординг и настройки)

Форма бюджета повторяет `formData` из онбординга (`useOnboardingForm.ts`). К ней добавлены два поля: `payday` и `timezone`.

```json
{
  "goals": ["accumulate"],
  "income": { "income": 100000, "isRaiseExpected": false, "whichMonth": "", "newIncome": null },
  "trackMode": "know",
  "presetExpenses": [{ "category": "housing", "amount": 30000, "isRequired": true }],
  "customExpenses": [{ "label": "Спорт", "value": 3000 }],
  "debts": [{ "name": "Кредит", "total": 50000, "monthlyPayment": 5000 }],
  "leftover": null,
  "payday": 10,
  "timezone": "Europe/Moscow"
}
```

| Поле | Что это |
|---|---|
| `goals` | массив из `accumulate`, `payOffDebts`, `whereMoneyGoes`. Необязательное, по умолчанию `[]` |
| `income.income` | доход в месяц, **обязательное**, целое ≥ 0. `null` не принимается, отправляй `0` |
| `income.isRaiseExpected`, `whichMonth`, `newIncome` | ждёт ли повышения. Сохраняется, но в расчёте пока не участвует |
| `trackMode` | `know` или `observe`, по умолчанию `know` |
| `presetExpenses` | категории: `housing`, `utilities`, `groceries`, `transport`, `communication`, `subscriptions`. В расчёт идут только `isRequired: true` |
| `customExpenses` | свои расходы. Всегда считаются обязательными. `value: null` превращается в `0`, пустые строки (без названия и суммы) отбрасываются |
| `debts` | долги, в расчёт идёт `monthlyPayment`. `null` превращается в `0`, полностью пустые отбрасываются |
| `leftover` | остаток на счёте, может быть `null`. Сохраняется, в расчёте пока не участвует |
| `payday` | день зарплаты, 1–31, по умолчанию `1`. Если в месяце нет такого дня (31-е), берётся последний день месяца |
| `timezone` | часовой пояс пользователя, по умолчанию `Europe/Moscow`. Взять из браузера: `Intl.DateTimeFormat().resolvedOptions().timeZone`. От него зависит, когда для пользователя наступает «сегодня» |

Поля с `id`, которые фронт добавляет к строкам для `v-for`, сервер принимает и молча отбрасывает.

### `GET /budget`
→ `200`: бюджет в форме выше плюс `"updatedAt": "2026-12-09T09:16:34.804Z"`.
→ `404 budget_not_found`, если пользователь ещё не проходил онбординг.

Подходит для экрана настроек: загрузил, заполнил форму, сохранил через `PUT`.

### `PUT /budget`
Сохраняет бюджет **целиком**: и для кнопки «Готово» в онбординге, и для настроек. Списки расходов и долгов каждый раз заменяются полностью, их порядок сохраняется.
→ `200` с тем же ответом, что и у `GET /budget`.

### 🌐 `POST /budget/estimate`
Предварительный расчёт по черновику формы, ничего не сохраняет. Подходит для баннера «Предварительный лимит на день». Тело то же, что у `PUT`.

→ `200`
```json
{
  "requiredExpenses": 33000,
  "debtPayments": 5000,
  "freeMoney": 62000,
  "dailyLimit": 62000,
  "nextPayday": "2026-12-10T00:00:00.000Z",
  "lastPayday": "2026-11-10T00:00:00.000Z",
  "daysInPeriod": 30
}
```
`dailyLimit` здесь считается на сегодня, как будто трат ещё не было. В примере до зарплаты остаётся 1 день, поэтому лимит равен всем свободным деньгам. Совет: вызывай не на каждое нажатие клавиши, а с задержкой (debounce ~400 мс).

---

## Траты

Объект траты:
```json
{
  "id": "0a3ee029-…",
  "amount": 450,
  "category": "cafe",
  "note": "Кофе",
  "spentAt": "2026-12-09T09:16:34.820Z",
  "createdAt": "2026-12-09T09:16:34.821Z"
}
```
`category` — любая строка до 50 символов: список категорий трат придумываешь на фронте. Может быть `null`. `note` — до 200 символов, тоже может быть `null`.

### `POST /expenses`
```json
{ "amount": 450, "category": "cafe", "note": "Кофе", "spentAt": "2026-12-09T09:00:00.000Z" }
```
Обязательно только `amount`: целое число от 1 до 100 000 000. Если `spentAt` не передать, сервер поставит текущее время. Задним числом передавай `date.toISOString()`.
→ `201` с объектом траты.

### `GET /expenses?limit=20&cursor=…&from=…&to=…&category=…`
История, новые траты сверху.
- `limit`: 1–100, по умолчанию 20.
- `cursor`: значение `nextCursor` из предыдущего ответа. Для первой страницы не передавай.
- `from` и `to`: необязательные границы по `spentAt` в ISO, `from` включительно, `to` не включительно.
- `category`: фильтр по категориям через запятую, например `category=groceries,cafe` (чипы фильтра в таблице на компьютере). Без параметра показываются все траты. При смене фильтра начинай с первой страницы, без `cursor`.

→ `200`
```json
{ "items": [ /* траты */ ], "nextCursor": "MjAyNi0xMi0w…" }
```
`nextCursor: null` значит, что страниц больше нет, и кнопку «Показать ещё» можно прятать.

### `PATCH /expenses/:id`
Передавай только те поля, которые меняются. `category: null` и `note: null` очищают поле.
```json
{ "amount": 500 }
```
→ `200` с обновлённой тратой. Ошибки: `400` (пустое тело `{}` или `id` не UUID), `404`.

### `DELETE /expenses/:id`
→ `204`, тела нет. Ошибка: `404`.

---

## Дашборд «Шкала дня»

### `GET /dashboard`
Всё для главного экрана одним запросом.
→ `404 budget_not_found`: онбординг не пройден, отправляй пользователя туда.

→ `200`
```json
{
  "dailyLimit": 62000,
  "spentToday": 450,
  "availableToday": 61550,
  "spentInPeriod": 450,
  "onTrack": true,
  "periodLeft": 61550,
  "tomorrowLimit": null,
  "periodBudget": 62000,
  "monthlyIncome": 100000,
  "requiredExpenses": 33000,
  "debtPayments": 5000,
  "daysUntilPayday": 1,
  "nextPayday": "2026-12-10T00:00:00.000Z",
  "periodStart": "2026-11-10T00:00:00.000Z",
  "recentExpenses": [ /* до 5 последних трат */ ]
}
```

| Поле | Смысл |
|---|---|
| `dailyLimit` | сколько можно тратить сегодня: (свободные деньги − потрачено до сегодня) / дни до зарплаты, включая сегодня |
| `spentToday` | потрачено сегодня |
| `availableToday` | `dailyLimit − spentToday`. **Может быть отрицательным** при перерасходе |
| `spentInPeriod` | потрачено с прошлой зарплаты |
| `periodBudget` | свободные деньги на весь период: доход − обязательные расходы − платежи по долгам |
| `onTrack` | `true`, если тратишь не быстрее плана на этот день периода |
| `periodLeft` | сколько свободных денег осталось до зарплаты: `periodBudget − spentInPeriod`. Может быть отрицательным |
| `tomorrowLimit` | лимит на завтра, если сегодня больше ничего не тратить: `periodLeft / (daysUntilPayday − 1)`. Для подсказки при перерасходе «завтра лимит станет ≈ …». `null`, если завтра зарплата |
| `daysUntilPayday` | дней до зарплаты, включая сегодня |
| `nextPayday`, `periodStart` | дата следующей и прошлой зарплаты (берётся часть до `T`) |
| `recentExpenses` | 5 последних трат, для блока «Последние траты» |

Лимит пересчитывается при каждом запросе. После добавления, изменения или удаления траты запроси `/dashboard` заново.

---

## Статистика периода

### `GET /stats/period?offset=0`
Данные для графиков: траты и лимит по дням, траты по категориям. Период — от зарплаты до зарплаты.
- `offset`: `0` — текущий период (дни до сегодня включительно), `1` — прошлый (итог «сэкономил N ₽» после зарплаты), и так далее, до `24`.
→ `404 budget_not_found`, как у дашборда. `400`, если `offset` вне 0–24.

→ `200`
```json
{
  "periodStart": "2026-12-08T00:00:00.000Z",
  "nextPayday": "2027-01-08T00:00:00.000Z",
  "isCurrent": true,
  "daysTotal": 31,
  "daysPassed": 3,
  "periodBudget": 60000,
  "spent": 2200,
  "left": 57800,
  "plannedByNow": 5806,
  "averagePerDay": 733,
  "days": [
    { "date": "2026-12-08T00:00:00.000Z", "spent": 0, "limit": 1935 },
    { "date": "2026-12-09T00:00:00.000Z", "spent": 700, "limit": 2000 },
    { "date": "2026-12-10T00:00:00.000Z", "spent": 1500, "limit": 2044 }
  ],
  "categories": [
    { "category": "groceries", "amount": 1200, "count": 2, "share": 54.5 },
    { "category": "cafe", "amount": 1000, "count": 1, "share": 45.5 }
  ]
}
```

| Поле | Смысл |
|---|---|
| `daysTotal` | дней в периоде |
| `daysPassed` | сколько дней в `days`: для текущего периода до сегодня включительно, для прошедшего — все |
| `spent`, `left` | потрачено и осталось. Для прошедшего периода `left` — сколько сэкономлено, отрицательное — перерасход |
| `plannedByNow` | сколько можно было потратить к последнему дню в `days` при равномерных тратах. `spent / plannedByNow − 1` даёт «▼ 18% к плану» |
| `averagePerDay` | средняя трата в день |
| `days[].spent` | потрачено в этот день — столбики или площадь графика «Траты по дням» |
| `days[].limit` | каким был лимит в этот день — график «Лимит на день». Последний элемент текущего периода совпадает с `dailyLimit` дашборда |
| `categories` | траты по категориям, от больших к меньшим. `category: null` — трата без категории. `share` — доля в процентах |

Линия плана на графике: `periodBudget / daysTotal`. Для сравнения с прошлым периодом запроси `offset=1` и сравни `averagePerDay`.

Статистика считается по **текущим** настройкам бюджета: если доход поменяли посреди периода, лимиты прошлых дней тоже пересчитаются.

---

## Быстро проверить руками

В PowerShell:
```powershell
$r = Invoke-RestMethod -Method Post http://localhost:3000/api/auth/login -ContentType 'application/json' -Body '{"email":"gosha@test.ru","password":"password1"}'
Invoke-RestMethod http://localhost:3000/api/dashboard -Headers @{ Authorization = "Bearer $($r.accessToken)" }
```
Или во вкладке Network в DevTools: там видно, что фронт отправил и что пришло в ответ.
