const CURSOR_KEYS = ["before", "after", "post"] as const;

/**
 * A null result rejects the cursor. A null replyList rejects just the reply
 * modifiers, so a return form can still use an independently valid cursor.
 */
export function readTopicWindowQuery(search: URLSearchParams) {
  const keys = CURSOR_KEYS.filter(key => search.has(key));
  if (keys.length > 1 || keys.some(key => search.getAll(key).length !== 1)) return null;
  const cursor: (typeof CURSOR_KEYS)[number] | undefined = keys[0];
  const anchor = cursor ? search.get(cursor) : search.get("editPost");
  if ((cursor || search.has("editPost")) && (!anchor || anchor.length > 1024 || anchor.includes("\u0000"))) {
    return null;
  }
  const showReplies = search.has("replies");
  const after = search.get("afterReply");
  if ((showReplies && (cursor !== "post" || search.get("replies") !== "1" || search.getAll("replies").length !== 1))
    || (after !== null && (!showReplies || !after || after.length > 1024 || after.includes("\u0000") || search.getAll("afterReply").length !== 1))) {
    return { cursor, anchor, replyList: null };
  }
  return { cursor, anchor, replyList: showReplies ? { after } : undefined };
}
