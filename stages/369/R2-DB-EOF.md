Этот файл хранит дополнительные смысловые проверки полных production DB-файлов, не результат SQL/CI.

# Закрытие DB-остатка R2

На `9206ffe586479c1149f4409e4222490507a78136` дочитаны все 57 DB-путей: 55 до EOF сверил Север, PATH-243 прошли четыре отдельные диапазона [до EOF](R2-FORUM-REPOSITORY-EOF.md), PATH-255 дочитан Руной целиком. Ниже пары «граница — проверяемый смысл» для бывших открытых длинных случаев; остальные наблюдения и exact paths в [реестре Севера](R2-SEVER-DB.md).

| ID | Свежее смысловое чтение | Закрытая архитектурная граница |
|---|---|---|
| PATH-234 | exact L1–423 | Management/targeted projection, 6 commands, fresh permissions/active actor/Owner and elevated-role guard, per-request read/rollback and write/History boundary. Дельта только shared error IDs L30–37, preview uses repo types, not repository. |
| PATH-235 | exact L1–106 | Canonical command validation on shared typed port, fresh resolver snapshots; stricter sparse-array check doesn't affect dense FormData.getAll callers; same permission keys and authority. |
| PATH-237 | exact L1–430 | Existing complaint submit/decision/appeal replay/locks/projection, member result first. At L385 `.at(0)` preserves first normal Pg result where `[0]` used; unchanged query/order. |
| PATH-238 | exact L1–171 | Existing independent read/submit/review permissions and normalized bounds over typed transient ports; no parallel domain service. |
| PATH-241 | exact L1–376 | L1–113 preserves scope ID/validators via common UUID/classes; L139–279 existing upload/current-generation/lock/actor/AP-10/replay discipline; L281–376 guarded public/own draft scope, bounded security list and cancel. TTL not inferred from comment; R11 follows actual caller. |
| PATH-244 | exact L1–591 | Four validators shared unchanged, canonical personal, source-correction, visibility, closure, Help and normalizers preserved. |
| PATH-247 | exact L1–276 | Existing ordered sibling structure/Owner/AP-10/history, neutral contracts imported unchanged. |
| PATH-255 | exact L1–302 | Read/write/presence/profile delegate to canonical repo/service; classified outage still retains cause via single neutral error and unchanged discard. Publication/edit/Help/locale/private state args unchanged. Real factory only via Worker; preview imports writer as type, identity test static. |
| PATH-265 | exact L1–142 | Exact Owner/active/target/replay/commit-unknown decisions and Worker transaction unchanged after extraction. |
| PATH-267 | exact L1–173 | Repeatable scoped web snapshot with typed availability/time and locale/source split, previously used field maps retained. |
| PATH-271 | exact L1–220 | Target-bound cursor consumed by preview; module initializes fixed SQL string; actual DB query only inside unused production method. No executable SQL path shown in preview; emitted graph check R15/R16. |
| PATH-272 | exact L1–166 | Target validation prior to DB, read-only bounded pagination, safe session projection, exact time/no token. |
| PATH-278 | exact L1–112 | Native pg/Drizzle active measure semantics, Owner exception, browser shared error not SQL runtime. |
| PATH-279 | exact L1–226 | Five canonical commands/typed port and nine known helper bodies unchanged; preview only transient storage. |
| PATH-281 | exact L1–437 | Existing measure/appeal exact receipt, lifecycle, conditional list/review and History; unused browser Pg repository. |

Сверка SQL/class identity и строк не выдаётся за выполнение runtime, concurrency, deployment или проверку поведения вызывающих путей.
