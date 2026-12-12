# Наблюдения в сопоставимой серии: одна запись на модель и причину

У всех шести одинаковый закреплённый commit `00519eb6b26eee4fe212185142b5db96ca57b0f4` и настройка x-high. Здесь **71 независимых упоминаний 31 причин** в серии U30–U34 и U03. Неподтверждённые предположения и повторные предупреждения не увеличивают число причин.

В графе времени дата относится к проходу, время UTC — к **публикации сверенной сводки** в GitHub, не к моменту, когда модель обнаружила проблему. Если прежний отчёт модели предшествует этому блоковому подтверждению, это отмечено в итоговом комментарии. Одно и то же поведение, обнаруженное двумя моделями, получает две строки и один ID.

| Причина | Модель | Блок | Дата; запись сводки | Где в коде | Статус проверки |
|---|---|---|---|---|---|
| L01 | 6.2 Astra | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/resource-loader.ts:25–31` | условие: цепочка из нескольких запасных языков |
| L02 | 6.2 Astra | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/views.tsx:491,835,1036` | повтор ранней находки того же автора; один корень |
| L03 | 6.2 Astra | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/views.tsx:130–144,731–736,1970–1975` | разные экраны, одна причина |
| L03 | 6.1 Sol | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/views.tsx:130–144,731–736,1970–1975` | разные экраны, одна причина |
| L04 | 6.2 Sol | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/admin/history.tsx:74–81` | расчёт по разметке; браузер открыт |
| L05 | 6.1 Terra | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `db/hyperdrive-ui-translations.ts:80–100` | условие: отказ готовых пакетов и несколько запасных языков |
| L05 | 6 Sol | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `db/hyperdrive-ui-translations.ts:80–100` | условие: отказ готовых пакетов и несколько запасных языков |
| L06 | 6.2 Astra | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/popular.tsx:25–37; app/routes/tag.tsx:40–47` | известно по U05; независимо подтверждено, не новый дефект |
| L06 | 6.2 Sol | U30 | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/popular.tsx:25–37; app/routes/tag.tsx:40–47` | известно по U05; независимо подтверждено, не новый дефект |
| C01 | 6.2 Sol | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/views.tsx:2874–2903,3300–3315,3430–3433` | целое сообщение цитируется; браузер открыт |
| C02 | 6.2 Astra | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `db/schema.ts:1529–1543,1717–1731; app/localization/content-post-body-planning.ts:166–183` | условие: смена политики, действующая ревизия не менялась |
| C02 | 6.1 Sol | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `db/schema.ts:1529–1543,1717–1731; app/localization/content-post-body-planning.ts:166–183` | условие: смена политики, действующая ревизия не менялась |
| C02 | 6 Sol | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `db/schema.ts:1529–1543,1717–1731; app/localization/content-post-body-planning.ts:166–183` | условие: смена политики, действующая ревизия не менялась |
| C03 | 6.2 Astra | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/views.tsx:2912–2924; app/forum/ui.tsx:362–375` | отдельное место передачи данных от Popular/Tag |
| Q01 | 6.2 Astra | U31 | 11.12.2026 · [05:33:44 UTC](U31-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/content-generation-view.ts:90–103; content-post-body-planning.ts:130–145` | выключенный контур; у 6.2 Astra также U31; один корень |
| Q01 | 6.2 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/content-generation-view.ts:90–103; content-post-body-planning.ts:130–145` | выключенный контур; у 6.2 Astra также U31; один корень |
| Q01 | 6 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/content-generation-view.ts:90–103; content-post-body-planning.ts:130–145` | выключенный контур; у 6.2 Astra также U31; один корень |
| Q02 | 6.2 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/actions.server.ts:475–503; app/forum/content-generation-controls.tsx:324–343` | выключенный контур; права соблюдаются |
| Q02 | 6.1 Terra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/actions.server.ts:475–503; app/forum/content-generation-controls.tsx:324–343` | выключенный контур; права соблюдаются |
| Q02 | 6.1 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/actions.server.ts:475–503; app/forum/content-generation-controls.tsx:324–343` | выключенный контур; права соблюдаются |
| Q02 | 6 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/actions.server.ts:475–503; app/forum/content-generation-controls.tsx:324–343` | выключенный контур; права соблюдаются |
| Q03 | 6.1 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/content-generation-controls.tsx:226–261` | выключенный контур |
| Q03 | 6 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/content-generation-controls.tsx:226–261` | выключенный контур |
| Q04 | 6.2 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `db/translation-task-store.ts:166–229,353–379; db/hyperdrive-content-generation-status.ts:176–185` | выключенный контур |
| Q04 | 6.2 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `db/translation-task-store.ts:166–229,353–379; db/hyperdrive-content-generation-status.ts:176–185` | выключенный контур |
| Q05 | 6.2 Sol | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/content-translation-planning.ts:167–190; content-generation-action.server.ts:186–210` | выключенный контур; задача не потеряна |
| Q06 | 6.2 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/localization/content-translation-provider.ts:110–120; content-provider-allowance.ts:256–271` | выключенный контур и несколько разных адаптеров |
| Q07 | 6.2 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/topic.tsx:270–289; app/localization/content-generation-view.ts:121–134` | выключенный контур; отдельно от ошибочного чтения перевода |
| Q08 | 6.2 Astra | U32 | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | `db/content-topic-title-task-store.ts:200–225; db/content-post-body-task-store.ts:228–251` | выключенный контур |
| M01 | 6.2 Astra | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `PROJECT_STATE.md:51; drizzle/meta/_journal.json:586–592` | документация |
| M01 | 6.2 Sol | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `PROJECT_STATE.md:51; drizzle/meta/_journal.json:586–592` | документация |
| M01 | 6 Astra | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `PROJECT_STATE.md:51; drizzle/meta/_journal.json:586–592` | документация |
| M02 | 6.2 Astra | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `.github/scripts/production-schema-manifest.mjs:33–55,99–143,183–188,225–241` | проверяющий код; нет вывода о реальной базе |
| M02 | 6.2 Sol | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `.github/scripts/production-schema-manifest.mjs:33–55,99–143,183–188,225–241` | проверяющий код; нет вывода о реальной базе |
| M02 | 6.1 Sol | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `.github/scripts/production-schema-manifest.mjs:33–55,99–143,183–188,225–241` | проверяющий код; нет вывода о реальной базе |
| M02 | 6 Astra | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `.github/scripts/production-schema-manifest.mjs:33–55,99–143,183–188,225–241` | проверяющий код; нет вывода о реальной базе |
| M03 | 6 Astra | U33 | 11.12.2026 · [05:48:00 UTC](U33-INDEPENDENT-SIX-2026-12-11.md) | `db/forum-structure-reader.ts:38` | условие: два независимых отказа, без записи |
| R01 | 6.2 Astra | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/under-development.tsx:11–32` | серверные права сохраняются |
| R01 | 6.2 Sol | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/under-development.tsx:11–32` | серверные права сохраняются |
| R01 | 6.1 Terra | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/under-development.tsx:11–32` | серверные права сохраняются |
| R01 | 6 Astra | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/under-development.tsx:11–32` | серверные права сохраняются |
| R02 | 6.2 Astra | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/post-edit.ts:17–31; app/routes/topic.tsx:236–242` | серверная проверка записи сохраняется |
| R02 | 6.2 Sol | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/routes/post-edit.ts:17–31; app/routes/topic.tsx:236–242` | серверная проверка записи сохраняется |
| R03 | 6.2 Sol | U34 | 11.12.2026 · [05:51:59 UTC](U34-INDEPENDENT-SIX-2026-12-11.md) | `app/auth/auth-controls.tsx:100–140; app/auth/credential-path.ts:3–16` | навигация; не отказ аутентификации |
| H01 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:216–340; app/styles.css:6939–7100` | разрыв DOM/CSS подтверждён; тяжесть в браузере открыта |
| H01 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:216–340; app/styles.css:6939–7100` | разрыв DOM/CSS подтверждён; тяжесть в браузере открыта |
| H01 | 6.1 Terra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:216–340; app/styles.css:6939–7100` | разрыв DOM/CSS подтверждён; тяжесть в браузере открыта |
| H01 | 6.1 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:216–340; app/styles.css:6939–7100` | разрыв DOM/CSS подтверждён; тяжесть в браузере открыта |
| H01 | 6 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:216–340; app/styles.css:6939–7100` | разрыв DOM/CSS подтверждён; тяжесть в браузере открыта |
| H02 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/styles.css:194–265,498–518,2772–2892,7084–7106` | арифметика цветов; не скриншот |
| H02 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/styles.css:194–265,498–518,2772–2892,7084–7106` | арифметика цветов; не скриншот |
| H02 | 6.1 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/styles.css:194–265,498–518,2772–2892,7084–7106` | арифметика цветов; не скриншот |
| H02 | 6 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/styles.css:194–265,498–518,2772–2892,7084–7106` | арифметика цветов; не скриншот |
| H03 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:46–89` | озвучивание скринридером открыто |
| H03 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:46–89` | озвучивание скринридером открыто |
| H03 | 6.1 Terra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:46–89` | озвучивание скринридером открыто |
| H04 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:182–217,343–358` | фактическая навигация по landmarks открыта |
| H04 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:182–217,343–358` | фактическая навигация по landmarks открыта |
| H04 | 6.1 Terra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:182–217,343–358` | фактическая навигация по landmarks открыта |
| H05 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:398–406; app/localization/catalog.ts:1898–1899` | U05 и U34: один корень, не раздельные дефекты |
| H05 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:398–406; app/localization/catalog.ts:1898–1899` | U05 и U34: один корень, не раздельные дефекты |
| H05 | 6.1 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:398–406; app/localization/catalog.ts:1898–1899` | U05 и U34: один корень, не раздельные дефекты |
| H05 | 6 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:398–406; app/localization/catalog.ts:1898–1899` | U05 и U34: один корень, не раздельные дефекты |
| H05 | 6 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:398–406; app/localization/catalog.ts:1898–1899` | U05 и U34: один корень, не раздельные дефекты |
| H06 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:384–406; app/routes/search.tsx:28–34,71` | U05 и U29: один корень; известная ранее находка |
| H06 | 6.1 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:384–406; app/routes/search.tsx:28–34,71` | U05 и U29: один корень; известная ранее находка |
| H06 | 6 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:384–406; app/routes/search.tsx:28–34,71` | U05 и U29: один корень; известная ранее находка |
| H06 | 6 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/forum/ui.tsx:384–406; app/routes/search.tsx:28–34,71` | U05 и U29: один корень; известная ранее находка |
| H07 | 6.2 Astra | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/auth/auth-controls.tsx:63–65,125–129` | проверка в браузере ранее U18; два независимых source pass |
| H07 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/auth/auth-controls.tsx:63–65,125–129` | проверка в браузере ранее U18; два независимых source pass |
| H08 | 6.2 Sol | U03 | 11.12.2026 · [05:57:38 UTC](U03-INDEPENDENT-SIX-2026-12-11.md) | `app/auth/auth-controls.tsx:125–144; app/localization/manual-values.ts:1763,3812` | повтор U18, новый авторский проход не делает дефект новым |

## Проверенные опровержения: отдельный счёт

| ID | Модель-автор | Когда | Кто снял | Причина | Основание |
|---|---|---|---|---|---|
| R-001 | 6.2 Sol | 11.12.2026 · [05:28:30 UTC](U30-INDEPENDENT-SIX-2026-12-11.md) | 6.2 Sol; Света перепроверила | Ключи не отсутствовали, часть имела кавычки. | `app/localization/catalog.ts`, `manual-values.ts`, `manual-fingerprints.ts`: сверены все 1 997. |
| R-002 | 6.2 Sol | 11.12.2026 · [05:39:09 UTC](U32-INDEPENDENT-SIX-2026-12-11.md) | 6.2 Sol | Невалидный Markdown уже имеет отдельную конечную обработку. | `app/localization/content-post-body-execution.ts:200–205`. |

Исторические гипотезы R-003–R-005 и их границы в [журнале](FINDING-REVIEW-LEDGER.md). Другие промежуточные записи нельзя считать отсутствующими, пока архив не полон. Эти две строки не являются частотой ошибок модели.
