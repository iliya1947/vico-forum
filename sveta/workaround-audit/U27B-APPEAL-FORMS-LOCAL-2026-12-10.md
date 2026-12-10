# U27b — native и hydrated формы апелляции на жалобу

Pin 00519eb6b26eee4fe212185142b5db96ca57b0f4, Chromium. Реальные два loader, SSR, React и четыре обычных GET с вымышленным участником и reviewer. Дело/прикреплённые материалы не запрашивались; нет action, POST или записи.

- Участнику требуется Appeal argument; reviewer видит Upheld либо Overturned и обязательное Decision reasoning.
- Без JS стандартный текст проходит browser validity, кнопки активны, обычный выбранный исход попадает в FormData, обязательный operationId обеих форм пуст. Никакой native POST/HTTP исход не исполнялся.
- После гидратации ordinary click запускает штатный обработчик, обе формы заполняют UUID. Событие перехвачено до транспорта; Router idle, fetchers=0. Не утверждаем запись или квитанцию. SHA-256 d7d8630269bc2d7ca8db0cc5970f0bfb16f6288b8a2d25d9a816697d6f290f90.
