Этот файл задаёт свежий план проверки сборки, cutover и публикации R16.

## R16 — Build, P5 cutover, CI/workflows и publication safety

Проверить:
- один canonical public preview entry;
- P0/P1 diagnostics не опубликованы как второй продукт;
- old Preview screens/actions/manual permission rules/blockers удалены;
- package scripts/build config;
- build source SHA/schema provenance;
- hashed entry/build key;
- exact-head PR check resolution;
- main-only Pages deploy;
- stale main/run suppression;
- concurrency;
- failed build не заменяет accepted artifact;
- feature/service branch не может перезаписать canonical Pages.

Внешний P6 deployed smoke остаётся после merge и не превращается в defect #373 до наступления gate.


Exact #373 9206ffe586479c1149f4409e4222490507a78136. Read-only source; no build, label/workflow dispatch, deploy. Requalify R14 browser checkout guard, main/ref metadata/current job semantics, separate intended post-merge smoke. Open.