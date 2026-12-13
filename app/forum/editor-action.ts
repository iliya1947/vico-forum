import { data, type ClientActionFunctionArgs } from "react-router";
import type { ForumMutationError } from "./mutations.server";
import { readBoundedFormData } from "./bounded-form";

// The Router consumes the original request to call serverAction. Only inspect the
// local copy if that call actually fails. Never re-send it or return its contents.
async function wasPublication(request: Pick<Request, "headers" | "body"> | null, params: ClientActionFunctionArgs["params"]) {
  if (!request) return false;
  try {
    const form = await readBoundedFormData(request);
    const intents = form.getAll("intent");
    if (intents.length !== 1) return false;
    return Boolean((params.topicId && (intents[0] === "reply" || intents[0] === "editPost"))
      || (params.sectionId && intents[0] === "createTopic")
      || (params.categoryId && intents[0] === "createHelpQuestion"));
  } catch { return false; }
}

/** Server faults are still thrown/logged on the server. Keep the mounted browser form on failure. */
export async function editorClientAction({ serverAction, request, params }: ClientActionFunctionArgs) {
  const submitted = request.method === "POST" ? request.clone() : null;
  try { return await serverAction(); }
  catch (error) {
    if (request.signal.aborted || (error instanceof Response && error.status >= 300 && error.status < 400)) throw error;
    const publication = await wasPublication(submitted, params);
    if (request.signal.aborted) throw error;
    return data<ForumMutationError>({error: "unexpected",
      ...(publication ? {publicationNotice: "publicationUnconfirmed" as const} : {}),
    }, {status: 500, headers: {"Cache-Control": "private, no-store"}});
  } finally {
    if (submitted?.body && !submitted.bodyUsed) void submitted.body.cancel().catch(() => {});
  }
}
