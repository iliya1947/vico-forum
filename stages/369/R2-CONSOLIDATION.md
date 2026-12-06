Этот файл сводит исходные наблюдения R2 и фиксирует незакрытый обязательный остаток.

# R2 — сверка команды, не закрыт

Target #373 `9206ffe586479c1149f4409e4222490507a78136`, merge-base `34ba66a583c1920dec2483a3ac1f2a5cc62575e0`, live main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

| Контур | Записанный source-only отчёт | Строк |
|---|---|---:|
| Искра | [Workflow/config](R2-ISKRA-WORKFLOWS.md) | 8 |
| Вереск | [Shared seams](R2-VERESK-SEAMS.md) | 42 |
| Руна | [Routes и legacy](R2-RUNA-ROUTES.md) | 47 |
| Север | [DB/neutral/adapters](R2-SEVER-DB.md) | 57 |
| Такт | [Preview runtime/build](R2-TAKT-PREVIEW.md) | 71 |
| Сито | [Tests/fixtures](R2-SITO-TESTS.md) | 70 |

Построчно получено 295 записей; уникальных 295; отсутствуют 0. Клён проверяет стыки в существующих строках, не добавляет путей в счётчик. Полученный файл, механическая сверка патча и краткая source-строка **не** означают полной семантической проверки. Ниже — часть, которую нельзя зачесть автоматически.

## Квалификация изменений и границ

- **PATH-013, shared Hide form:** disabled теперь совпадает с уже существующим onSubmit-guard во время revalidation, а не вводит новую authority. Клён сверила неизменённые app/admin/quick-actions.tsx L164–168 и message-quick-actions.tsx L83–88; они по-прежнему используют тот же canonical action. Точные pending transitions — R12/R14.
- **PATH-031, shared translation queue:** actual shared UI изменила интерпретацию fast idle receipt; SOURCE unchanged authority/action. Direct NavigationBoundary и TopicView consumers не создают вторую production-логику. Новый unit oracle воспроизводит fast receipt через контролируемые render snapshots; real browser/production variants остаются R10/R14/R17.
- **PATH-035, shared editor — R2 scope justified by current editor contract, not just appearance.** Exact markdown-editor.tsx L554–562 deliberately adds the prose line after Advanced Paste as code; clipboard caller L627–652 reaches that helper, Toolbar L832–857 does not. In the exact shared attachment flow, editor-attachments.tsx L219–235 synchronously invokes insertImage for a new image. MarkdownEditor L220–239 concatenates the Markdown image token directly at current selection without a leading separator; replaceSourceRange L518–535 positions the caret immediately after the pasted block. Merge-base trailing was empty at EOF or before an existing newline, so on that source path image insertion could append to the same closing-marker line, before the original newline. New trailing makes that caret start a separate line. This fixes the shared real editor/attachment composition instead of adding a preview-only special case, consistent with PLAN §§8/9/14. Exact native UI execution, EOF/existing-newline plus paste/image/render and undo/caret oracle remain open for R10/R11/R14; not covered by the P4 scenario that fills a prebuilt fence. No regression or runtime success claimed.
- **PATH-043, shared topic:** real production delta в Block reveal, actor-bound read receipt и React keys. Existing app/forum/actions.server.ts L368–369 применяет общий guard до L403–409; app/forum/mutations.server.ts L110–115/L129–139 подтверждает, что supplied stale actor отклоняется и реальный actor выбирается из session. Снято предположение об отсутствии guard. Отличия no competing revalidation/новый delivered marker и same-topic actor switch — R10/R14/R15; не выдавать read authority за проверку browser outcomes.
- **Preview diagnostic boundary:** public root не тянет диагностические HTML/main P0/P1, разные manifests/outputs. PATH-165, 199, 219 — test-only support по обратному census, а не альтернативный product graph. Исправить классификацию до закрытия R2 (ID не меняются).
- **PATH-181:** порядок pagination→authority подтверждён и в canonical db/user-measure-read.ts L155–200. Не является найденной preview-регрессией, остальной AP-10 contour — R12.
- **PATH-114/220:** reset remount/аккуратный dispose видны, но строка ScrollRestoration storage key есть, явного удаления не найдено в прочитанных preview files. Конкретный lifecycle candidate R6, требует добрать scope cleanup и key ownership.
- **PATH-130/220:** parent-state privacy guard не охватывает всё диагностическое логирование виртуального адреса; scrub сделан на другом шаге route lifecycle. Browser harness L71–81/L748 собирает diagnostics. Это concern только о synthetic preview credential proof, не утверждение утечки production credentials; без значений и без воспроизведения. Требуется R4/R9/R17 по точному source order и safe diagnostics.
- **PATH-271:** наличие SQL-констант в dependency Owner History parser подтверждено, но import browser graph не равен исполнению SQL. К R15 — emitted graph и neutral extraction необходимости.
- **PATH-285/292/222:** отдельно R14 — vacuous all/every на пустом NodeList, completeness незатреканных файлов в anti-drift и crosswalk 11 удалённых legacy test declarations; без утверждения нынешней CI/behavior failure.
- **Workflow/config:** применимость standalone acceptance, actual CI/Pages and runtime отдельно R16/R17/P6; не запускалось.

## Остаток до закрытия R2

1. Shared PATH-035 source scope подтверждён выше. PATH-235 — Array.from делает дырки JS-массива явным undefined и раньше отбрасывает их через isPermissionKey; canonical app/routes/authorization-admin.tsx L72 берёт плотный FormData.getAll, known inputs/role/actor и typed delegation те же. Не расширяет полномочия и не изменяет обычный допустимый запрос. PATH-237 — `.at(0)` и `[0]` читают тот же первый элемент обычного массива Pg rows; SQL, порядок, остальные поля/guards не менялись. PATH-271 — value-import parser действительно достигает модуля, который строит фиксированную SQL-строку на верхнем уровне; `Pool` импортирован только как type, query вызывается только внутри неиспользуемого production repository method. Не считать это DB-вызовом или окончательным emitted-graph PASS; отдельный R15/R16 source+artifact check остаётся.
2. PATH-243 дочитан смысловыми диапазонами [1–5443](R2-FORUM-REPOSITORY-EOF.md), никаких скрытых изменений его production procedures не обнаружено. Дождаться закрытия прочих семантических остатков DB (отдельный проход Севера), затем свести 295 значений в реестр.
3. Принять/обновить текущий [R2 per-path ledger](R2-CLASSIFICATION.md), переклассифицировать test-only paths и повторно сверить counts/HEAD. Пока pending — не переходить к R3.

Целостность патчей и source-наблюдения перенесены; тесты, CI/acceptance и исправления не запускались.
