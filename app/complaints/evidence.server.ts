import type { RouterContextProvider } from "react-router";
import { complaintHttpStatus, complaintPrivateHeaders } from "./queue.server";
import { deliverAttachment } from "../routes/attachment-download";

export const evidenceHeaders = {
  ...complaintPrivateHeaders, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox",
};

export async function deliverEvidence(context: RouterContextProvider,
  item: { objectKey: string; byteSize: number; fileName: string }): Promise<Response> {
  const response = await deliverAttachment(context, { ...item, detectedType: "" }, null, "protected");
  for (const [key, value] of Object.entries(evidenceHeaders)) response.headers.set(key, value);
  return response;
}

/** Resource requests send the loader's Response, not the document headers export. */
export function evidenceHttpError(error: unknown): never {
  if (error instanceof Response) {
    if (error.status >= 300 && error.status < 400) throw error;
    if (error.status >= 400 && error.status < 500) {
      const headers = new Headers(error.headers);
      for (const [key, value] of Object.entries(evidenceHeaders)) headers.set(key, value);
      throw new Response(error.body, { status: error.status, statusText: error.statusText, headers });
    }
  }
  const status = complaintHttpStatus(error);
  if (status) throw new Response("Complaint request failed", { status, headers: evidenceHeaders });
  console.error("Unexpected protected complaint evidence failure");
  throw new Response("Internal Server Error", { status: 500, headers: evidenceHeaders });
}
