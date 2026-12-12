# U08a — редактор и переключение представлений

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Запущены точный продуктовый `MarkdownEditor` и общий CSS в Chromium 158.0.8127.0 через Playwright Core 1.65.2. Приложение-харнесс: fixture с MemoryRouter и канонической EN локалью, отдельно смонтированный редактор, вложения выключены. Навигация на вымышленный HTTPS origin полностью перехвачена Playwright и обслужена локальным HTML; все прочие сетевые запросы блокировались. Не полный Worker, не production, код/тесты продукта не менялись.

| Ситуация | Фактически увидено |
|---|---|
| Advanced → Split без правки | Исходные `A\\r\\n\\nB` остались байт-в-байт. |
| Advanced: Delete первого из двух соседних отображаемых переносов | Исходник стал `A\\r\\nB`: сохранился первый CRLF вместо второго LF, потому что diff не знает точного выбора пользователя. Undo восстановил исходник полностью, Redo повторил результат. |
| Simple: в исходнике один LF, в видимый editable leaf ввели X | Markdown остался LF, X не вошёл в buffer; редактор перешёл в Advanced. Для совсем пустой строки и spaces/tabs проверенный отдельно helper правку принимает. |
| Simple: исходник `Alpha\\nBeta`, дописали X | Стало `Alpha BetaX`: соседний мягкий перенос в том же листе переписан пробелом, режим остался Simple. |
| Simple → Preview для списка `5. Five / 6. Six` | В Simple у `ol` нет `start`, в Preview `start="5"`; исходник одинаков. Это дефект визуального отображения, не пропажа номера из Markdown. |
| Advanced → Preview, затем Bold из доступной панели | Рабочее поле clipped (`inset(50%)`), Preview активен, Bold enabled; исходник `Alpha beta` стал `**Alpha** beta`. Сам переход Preview текст не изменил. |
| Advanced fenced code: синтетический composing Enter | Именно в Chromium обработчик отменил событие и добавил перенос в исходник. Это **синтетический** `KeyboardEvent(isComposing:true)`, не проверка нативной IME-клавиатуры или OS composition. |

Основные места: `app/forum/editor-document.ts:165–222,225–277,815–875`; `app/forum/visual-markdown-editor.tsx:350–385,436–438,640–655`; `app/forum/markdown-editor.tsx:527–543,605–640,1041–1057,1114–1137,1209–1213`; контракт `docs/EDITOR.md:31–43,59–62,401–404`.

Открыто: фактическая IME на desktop/mobile и смена режима во время композиции, матрица фокуса и направления выделения между двумя редакторами, native Undo menu/touch, точные DOM ranges вокруг protected structures/inline formatting и production entrypoint hydration. Общий PASS не выдан.
