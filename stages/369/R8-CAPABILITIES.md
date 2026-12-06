Этот файл хранит начало аудита R8: полный census исходных capabilities/context bindings.

# R8 — в работе

Exact #373 `9206ffe586479c1149f4409e4222490507a78136`. Сопоставить каждый настоящий context/capability в workers/app.ts и auth initialization с P3 binding, включая scoped reader/writer, permissions, optional/missing handling, Owner and observability. Отличить настоящий route/service от context test double, unknown method/registration fail closed, убедиться в полной инвентаризации. Начать с независимой переписи ключей; старые результаты не засчитывать. CI/acceptance не запускать.
