Этот файл хранит начало свежего R4, не подтверждённый verdict.

# R4 — в работе

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Состояние: R3 завершён по исходникам. Начальный scope R4: объединённая проверка Pages codec и native address port, обычных ссылок и document aliases, build-key/path/query/hash canonicalization, History/popstate/reload/new tab, navigation and action side effects, complete exact producers/consumers inventory. Сохранять внешний Pages artifact и production-native раздельно.

Проверить также open source concern из R2: raw virtual URL/diagnostics могут обойти существующую защиту controller exchange прежде, чем page-компонент очистит synthetic credential proof. Разобрать только защитную source границу и ожидаемое безопасное логирование, без вывода значений или воспроизведения.

## Команда и свежие наблюдения

- Руна — codec, build key и bootstrap/paste subpath: strict singleton known outer fields, closed actor/scenario, active bundle-derived key, old-key and no-key decoding, fragment canonicalization, external/relative distinction. Исходники и source tests прочитаны. Кандидат R4-CODEC: повторно проверить инвариант безопасного path-only результата **после** нормализации, а не только исходный текст/parsed origin; не принимать новый Origin на последующей интерпретации. Не было испытаний или payload.
- Такт — история, root controller/iframe, BFCache и restore races. Открыты mixed normal navigation/POP и duplicate virtual URL with separate history identities; действующий тест параллельных POP не доказывает оба класса.
- Вереск — обычные public/personal/editor навигационные surfaces; Север — Admin/Owner/Attention/Complaints/Measures; Сито — Auth/Settings account routes; Клён — отдельная defensive safe diagnostics map. Все ведут exact-head source analysis. Ни один старый R4 verdict не взят как доказательство.

### R4-F01 — raw virtual URL в диагностике synthetic preview

Текущий source дефект конфиденциальности diagnostics, не факт production leak. `p3/runtime.ts:72–83` открывает проверенный локальный inbox path внутри iframe; `p3/preview-mail.ts:24–42` хранит адрес только внутренно и экспортирует parent opaque metadata. Из `runtime.ts:125–139` видно намеренную фильтрацию proof-bearing URLs на отправке controller state. Но `p0/pages-location.ts:114–141,143–165` отдельно передаёт полное виртуальное значение в history/POP console diagnostics без redaction; обработчики `app/routes/verify-email.tsx:10–15,33–44` и `reset-password.tsx:18–28` очищают соответствующий адрес уже в screen effect, а не на диагностической границе. Browser harness `tests/browser/ui-preview-p4/check.py:71–81,746–749` собирает console messages и включает их вместе с URL при failure, что расширяет аудиторию diagnostics. Это statically confirmed direct logging path; фактический runtime вывод и доступность логов не проверялись, значения не получались и не записывались.

Критерий устранения: диагностические события и failure artifacts должны передавать только не чувствительный тип перехода, route id и явно разрешённые поля без полного адреса/доказательств. Сверить весь класс console/error/failure report (History/POP, main/embedded, адресные stringify), не чинить один вызов. Проверки и исходы R9/R17 связать с этой строкой; исправление до полного прохода не назначать.
