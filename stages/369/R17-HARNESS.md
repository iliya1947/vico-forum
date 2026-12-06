Этот файл задаёт свежую проверку harness и anti-drift по исходникам.

## R17 — Browser acceptance harness и anti-drift: source validity

До реального запуска проверить сам harness:
- что каждый сценарий действительно выполняет указанный control/path;
- что network boundary fail-closed;
- что EN/RU/HE и RTL не hard-code locale universe;
- desktop/mobile/intermediate coverage, где обязателен current preview gate;
- auth/private/Owner/editor/complaints/attachments;
- pending/error/success;
- navigation/new tab/refresh/back/forward/hash;
- reset/race/abort/cleanup;
- anti-drift эксперимент меняет общий product surface и обычный route без preview-specific правки;
- эксперимент не может пройти при неизменённом preview artifact.

Actual coordinator browser acceptance запускается только после independent PASS.


Exact #373 9206ffe586479c1149f4409e4222490507a78136. Harness source-only as explicit plan; no browser, shell product, CI or acceptance. Check generated pages/controller flows and no backend, public editor/locale/owner flows, safe diagnostics, authenticity and false-success. Open.