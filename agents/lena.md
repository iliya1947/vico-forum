# Лена — FC-GATE-F01 + FC-GATE-F02 correction

## Назначение

Исправить **единым correction package** два подтверждённых blocker Part 3 на #373 source exact:

`f2b8443b0d3e5f547d9899d96c49fd1d56b8214d`

Полная диагностика и execution evidence:
`../stages/FINAL-CORRECTION-COORDINATOR-PART3.md`.

## FC-GATE-F01 — BFCache acceptance / local Blob

Файл:
`tests/browser/ui-preview-p4/check.py`.

Fresh canonical browser run `47231065941` дошёл до реального BFCache restore, после restore original Watch action работал, но `cached_document_history()` завершился на `assert not self.network`.

Единственный unexpected entry:
`GET blob:http://127.0.0.1:.../<uuid>`.

Это browser-local Blob attachment resource, а не backend/CDN/provider/network egress.

Готовность:
- Blob load не даёт false-positive;
- реальные HTTP/API/external/provider/WebSocket escapes остаются fail-closed;
- BFCache restore + post-restore real Watch action и остальные canonical assertions не ослабляются.

## FC-GATE-F02 — publication test lint

Файл:
`.github/scripts/ui-preview-publication.test.mjs`.

Fresh CI run `47231066597`, checks job `144697971776`:
`pnpm lint` остановился на двух `no-regex-spaces` errors в новых publication-concurrency assertions, строки 21–22 текущего exact head.

Готовность:
- lint errors устранены;
- assertions по-прежнему доказывают deploy-scoped concurrency и live-main-before-publication;
- проверка не становится менее строгой.

## Общие критерии

- Оба finding исправлены до handoff.
- Проверен прямой blast radius затронутых test/harness boundaries.
- Не менять unrelated product behavior, PLAN, schema, RBAC, dependencies или Stage scope.
- GitHub CI/acceptance не запускать.
- Если для решения требуется архитектурный/PLAN пересмотр либо компенсирующий слой — STOP и вернуть Мире.
- Передать Мире новый stable exact #373 head и краткий author self-check/evidence.

После этого Мира повторит correction review и полностью перезапустит fresh gates; старые частично пройденные runs финальным PASS не считаются.
