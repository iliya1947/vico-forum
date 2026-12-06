Этот файл хранит фактические R2-наблюдения Искры по workflows/scripts/config, не результат выполнения проверок.

# 8 файлов workflow/config — source scope

#373 `9206ffe586479c1149f4409e4222490507a78136`; diff против merge-base `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`. Прочитаны 8 exact-head файлов и исходные стороны четырёх modified путей; сверены hunks полного patch. Полезность runtime-вывода и действительность CI остаются вопросом R14/R16/R17.

| ID | Наблюдение | Статус R2 |
|---|---|---|
| PATH-001 | ci-exact-head.test.mjs L21–47 запускает реальный resolver script из YAML с fixture ответом API, безопасно убирает temporary files; L50–90 проверяет checks и database: тип trigger, один exact checkout, wrong/moved/closed base и verify migration history. Назначение provenance, не runtime product. | ARCHITECTURE READ; достаточность теста позже |
| PATH-002 | ui-preview-publication.test.mjs L15–23 статически сверяет main/ref/build/deploy gate; L25–54 выполняет извлечённый guard и проверку source metadata на локальных fixtures; нет фактической Pages публикации. | ARCHITECTURE READ; достаточность теста позже |
| PATH-003 | ui-preview-source.mjs L1–8 проверяет SHA artifact vs expected verified checkout, clean source и положительный fixture schema; вызывается в CI L154–157 и Pages L31–34. | ARCHITECTURE READ |
| PATH-004 | ci.yml L3–20 сохраняет label/manual gates; L29–59 и L179–226 меняют прежний checkout на exact open PR head + expected base; L68–95/L148–177 сохраняют существующие migration/test/lint/typecheck/build и добавляют preview artifacts; L235–269 сохраняют Postgres/Workers smoke. P0/P1 harnesses L96–147 отдельно от final artifact. | ARCHITECTURE READ; applicability и runtime позже |
| PATH-005 | ui-preview-browser.yml L3–31 отдельный labeled/manual acceptance; L35–49 read-only resolve exact open PR head; L57–76 один build/test/сохранение логов без Pages deploy. В отличие от базового CI guards не сверяют base branch; вопрос пригодности для exact acceptance передан R16, не объявлен дефектом. | ARCHITECTURE READ; R16/R17 open |
| PATH-006 | ui-preview-pages.yml L3–21 удаляет feature-branch push, build явно main only и checkout github.sha; L29–40 один artifact с проверенной metadata; L42–72 serial deploy + свежая сверка live main перед публикацией. Хостинг только preview; Worker deployment не добавлен. Гарантии конкурентного поведения этапу R16/P6. | ARCHITECTURE READ; публикация не проверялась |
| PATH-284 | package.json L21–23 сохраняет canonical ui-preview:build и добавляет только отдельные diagnostic P0/P1 команды; dependencies/toolchain без дельты. | ARCHITECTURE READ |
| PATH-295 | tsconfig.node.json L98 только добавляет нейтральный app/localization/content-generation-error.ts в явное include; compiler options и остальной manifest не меняются. Проверка material reverse consumers вместе с shared seam в R15. | ARCHITECTURE READ |

Ни одной внешней команды/CI не запускалось и никаких изменений реализации не делалось. Итог R2 не вынесен: ещё нужно принять и сверить остальные независимые контуры и их остатки.
