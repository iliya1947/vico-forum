Этот файл фиксирует закрытие R4 по всему статическому объёму на exact head, с подтверждёнными findings.

# R4 — COMPLETE / HOLD (6 source findings)

Frozen #373 `9206ffe586479c1149f4409e4222490507a78136`, live main `a990bff7d1f41933733c8d6cbcee2d66f7286b6d`; перепроверены в конце. Сверены все заданные типы получения и использования адреса: Router and relative links, Form/fetcher, native/reloadDocument, copy/open/new tab/share, redirect, external/resource/download/mailto, wildcard/404, locale/query/hash and hosted project base, current build-key and control parameters, deep link/refresh/native history/BFCache. [Exact-tree census](R4-CENSUS.md) дополнен шестью отдельными reviewers' scopes and source tests; action replay отдельно отличён от already-started writes.

Подтверждённые находки на [одном реестре](R4-ADDRESS.md): F01 сырые локальные synthetic URLs в diagnostics, F02 потеря path-only инварианта после canonicalization, F03 POP с одинаковым URL пропускает отличную history-entry identity, F04 native Markdown wildcard обходит canonical 404, F05 mixed interrupted POP с обычной навигацией наследует чужие flags/key, F06 Website same-origin forum link обходит адресный port. Критерии исправления записаны; нет correction handoff до завершения всей проверки. Отдельной утечки production secrets не заявлено; ни значение proof, ни воспроизведение не сохранялись. CI/acceptance не запускались.

Следующий независимый блок — R5: local HTTP, Static Handler, fetch и XHR. HOLD остаётся, но не мешает source coverage следующих контуров.
