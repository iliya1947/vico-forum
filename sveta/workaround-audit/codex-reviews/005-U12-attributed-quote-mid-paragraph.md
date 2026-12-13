# 005 / U12 — атрибуция цитаты выходит из блока при вставке в абзац

**Независимый результат Codex: дефект подтверждён в Simple и Advanced на `00519eb6b26eee4fe212185142b5db96ca57b0f4`.** Первое доказанное расхождение возникает при соединении источника редактора со строкой цитаты: `>` перед автором добавляется внутрь уже непустой строки. Автор/номер/ссылка становятся частью обычного абзаца, а цитируемый текст — отдельным blockquote. Preview и следующее чтение воспроизводят уже сохранённую структуру. В пустом черновике оба режима проходят контроль.

Дата: 2026-12-12. Объём — только №005. №001 и другие пункты здесь не оцениваются; командные выводы и linked evidence по №005 не открывались. Это отчёт о функциональном дефекте, не общий merge-вердикт PR #450.

## Ревизия, контракт и метод

Локальный checkout до и после проверки — точный продуктовый пин `00519eb6b26eee4fe212185142b5db96ca57b0f4`; рабочее дерево чистое, `git diff --exit-code` успешен. Актуальный `main` повторно разрешён в `03030194ca9899894390c6316849415dcfac6bfb`; прочитанный ранее в этой же теме `AGENTS.md` этого SHA — blob `a5e8820a923f0bdb55569b6e12d02539240f4be6`. Применены требования проверки через обычную точку входа, точной привязки результата и указания пробелов. Продукт, CI и живые окружения не изменялись; внешние providers, реальные пользователи и проверки обходов не использовались.

Контракт пина:

- [EDITOR.md §2](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/docs/EDITOR.md#L16-L43): общий Markdown-источник двух режимов, сохранение содержания при переключении, общая история Undo/Redo.
- [EDITOR.md §4](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/docs/EDITOR.md#L144-L157): выбранная/полная цитата содержит автора и постоянную ссылку/номер; в Simple это визуально редактируемый блок, в Advanced — Markdown; Preview соответствует виду сообщения при чтении.

Для курсора внутри обычного абзаца атрибутированная цитата должна вставляться как целый blockquote с автором и permalink внутри него, сохраняя текст до и после места вставки. Контракт не задаёт конкретное число пустых строк, но требует сохранения структуры цитаты. Данные автора, ссылка и цель ответа должны относиться к выбранному исходному сообщению.

Проверялись реальные компоненты и обработчики пина: `TopicView`, `MarkdownEditor`, `VisualMarkdownEditor`, `ForumMarkdown`, formatter атрибутированной цитаты и стили. Оболочка вне продукта: Vite + `createMemoryRouter` + продуктовый EN-каталог i18next; вымышленная положительная session/permission capability. Исходные данные и сохранения №005 отделены в собственной локальной фикстуре `/workspace/scratch/quote005/` и БД; результаты №001 не переиспользовались как доказательство.

Среда: Node `24.19.0` (проект указывает `24.21.0`), зависимости продукта React `19.3.0`, React Router `8.3.1`, Vite `8.2.2`; Playwright `1.57.0`, headless Chromium `154.0.8037.57`, viewport `1440×1000`. Без установки или изменения зависимостей продукта.

Для четырёх проверок следующего чтения использована отдельная PGlite `0.3.14`, миграции пина `0000–0083`, настоящие `topicAction` → `createHyperdriveForumWriter` → `ForumService` → `DrizzleForumRepository`. Только транспорт pg заменён локальным адаптером. FormData поступала с обычной кнопки `Post reply` в `127.0.0.1:3015/fixture-action`; внешних POST и публикаций на живом форуме не было. Следующий loader оболочки вызывает настоящий `readTopicPage(..., {window: {direction: "first"}})`. Это не full Worker/clientAction/Hyperdrive acceptance.

## Вымышленный сценарий и воспроизведение

Тема `topic-005`, исходное сообщение `source-005`, автор `Mira Fixture`, номер `#1`, source locale `en`. Тело источника: `The cobalt fox waits.` Перевод не участвует.

1. Открыть тему с доступным Reply-композитором. В Simple или Advanced набрать `Alpha Omega`.
2. Поставить курсор после `Alpha `: `Alpha |Omega`, collapsed range `[6, 6]`. В Advanced позиция подтверждена `selectionStart/End`; в Simple — DOM Selection в текстовом leaf `Alpha Omega` и итоговой точкой вставки.
3. Нажать у источника штатную кнопку `Quote entire message`. Для отдельного контроля выбранного текста после установки курсора выделить `cobalt fox` в основном тексте источника и нажать `Quote`.
4. Прочитать Markdown body, Simple-представление и Preview. В основной матрице отдельно сохранить вымышленный ответ локальной кнопкой, перезагрузить страницу и прочитать новый post из БД.

В Simple начальное пустое contenteditable поле получало фокус программно, затем текст вводился настоящим keyboard input; позиция задавалась `Ctrl+Home` и шестью `ArrowRight`. В Advanced использованы textarea и те же клавиши. Сама команда цитирования запускалась обычным кликом, без вызова editor handle из теста. В контроле `Quote` диапазон источника задавался DOM Range; пользовательский drag выделения здесь не проверялся.

## Цепочка и первое доказанное расхождение

1. [quoteWholeMessage, views.tsx:2874](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/views.tsx#L2874-L2877) берёт оригинальный body нужного post. Выбранный текст после проверки диапазона приходит в ту же функцию `insertAttributedQuote` через свой escaping.
2. [insertAttributedQuote, :2852](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/views.tsx#L2852-L2867) корректно вычисляет автора, номер и `forumPostPath`, устанавливает reply target и передаёт результат formatter в `editor.insertText(quote)`.
3. [attributedQuoteMarkdown, quote-markdown.ts:27](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/quote-markdown.ts#L27-L43) возвращает самостоятельный фрагмент, начинающийся непосредственно с `> [↳ …]`, затем `\n>\n> body\n\n`. Сам по себе этот фрагмент корректен — это подтверждают пустые контроли.
4. [Выбор позиции, markdown-editor.tsx:388](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/markdown-editor.tsx#L388-L405) в Advanced читает textarea, в Simple — сохранённую source selection. Оба прогона вставили точно между `Alpha ` и `Omega`; неверное преобразование позиции не объясняет наблюдение.
5. **Первое расхождение:** [insertText, :921–928](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/markdown-editor.tsx#L921-L928) вычисляет `value.slice(0, selection.start) + text + value.slice(selection.end)` и сохраняет результат как новое содержимое. Начало blockquote никак не согласуется с левой границей вставки. При `[6,6]` первая строка оказывается `Alpha > [↳ …]`.
6. В Simple парсер немедленно отображает автора в прежнем `<p>` перед `<blockquote>`. Advanced показывает тот же некорректный исходник. Preview через [ForumMarkdown, :1261](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/markdown-editor.tsx#L1261-L1268) сохраняет это разделение.
7. Внутри самого blockquote нет source-link header; [isAttributedQuoteHeader](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/quote-markdown.ts#L86-L102) не распознаёт его как атрибутированную цитату. [ForumQuotedBlock](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/quote-presentation.tsx#L107-L110) поэтому не выделяет авторский header. Это следствие уже созданного Markdown, а не причина ошибки вставки.

Фактический body **одинаков** в двух основных прогонах:

```markdown
Alpha > [↳ Mira Fixture · #1](/en/topics/topic-005?post=source-005#post-source-005)
>
> The cobalt fox waits.

Omega
```

Разбор `mdast-util-from-markdown` из зависимостей пина дал `paragraph → blockquote → paragraph`; source-link принадлежит первому paragraph, а не blockquote. Это подтверждено DOM настоящего Preview, а не только отдельным парсером:

```html
<p dir="auto">Alpha &gt; <a href="/en/topics/topic-005?post=source-005#post-source-005">↳ Mira Fixture · #1</a></p>
<blockquote class="forum-quoted-block">
  <div class="forum-quote-content"><div class="forum-quote-measure">
    <p dir="auto">The cobalt fox waits.</p>
  </div></div>
</blockquote>
<p dir="auto">Omega</p>
```

DOM excerpt сокращён: опущены сгенерированный ID и защитные атрибуты ссылки. Фактическое `a.closest("blockquote") === null`. В Simple до Preview тот же авторский label отображается через защищённый `.markdown-editor-visual-link` span вне blockquote; это не действующий HTML-anchor в authoring UI.

## Запущенная матрица

| Сценарий | Результат Markdown и Preview |
|---|---|
| Advanced, `Alpha |Omega`, Quote entire message | Дефект: автор/номер/permalink вне blockquote. Cursor `[6,6]`, prefix и suffix сохранены. |
| Simple, `Alpha |Omega`, Quote entire message | Тот же body и дефект. Уже визуальный редактор показывает label вне цитаты. |
| Advanced, пустой черновик `[0,0]` | Проходит: один blockquote с автором/ссылкой внутри и полным body. |
| Simple, пустой черновик `[0,0]` | Проходит: та же корректная атрибутированная цитата. |
| Advanced, начало непустого черновика `|Alpha Omega` | Проходит: blockquote, затем исходный абзац. |
| Advanced, конец непустой строки `Alpha Omega|` | Тот же корень: `Alpha Omega> [↳ …]`; ссылка вне blockquote. |
| Advanced, начало второй строки `Alpha\n|Omega` | Проходит: маркер `>` уже находится в начале строки; attribution внутри blockquote. |
| Simple, `Alpha |Omega`, Quote выбранного `cobalt fox` | Дефект повторяется с коротким выбранным текстом, правильными автором/ссылкой и reply target. |
| Simple, после дефектной вставки Undo → Redo → Advanced → Simple | Undo возвращает `Alpha Omega`; Redo возвращает дефектный body. Оба переключения режимов сохраняют этот body побайтно; сами его не исправляют. Отправок в этом прогоне нет. |

Во всех восьми прогонах основной матрицы `parentPostId=source-005`, имя `Mira Fixture`, номер `#1` и href правильны. Исключений страницы не было. Ошибка касается положения атрибуции в структуре, не потери её текста или неверной цели ответа. Дефект сохраняется и при цитировании целого сообщения, и у проверенного выбранного текста.

## Локальное сохранение и следующее чтение

Сохранены четыре отдельных вымышленных ответа: два дефектных и два пустых контроля. Скрытый `body` редактора совпал с захваченной FormData и затем с `body.originalContent` нового post **побайтно**. Настоящий action вернул `302`; во всех четырёх записях parent — `source-005`. После reload новый `TopicView` получил свежее чтение repository и отрисовал body через продуктовый renderer.

| Сценарий | ID сохранённого вымышленного post | Ссылка автора при следующем чтении |
|---|---|---|
| Advanced mid | `b52f740c-3471-4840-853f-47abb82afb3c` | `closest("blockquote") === null` |
| Simple mid | `4fd404dd-bf09-4eb4-af2b-f62b98cc99a5` | `closest("blockquote") === null` |
| Advanced empty | `94a4a6e0-dcec-452a-838b-ff0663a70ec6` | Внутри blockquote и attribution header |
| Simple empty | `870aa8ec-93aa-4a3d-b055-3985defd772b` | Внутри blockquote и attribution header |

В каждом случае label — `↳ Mira Fixture · #1`, href — `/en/topics/topic-005?post=source-005#post-source-005`. Сам переход по ссылке не проверялся. [Action](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/app/forum/actions.server.ts#L777-L793), [writer](https://github.com/iliya1947/vico-forum/blob/00519eb6b26eee4fe212185142b5db96ca57b0f4/db/hyperdrive-forum.ts#L263-L275) и storage сохраняют полученный текст; новой ошибки или «исправления» на этом участке не наблюдалось. Preview соответствует следующему чтению, но оба показывают некорректно собранную цитату.

## Корень и направление исправления

Корень — использование общей операции буквальной вставки текста для вставки структурного Markdown-блока без проверки контекста. Formatter создаёт корректный самостоятельный blockquote, но caller/editor не обеспечивают границу перед ним. Простого совпадения source offset недостаточно: перед первым `>` уже есть обычный текст той же строки. Хвостовые `\n\n` отделяют правую часть, не исправляя левую.

Нужна единая операция вставки атрибутированного **блока** через модель документа: определить контекст source selection, разделить обычный абзац вокруг точки вставки и разместить целую цитату на допустимых границах Markdown-блока, сохранив нетронутые prefix/suffix. Оба режима и обе команды Quote должны использовать эту семантику. Разделители следует выбирать по контексту; generic `insertText` нужен и для inline-вставок, поэтому менять все его вызовы без разбора не следует.

Критерии исправления: автор/номер/permalink находятся внутри того же blockquote, что и цитируемый текст, в raw parse, Simple, Preview и свежем чтении; parent остаётся исходным post; нетронутые фрагменты сохранены; корректны пустой черновик, начало/середина/конец абзаца и выбор диапазона вместо курсора; одна операция Undo/Redo и переключение режимов не разрушают структуру. Для списков, уже вложенных цитат и технических блоков нужна явная семантика вставки, сохраняющая существующие конструкции.

Изменение CSS или перенос «похожей на attribution» ссылки renderer-ом скроет симптом, оставив неверный источник. Безусловная отправка цитаты в конец черновика игнорирует позицию пользователя. Добавление одного фиксированного префикса во все строки formatter не устанавливает корректное поведение внутри списков/кодовых блоков. Продуктовый patch в рамках этого аудита не создавался.

## Непроверенное и следующий шаг

К соседней приёмке относятся: замена непустого выделения в редакторе, курсор внутри emphasis/link/inline code, многострочный абзац, список и вложенная цитата, fenced code/table/spoiler, несколько последовательных цитат, длинная сворачиваемая цитата, RTL и Markdown-пунктуация в имени/тексте, уже открытые Preview/Split/Fullscreen и свёрнутый composer. Эти варианты здесь не объявляются пройденными. Start/end controls выполнены только в Advanced; выбранная цитата — только в Simple.

Не проверены mobile/touch, Firefox/WebKit, реальные auth/providers/translation flow, ordinary route loader и сетевой clientAction transport, Worker/PostgreSQL/Hyperdrive acceptance, сбои/повтор сохранения, live forum, CI и внешние сервисы. Положительная synthetic permission capability не является проверкой авторизации.

Доказательства вне продукта: `/workspace/scratch/quote005/results.json` (8 прогонов, SHA-256 `e63403fb1612a319fb26294c104c939752a3526add79db613e65aedb20e1df85`), `history-results.json` (история/переключение, SHA-256 `edbf9e88977fecd63b7cd8ab36e886229d404139b85b25fc5b1cd24937442f64`), `check.mjs`, `history.mjs`, `main.tsx`, `backend.ts`, `server.mjs` и screenshots Preview/readback. Ключевые исходные строки, DOM и IDs приведены непосредственно в этом отчёте.

**Следующий шаг:** исправить границы структурной вставки и повторить матрицу на новом точном SHA. На проверенном пине №005 остаётся открытым. Блокеров подготовки отчёта нет.
