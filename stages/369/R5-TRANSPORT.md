Этот файл хранит начало R5 и актуальные границы проверки транспортного слоя preview.

# R5 — в работе

R4 завершён с HOLD; исправления пока не назначаются. Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Проверять local HTTP/fetch/XHR и StaticHandler целиком, включая native/unknown resource boundaries, request normalization/origin/method/body, preserved status/headers/data, redirect, abort/response lifecycle, unsupported/late behavior. Продолжить с полной точной переписи handlers, callers и тестов, не засчитывать старые R5 результаты и не выполнять CI. Для выявленных проблем только defensive diagnosis без эксплуатирующих входов или воспроизведений.
