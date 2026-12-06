Этот файл задаёт fresh census R13 и критерии покрытия текущего продукта.

## R13 — Route/action/control census

Вычислить заново по текущему source, не наследуя результаты B10:
- все current route IDs;
- все action exports;
- все mutation intents/command variants;
- все видимые controls без route action;
- resource endpoints;
- client-only interactions.

Каждый элемент должен иметь:
- representative entry;
- actor/scenario;
- ожидаемый result/refusal;
- тест либо явную runtime-проверку.

Census counts должны сходиться с source. Никакого «примерно 87/99».


Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Начат; существующие inventory и R3 census — перекрёстные проверки, не исходные доказательства R13. Связать route mutation/client-only/resource/alias, technique и prospective evidence. Не запускать приложение, тесты или CI.

Свежее пересчитано корнем: [все 87 исходных маршрутов и exports](R13-ROUTE-EXPORTS.md), 29 actions / 3 clientActions. По ID расхождений с существующим P3 inventory нет; уникальность непустых command labels не делает их доказательством coverage. Уже подтверждённый пример недостающей естественной проверки: Complaint Activity source dispatch подтверждает серверный active heartbeat, но естественный hidden/unmount release (active=false) не засчитывается. Карты сведены: [итог R13](R13-RESULT.md), [фактические команды](R13-ACTIONS.md).
