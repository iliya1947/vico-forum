# U12a — обычная цитата, упоминания и уведомления

Pin `00519eb6b26eee4fe212185142b5db96ca57b0f4`. Настоящие quote/mention helpers и renderer parser; затем один fixture reply через `ForumService.createPost` / настоящий repository в изолированном PostgreSQL 17.5 (PGlite). Ничего не направлялось внешним людям или службам.

- `escapeSelectedQuoteMarkdown` оставил начальные решётки буквальными и сохранил разрыв строк. `attributedQuoteMarkdown` использует заданный канонический permalink; parser распознал один заголовок цитаты. Механизм выбора текста мышью/касанием не проверялся.
- Live code parser для fixture Markdown: два настоящих профильных link-упоминания одного ID дали ровно одного получателя. Профильная ссылка в цитате и в fenced code, а также простой `@word` не дали уведомлений. Имя для link label с обычными скобками сериализовано helper-ом.
- Реальные SQL rows после публикации: **одна mention notification** синтетическому адресату, **одна отдельная reply notification** автору темы. Текст прочитан обратно в точности. Повторов, вызовов внешней доставки или найденных писем здесь нет.

Открыто: выделение в браузере, saved source/translated-body quote modes, spoiler/title variants, user-block/mute/cooldown, предел 32/33, авторизация и история уведомлений между аккаунтами, реальный Worker. Продуктовый код и production не тронуты.
