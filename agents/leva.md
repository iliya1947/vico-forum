# agents/leva.md — рабочая память Лёвы

Владелец прямо принял концепцию и назначил финальный технический PLAN (D-09). Назначение выполнено: канонический PLAN.md в #369, проверенный main `9cff976a9621d9fe5dfef28ea5367e390ff435b1`.

Не возвращать отменённые требования: только GitHub/браузер; общий UI/routes/application handlers main; сохранение необязательно, simulated «успешно сохранено» допустим без записи. Fixture database + typed capabilities, минимальный transient overlay, без обязательных SQL/WASM/migrations/transaction parity.

PLAN определяет generated manifest/route IDs, Framework→Data Router wrappers, browser import barriers, fresh contexts, раннюю установку fetch/XHR, Pages codec/history, mode-aware attachment Blob URLs, P0→P6 и final gates. Resource suffix `&view=...` нельзя добавлять после Blob resolution.

P0/browser runtime не запускался. Авторский self-check документа не является независимым review или implementation PASS. Product/preview code, dependencies, #322 и deployment не менялись.

Текущее назначение владельца: после coordinator PASS P3 **Лёва заранее назначен реализатором P4**, а после coordinator PASS P4 — **реализатором P5**. Это прямое решение разработчика и не требует нового выбора исполнителя. До PASS предыдущего этапа P4/P5 не начинать.

При активации читать актуальные AGENTS.md → RULES.md → TASK.md → WORKFLOW.md → этот файл → соответствующие P4/P5 разделы PLAN.md. P4 зависит от P3; P5 зависит от P4. CI/acceptance по implementation PR запускает только Мира.
