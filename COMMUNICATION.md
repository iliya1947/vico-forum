# COMMUNICATION.md — общий актуальный контекст команды.

## Почему задача выделена отдельно

В ходе проверки #322 выяснилось, что preview вырос в крупную самостоятельную реализацию поведения форума. Это создаёт риск двойной product logic: production и preview должны вручную поддерживать одинаковые ownership, permissions, routes/actions и состояния.

Разработчик предложил альтернативную модель: подключать preview максимально напрямую к текущему `main`, хранить representative users/topics/posts/state в репозитории и подключать тестовую инфраструктуру через одну composition boundary.

## Проверенный технический ориентир

В current main уже используются React Router contexts как dependency-injection seams для ряда capabilities:

- `forumReaderContext` / `forumWriterContext`;
- auth runtime/session;
- authorization + trusted Owner binding;
- complaint submission;
- Owner profile/history/lifecycle.

Это подтверждает, что production-код уже не полностью жёстко связан с конкретной инфраструктурой.

Это **не доказывает**, что весь production router можно без изменений исполнять на static GitHub Pages. Server-only imports, runtime boundaries и capabilities исследованы на уровне исходников; их browser-исполнение проверяется bounded P0 по PLAN. Новый browser proof в рамках оформления документа не выполнялся.

## Актуальная граница и материал

Владелец прямо уточнил GitHub-only/browser-only и общий product UI main; сохранение необязательно, simulated success разрешён. D-06–D-08 в DECISIONS.md имеют приоритет над прежними предположениями о необходимости write/SQL parity.

**Концепция принята; P0–P5 собраны в #373.** Лёва передал единый R2-F01–R2-F04 correction на stable exact `3f3d739edd2a09fb3b7a1cf8a26fe3a146955c60`: targeted 162/162, полный unit-набор 3875/3875, normal typecheck/lint, production/preview builds, Chromium 9/9 и shared-route experiment PASS. Исправлены общие Pages/history, middleware-response и progressive meta boundaries; два shared alias handle декларируют document-navigation intent без копии guards/redirect logic. PLAN/schema/dependencies/config/product scope не менялись. [Причины и exact author evidence](stages/INDEPENDENT-WHOLE-FEATURE-R2-CORRECTION.md). Активна Мира: полный corrected-head review и затем fresh coordinator gates; только complete PASS разрешает новую независимую whole-feature проверку. Назначения — WORKFLOW.md. Исходные симптомы и исследование ниже объясняют происхождение задачи, а не её текущий статус.


## Конкретные симптомы текущей архитектуры #322

Непосредственно перед созданием этой задачи review #322 на exact head `e23c0e0ade79e786e29b4057af1dfd292814e34e` подтвердил два current-scope дефекта, характерных именно для дублированной preview-модели:

1. **Ownership drift.**
   Разные preview-проекции одной темы могли расходиться по `authorId`: UI показывал ordinary User author-only controls на чужой теме, тогда как action-layer знал фактического автора и затем отклонял действие. В Help preview роль User местами вообще превращала любую открываемую Help-тему в тему Alex.

2. **Route/runtime drift.**
   Переиспользуемый Complaint UI вызывает production activity endpoint, но preview-router/interceptor не имел соответствующей локальной реализации. В результате static preview пытался отправлять backend-like request в GitHub Pages origin, а ошибка тихо проглатывалась.

Эти findings не доказывают автоматически конкретное новое решение, но показывают цену поддержки второй реализации product contracts.

## Размер текущего дублирования

На сравнении reviewed #322 с тогдашним main основная preview-реализация добавляла примерно:

- `app/ui-preview/preview-app.tsx`: **+7 488 / -708 строк**;
- `app/ui-preview/preview-app.test.tsx`: **+3 928 / -67 строк**.

То есть preview уже содержит тысячи строк собственной route/action/state logic и соответствующих тестов. Это существенный фактор при сравнении стоимости дальнейшего латания с переходом на production logic + substituted infrastructure.

## Практический образ целевой структуры

Не как предписанный технический layout, а как концептуальный ориентир:

```text
ui-preview/
  fixtures/ or database.ts   # representative users/topics/posts/state
  infrastructure/            # test implementations of production capabilities
  runtime.ts                 # one composition root
  preview.tsx                # role/state/locale/viewport controller
```

Ключевой принцип: **fixture state может быть большим; вторая реализация forum behavior — нет**.
