/** Local acceptance entrypoint only; never referenced by the production config. */
import { createApplication } from "../../../workers/app";
import { browserQueryFixture } from "./fixture";

const app = createApplication(undefined, undefined, browserQueryFixture);
export default {
  fetch(request: Request, env: Parameters<typeof app.fetch>[1], context?: Parameters<typeof app.fetch>[2]) {
    const origin = "http://127.0.0.1:4242";
    if (new URL(request.url).origin !== origin ||
        (env as { BETTER_AUTH_URL?: string }).BETTER_AUTH_URL !== origin) {
      return new Response("Local fixture only", { status: 403 });
    }
    return app.fetch(request, env, context);
  },
};
