# Placeholder Posts

Сайт на Next.js 16.5 (App Router, TypeScript), который показывает посты и комментарии из [JSONPlaceholder](https://jsonplaceholder.typicode.com/).

| Адрес | Что на странице |
| --- | --- |
| `/` | 12 постов со сниппетами и кнопка Show More, которая добавляет следующие 12 |
| `/post-{id}` | полный текст поста и кнопка перехода к комментариям |
| `/post-{id}-comments` | комментарии к посту и форма; новый комментарий сразу появляется в списке |

## Запуск

Docker:

```bash
docker build -t next-posts .
docker run --rm -p 3000:3000 next-posts
```

Сайт откроется на http://localhost:3000. Для canonical и `sitemap.xml` на своём домене добавьте `--build-arg SITE_URL=https://example.com`.

Без Docker (Node 20.9+):

```bash
npm ci
npm run dev                  # разработка
npm run build && npm start   # продакшен-сборка
```

Проверки:

```bash
npm run lint
npm run typecheck
npm test                          # Vitest
npx playwright install chromium   # один раз
npm run build && npm run test:e2e # Playwright поднимает собранное приложение сам
E2E_BASE_URL=http://localhost:3000 npm run test:e2e   # те же тесты против контейнера
```

## Нестандартный роутинг

В App Router динамический сегмент занимает папку целиком: `app/[id]/` работает, а `app/post-[id]/` Next считает обычным именем папки. Поэтому `/post-1` и `/post-1-comments` файлами напрямую не описать.

Как сделано:

- Страницы лежат в обычной вложенной структуре: `app/posts/[id]/page.tsx` и `app/posts/[id]/comments/page.tsx`. Комментарии вложены в пост, у них общий `generateStaticParams` в `app/posts/[id]/layout.tsx`.
- Публичные адреса переписываются во внутренние через `rewrites` в `next.config.ts`: `/post-:id([1-9]\d*)` → `/posts/:id` и `/post-:id([1-9]\d*)-comments` → `/posts/:id/comments`. В адресной строке остаётся `/post-1`, `<Link>` и prefetch работают как с обычными маршрутами.
- В регулярке только положительные числа без ведущих нулей. `/post-0`, `/post-01`, `/post-abc` и `/post-1/comments` получают 404 уже на уровне роутера, дублей страниц нет.
- Внутренние `/posts/1` и `/posts/1/comments` отвечают 308 на публичные адреса, так что у каждой страницы один URL. Плюс `<link rel="canonical">`.
- Все ссылки строит один модуль `src/lib/routes.ts` (`routes.post(id)`, `routes.postComments(id)`). Там же лежат правила rewrites и redirects, которые подключает `next.config.ts`. `routes.test.ts` прогоняет правила через тот же матчер, которым пользуется Next (`getPathMatch`), а e2e проверяют коды ответов на живом сервере.

Почему не другие варианты:

- `proxy.ts` (бывший middleware) решает ту же задачу, но выполняет код на каждый запрос к `/post-*`. Правила в конфиге декларативные: роутер Next применяет их сам, а статические страницы отдаются без лишнего кода.
- Один `app/[slug]/page.tsx`, который разбирает `post-1` и `post-1-comments`, держит две разные страницы в одном файле с общими layout и loading и перехватывает все адреса первого уровня.

## Данные и кэш

- Cache Components включены, как в новом проекте create-next-app 16. Чтение данных в `src/lib/posts.ts`: `'use cache'` + `cacheLife` + `cacheTag`. Посты живут `days`, комментарии `hours`.
- `generateStaticParams` берёт id всех постов, поэтому `next build` собирает статически 100 страниц постов и 100 страниц комментариев (210 страниц примерно за 3 секунды).
- В корневом layout стоит `export const ensureStatic = 'navigation'`. Сборка упадёт, если на страницу попадёт некэшированный запрос. Для неизвестного id (`/post-101`) первый запрос ждёт полного рендера, поэтому `notFound()` отдаёт настоящий 404, а не 200 со стримингом (soft 404). `loading.tsx` для постов нет намеренно: он поставил бы Suspense над страницей и вернул ту же проблему.
- Клиент API (`src/lib/jsonplaceholder.ts`) проверяет каждый ответ схемой zod, ставит таймаут 10 секунд и превращает 404 поста в `null`.
- Используются только эндпоинты из задания: `/posts` (весь список для `generateStaticParams` и пагинация `_page`/`_limit`, всего постов берётся из `x-total-count`), `/posts/{id}`, `/posts/{id}/comments` (GET и POST).

## Show More

- Первые 12 постов приходят в статическом HTML главной.
- Следующие клиент берёт с `GET /api/posts?page=N`. Это route handler в роли BFF: он проверяет `page`, отдаёт уже обрезанные сниппеты и ставит `Cache-Control`. Сниппет режется по границе слова на сервере.
- Состояние ленты хранит `useActionState`: клики встают в очередь, гонок нет, повторные id отбрасываются.
- После загрузки фокус переходит на первый новый пост, счётчик «Showing 24 of 100 posts» лежит в `role="status"`. При ошибке появляется сообщение и кнопка Try again, после последней страницы кнопка исчезает.
- Если открыть пост и вернуться назад, лента остаётся раскрытой: Next 16 прячет прошлую страницу через React `<Activity>` и не размонтирует её. Это проверено в e2e.

## Комментарии

- Server Action `submitComment` (`app/posts/[id]/comments/actions.ts`) заново проверяет ввод общей с клиентом схемой zod, убеждается, что пост существует, и делает POST в JSONPlaceholder.
- Форма построена на `useActionState` и `useOptimistic`. Комментарий появляется сразу с пометкой «Publishing…», после ответа сервера меняет её на «Just published». При ошибке он исчезает, а введённый текст остаётся в полях.
- Ошибки показываются у полей (`aria-invalid`, `aria-describedby`), фокус переходит на первое неверное поле. Невалидная форма запрос не отправляет.
- JSONPlaceholder ничего не сохраняет и на каждый POST отвечает `id: 501`. Поэтому ключи новых комментариев локальные, а после перезагрузки комментарий пропадает, о чём написано под формой. С настоящим API здесь был бы `updateTag()`, чтобы страница сразу читала свою запись.

## Что ещё

- SEO: `generateMetadata` с title, description, canonical и OpenGraph, `sitemap.xml` со всеми `/post-*`, `robots.txt`.
- Доступность: семантическая разметка, skip-link, видимый фокус, `prefers-reduced-motion`, тёмная тема по системной настройке.
- Отдельная 404 для поста, общая 404 и `error.tsx` с повтором.
- `/api/health` для HEALTHCHECK контейнера.

## Docker

Multi-stage: `npm ci` → `next build` с `output: 'standalone'` → рантайм на `node:22-alpine`. В итоговом образе только трассированный standalone-сервер без dev-зависимостей, он запускается от пользователя `node` и имеет HEALTHCHECK. Сборке нужен интернет: страницы пререндерятся из JSONPlaceholder, а `next/font` скачивает шрифт Geist.

## Тесты

- Vitest, 47 тестов: маршруты и разбор id, сниппеты, валидация формы, клиент API на подменённом `fetch`.
- Playwright, 21 тест: коды ответов и редиректы для всех вариантов URL, Show More до конца списка, переход пост → комментарии → назад, валидация и отправка комментариев, чистая консоль браузера.
- `.github/workflows/ci.yml`: lint, typecheck, unit, build, e2e, сборка Docker-образа и smoke-проверка контейнера.

## Компромиссы

- Rewrites в Next не различают регистр: `/POST-1` откроет пост, canonical при этом укажет на `/post-1`. Строгий регистр даёт только `proxy.ts`.
- Для неизвестного id Next 16.5 отдаёт 404 с `noindex`, но в HTML пустая оболочка, а текст «This post doesn't exist» рисует клиент. Так Cache Components восстанавливаются после `notFound()` при рендере по запросу. Альтернатива здесь только 200 со стримингом.
- Каждый новый неизвестный id кэшируется как отдельная 404-страница.

## Структура

```
src/
  app/
    page.tsx                         главная
    posts/[id]/layout.tsx            generateStaticParams для поста и комментариев
    posts/[id]/page.tsx              /post-{id}
    posts/[id]/comments/page.tsx     /post-{id}-comments
    posts/[id]/comments/actions.ts   Server Action
    api/posts/route.ts               данные для Show More
  components/                        PostFeed, PostCard, CommentsThread, CommentCard
  lib/
    routes.ts                        публичные URL, rewrites, redirects
    jsonplaceholder.ts               клиент API со схемами zod
    posts.ts                         кэшируемое чтение данных
    comment-form.ts                  схема и типы формы
e2e/                                 Playwright
```
