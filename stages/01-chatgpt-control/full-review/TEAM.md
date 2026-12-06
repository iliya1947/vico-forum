Этот файл хранит распределение непересекающихся участков и состояние передач в активном блоке. Не является реестром доказательств.

# Команда Норы / P1

#399 exact `da234a1461f83128f7df6f14dc0f0fc5fe7ba72f`. Контрактный снимок #400: `a0a941d0d55234ab3b7de2e92217ae71bb5e73a6`; main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`.

| ID | Владелец | Выход | Граница | Статус |
|---|---|---|---|---|
| P1-LINK-R | Ива | Конечный список read source links и противоречий | Forum/read/Admin/Monitoring/translation read. Не проверяет writers и runtime | ACTIVE |
| P1-LINK-W | Кира | Конечный список write source links и противоречий | Native Forum/Help/Move/visibility/locale. Не берёт Complaints/Owner | ACTIVE |
| P1-LINK-A | Руна | Source links и исключения | Complaints, authorization, Owner/AccountState, Settings/measures. Не берёт test decomposition | ACTIVE |
| P1-PLAN-CORE | Марта | Атомарные условия PLAN §§5–6 | Нативные поверхности, транзакции, квитанции и retention | ACTIVE |
| P1-PLAN-GATES | Сёма | Атомарные условия PLAN §§7–9 | Этапы A–I, доказательства, local/connected/Stage 6 | ACTIVE |
| P1-SCOPE-TAIL | Тая | Атомарные условия product scope §§7–11 | Confirmation, untrusted data, outcomes, privacy, acceptance | ACTIVE |

Нора сводит выводы и разрешает пересечения, проверяет доказательства, обновляет workflow/реестры. У одной строки ровно один владелец; смежный участок даёт cross-reference. Пустые назначения не создавать. Как только весь блок доказан, автоматически следующий. #399/#400 не изменяются, CI/acceptance не запускаются. Формат сдачи: [HANDOFF.md](HANDOFF.md).
