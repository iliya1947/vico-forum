import { data, redirect, useLoaderData, type RouterContextProvider } from "react-router";
import { authSessionForRequest } from "../auth/request-context";
import { credentialReturnPath } from "../auth/credential-path";
import { CredentialView } from "../auth/credential-view";

export function headers() { return { "Cache-Control": "private, no-store" }; }

export function loader({ request, params, context }: {
  request: Request; params: { locale?: string }; context: RouterContextProvider;
}) {
  const locale = params.locale ?? "en";
  const query = new URL(request.url).searchParams;
  const returnTo = credentialReturnPath(locale, query.get("returnTo"));
  if (authSessionForRequest(context)) throw redirect(returnTo);
  // Better Auth may redirect here with arbitrary provider diagnostics. Never reflect them.
  const errors = query.getAll("error");
  const callbackError = errors.length === 1 && errors[0] === "vico_google_registration_closed" ? "google-closed" as const
    : errors.length > 0 ? "authentication" as const : null;
  return data({ locale, returnTo, callbackError },
    { headers: { "Cache-Control": "private, no-store" } });
}

export default function CredentialSignIn() {
  const data = useLoaderData<typeof loader>();
  return <CredentialView {...data} mode="sign-in" />;
}
