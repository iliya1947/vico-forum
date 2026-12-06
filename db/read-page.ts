export interface TimedReadCursor {
  id: string;
  createdAt: string;
}

/** A paginated query fetches one lookahead row to determine whether another page exists. */
export function takeReadPage<Row, Cursor>(
  rows: Row[], size: number | undefined, cursorFor: (row: Row) => Cursor,
) {
  if (size === undefined || rows.length <= size) return { items: rows, next: null };
  return { items: rows.slice(0, size), next: cursorFor(rows[size - 1]) };
}
