import { forumControlRequestByteLimit, readBoundedBody } from "./oauth-bounded-body.server";

// Match the control transport request ceiling, not a provider/account quota.
export const forumControlOAuthFormByteLimit = forumControlRequestByteLimit;

export async function preparseForumControlOAuthForm(request: Request): Promise<{ form: FormData; replay: Request }> {
  // Don't tee the original stream before the bound has been enforced.
  const bytes = await readBoundedBody(request, forumControlOAuthFormByteLimit);
  const headers = new Headers(request.headers);
  if (headers.has("Content-Length")) headers.set("Content-Length", String(bytes.byteLength));
  const replay = new Request(request, { body: bytes, headers });
  return { form: await replay.clone().formData(), replay };
}
