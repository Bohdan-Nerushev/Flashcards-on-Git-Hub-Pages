**Мови:** [English](README.md) · [Українська](README.uk.md) · [Deutsch](README.de.md)

# Flashcards on GitHub Pages

Легкий статичний вебзастосунок для вивчення іноземних мов за допомогою інтерактивних флеш-карток. Працює безпосередньо на GitHub Pages без бекенду чи бази даних.

## Технологічний стек

- **Фреймворк:** Vue 3 (Composition API)
- **Збирач:** Vite
- **Мова:** TypeScript (strict mode)
- **Маршрутизація:** Vue Router (Hash Mode для сумісності зі статичним GitHub Pages)
- **Управління станом:** Pinia
- **Стилізація:** Vanilla CSS із дизайн-токенами
- **Модульні та компонентні тести:** Vitest + Vue Test Utils
- **End-to-End тестування:** Playwright
- **Лінтер:** ESLint (`eslint-plugin-vue`, `typescript-eslint`)
- **CI/CD та хостинг:** GitHub Actions + GitHub Pages

## Основні можливості

- **Багатомовні флеш-картки (DE / UK / EN):** перемикайтеся між вихідною та цільовою мовами (німецька, українська, англійська) та вивчайте тематичні набори слів.
- **3D-перегортання та доступність:** плавна 3D-анімація перегортання картки з підтримкою `prefers-reduced-motion` та керуванням із клавіатури.
- **Збереження прогресу:** прогрес навчання, мовні налаштування та стан сесії автоматично зберігаються у `localStorage`.
- **Контент у JSON без написання коду:** додавайте нові теми, слова або мови, редагуючи JSON-файли в `public/data/` — без змін у TypeScript чи Vue.
- **Підтримка підшляхів GitHub Pages:** налаштовувана змінна `VITE_BASE_PATH` у `vite.config.ts` забезпечує коректне завантаження ресурсів за адресою `/<repo-name>/`.

---

## Початок роботи

### Передумови

- **Node.js** 20+ (у CI використовується Node 24)
- **npm** (встановлюється разом із Node.js)

### 1. Встановлення та локальний запуск

Клонуйте репозиторій, встановіть залежності та запустіть сервер розробки:

```bash
npm install
npm run dev
```

Vite виведе локальну адресу (зазвичай `http://localhost:5173/`), за якою застосунок працюватиме з гарячим перезавантаженням.

### 2. Запуск тестів та перевірок якості

Запустіть модульні/компонентні тести, валідацію даних, лінтер і перевірку типів:

```bash
# Модульні та компонентні тести (Vitest)
npm run test

# Валідація статичних JSON-даних у public/data/
npm run validate:data

# Перевірка коду лінтером (ESLint)
npm run lint

# Перевірка типів TypeScript (vue-tsc)
npm run type-check
```

Для запуску end-to-end (E2E) тестів у Playwright спершу встановіть браузер Chromium:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

> **Примітка:** у системах Linux, де бракує системних бібліотек для браузера, виконайте `npx playwright install --with-deps chromium`.

### 3. Збірка для продакшену

Створіть стандартну продакшен-збірку в папці `dist/`:

```bash
npm run build
```

Щоб зібрати проєкт для підшляху GitHub Pages (відповідно до назви цього репозиторію):

```bash
VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/ npm run build
```

Локально перегляньте зібраний застосунок перед деплоєм:

```bash
npm run preview
```

---

## Додавання нових тем або мов

Усі дані флеш-карток зберігаються в `public/data/` і перевіряються скриптом `scripts/validate-data.mjs`.

1. **Створіть файл теми** за шляхом `public/data/topics/<id>.json`:

   ```json
   {
     "schemaVersion": 1,
     "id": "my-topic",
     "words": [
       {
         "id": "word-1",
         "translations": {
           "de": {
             "text": "Tisch",
             "article": "der",
             "plural": "Tische",
             "example": "Das Buch liegt auf dem Tisch.",
             "notes": "Masculine noun"
           },
           "uk": {
             "text": "стіл",
             "plural": "столи",
             "example": "Книга лежить на столі."
           },
           "en": {
             "text": "table",
             "plural": "tables",
             "example": "The book is on the table."
           }
         }
       }
     ]
   }
   ```

   Необов’язкові поля перекладу: `article`, `plural`, `example` та `notes`.

2. **Зареєструйте тему (або нову мову)** у `public/data/topics.json`:
   - Додайте запис до `topics` із полями `id`, локалізованим `title`, необов’язковим локалізованим `description`, `wordCount` (має збігатися з кількістю елементів у `words`) та `file` (наприклад, `"topics/my-topic.json"`).
   - Щоб додати нову мову, додайте її запис `{ "code", "name", "nativeName" }` у `supportedLanguages` та додайте переклади для цього `code` у файлах тем.

3. **Перевірте JSON-файли** перед комітом:

   ```bash
   npm run validate:data
   ```

---

## Деплой на GitHub Pages

Деплой автоматизовано за допомогою [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

### 1. Увімкніть GitHub Actions як джерело для Pages

Перед першим деплоєм налаштуйте репозиторій GitHub на публікацію Pages через GitHub Actions:

- **Через інтерфейс GitHub:** перейдіть у **Settings → Pages → Build and deployment → Source** та виберіть **GitHub Actions**.
- **Через GitHub CLI (`gh`):**

  ```bash
  gh api -X PUT repos/<owner>/<repo>/pages -f build_type=workflow
  ```

  *(Якщо Pages ще не увімкнено для репозиторію, використайте `-X POST` замість `-X PUT`.)*

### 2. Автоматичний деплой

- Кожен push у гілку `push-for-deployment` (або ручний запуск через **Actions → CI/CD and Deploy to GitHub Pages → Run workflow**) запускає лінтер, перевірку типів, модульні тести, валідацію даних, один раз збирає проєкт із `VITE_BASE_PATH=/Flashcards-on-Git-Hub-Pages/`, проганяє Playwright E2E-тести на цій збірці та публікує `dist/` на GitHub Pages.
- Pull request-и у гілки `master` або `push-for-deployment` проходять усі перевірки якості та збірку без деплою.
- Якщо в налаштуваннях середовища обмежено гілки, переконайтеся, що `push-for-deployment` дозволена в **Settings → Environments → `github-pages` → Deployment branches and tags**.
