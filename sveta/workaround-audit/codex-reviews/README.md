# Vico Forum — очередь перепроверки для Codex

Служебный PR [#450](https://github.com/iliya1947/vico-forum/pull/450). Код для проверки: `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Эта папка — только для отчётов; никаких продуктовых правок, CI, публикаций и слияния. Общий поиск по 34 блокам завершён; это не runtime PASS.

## Весь реестр — контекст, не пакет для одновременной работы

- [Сводный реестр](../DEFECT-INVENTORY-INDEX.md)
- [Полный чек-лист и ссылки на доказательства](../DEEP-AUDIT-SCENARIO-CHECKLIST-2026-12-11.md)
- [Открытые проверки](../CODEX-VERIFICATION-BACKLOG.md)
- [Границы общего прохода, включая отложенный Stage 6](../DISCOVERY-HANDOFF-2026-12-12.md)

### Дополнительные реестры и сверки по блокам

- [DISCOVERY-CANDIDATES-U09-U26-U27-2026-12-11.md](../DISCOVERY-CANDIDATES-U09-U26-U27-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U08-U24-2026-12-11.md](../DISCOVERY-CANDIDATES-U08-U24-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U10-U25-2026-12-11.md](../DISCOVERY-CANDIDATES-U10-U25-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U11-U21-2026-12-11.md](../DISCOVERY-CANDIDATES-U11-U21-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U12-U22-2026-12-11.md](../DISCOVERY-CANDIDATES-U12-U22-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U13-2026-12-11.md](../DISCOVERY-CANDIDATES-U13-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U23-2026-12-11.md](../DISCOVERY-CANDIDATES-U23-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U28-2026-12-11.md](../DISCOVERY-CANDIDATES-U28-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U14-U15-2026-12-11.md](../DISCOVERY-CANDIDATES-U14-U15-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U16-2026-12-11.md](../DISCOVERY-CANDIDATES-U16-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U29-2026-12-11.md](../DISCOVERY-CANDIDATES-U29-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U17-U30-2026-12-11.md](../DISCOVERY-CANDIDATES-U17-U30-2026-12-11.md)
- [DISCOVERY-CANDIDATES-U18-2026-12-11.md](../DISCOVERY-CANDIDATES-U18-2026-12-11.md)
- [DISCOVERY-CROSSWALK-U01-U02-2026-12-12.md](../DISCOVERY-CROSSWALK-U01-U02-2026-12-12.md)
- [DISCOVERY-CANDIDATES-U19-2026-12-12.md](../DISCOVERY-CANDIDATES-U19-2026-12-12.md)
- [DISCOVERY-CANDIDATES-U20-2026-12-12.md](../DISCOVERY-CANDIDATES-U20-2026-12-12.md)
- [DISCOVERY-CANDIDATES-U03-2026-12-12.md](../DISCOVERY-CANDIDATES-U03-2026-12-12.md)
- [DISCOVERY-CROSSWALK-U04-2026-12-12.md](../DISCOVERY-CROSSWALK-U04-2026-12-12.md)
- [DISCOVERY-CANDIDATES-U05-2026-12-12.md](../DISCOVERY-CANDIDATES-U05-2026-12-12.md)
- [DISCOVERY-CROSSWALK-U06-2026-12-12.md](../DISCOVERY-CROSSWALK-U06-2026-12-12.md)
- [DISCOVERY-CANDIDATES-U07-2026-12-12.md](../DISCOVERY-CANDIDATES-U07-2026-12-12.md)
- [DISCOVERY-CROSSWALK-U31-2026-12-12.md](../DISCOVERY-CROSSWALK-U31-2026-12-12.md)
- [DISCOVERY-CROSSWALK-U32-2026-12-12.md](../DISCOVERY-CROSSWALK-U32-2026-12-12.md)
- [DISCOVERY-CROSSWALK-U34-2026-12-12.md](../DISCOVERY-CROSSWALK-U34-2026-12-12.md)

## Задание

1. Прочитай общий список для контекста. Бери **один** активный дефект за раз; сейчас это [001 — цитата из выделения в раскрытом оригинале](001-U12-expanded-original-quote.md). Не начинай следующий, пока не сдашь файл по текущему и не получишь следующий номер.
2. Для каждого дефекта — **один Markdown-файл** в этой папке, с устойчивым номером. Укажи pin, ожидаемое поведение и его источник, что фактически наблюдалось, цепочку от действия до следующего результата, первое доказанное расхождение и причину. Отдели сохранённое доказательство от нового наблюдения, кандидата и открытого. Если вывод отличается от предыдущего, приложи конкретное основание.
3. Предложи вариант, устраняющий причину без костыля. Укажи соседние сценарии, старые данные/ссылки и будущие изменения, которые он может затронуть, и что проверить на регрессии. Запланированное на Stage 6 и явно отложенное не считать дефектом текущего этапа.
4. Только обычная функциональность: исходники, сохранённые доказательства и, если уже доступна, локальная безопасная синтетическая фикстура. Без атак, демонстрации уязвимостей, реальных аккаунтов/данных, внешних сред или правок кода. Если запуск или проверка недоступны — напиши, что именно не удалось доказать; не выдавай гипотезу за результат.
