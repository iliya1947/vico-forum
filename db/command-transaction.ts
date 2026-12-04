import type { Client } from "pg";

/** Trusted caller owns BEGIN/COMMIT on this exact native connection.
 * Admission runs after the domain's first locks, before effects/History.
 * Never construct from transport or browser input. */
export interface CommandTransaction {
  readonly client: Pick<Client, "query">;
  readonly admit: () => Promise<void>;
}
