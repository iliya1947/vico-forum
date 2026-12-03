Этот файл хранит только текущий рабочий контекст Лены в задаче #400.

# Лена — Final correction 5 / assigned

Implementation PR #399.
Failed runtime exact head: `cdf2cbd6c4c2b4f32caa1b4174dc5264e5de0301`.
Current assignment: один aggregate runtime correction cycle по **FC5-01 + FC5-02**.

Полный scope, causal evidence, closure criteria и same-class self-check: [Final correction 5](../stages/FINAL-CORRECTION-5.md).
Coordinator runtime evidence: [Final correction 4 review](../stages/FINAL-CORRECTION-4-REVIEW.md).

Кратко:
- FC5-01: correction fixture не проходит project lint из-за нового symptom Error внутри `catch(error)` без сохранения cause.
- FC5-02: новый category-outage `Client.prototype.query` fault injection ломает callback contract `pg.Pool.query` и зависает вместо доказанного `unavailable`.

Исправить оба findings одним циклом, затем пройти same-class source/blast-radius self-check всего затронутого fixture lifecycle. Не ослаблять R3 regressions, timeout или status semantics; не расширять production/domain code без отдельного доказанного production defect.

Передать Мире один stable exact #399 head и краткий author handoff: closures, changed paths, same-class result. GitHub CI/browser/connected acceptance не запускать. Stage 6 inactive.
