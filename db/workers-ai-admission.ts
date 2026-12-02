import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { bestEffortDiscardClient, createWebClient } from "./postgres-deadlines";
import { validUserAiPolicy, type UserAiPolicy, type ProviderReservation, type UserAiAdmission } from "../app/consultant/provider-policy.server";

type Tx = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];
const key = (s: unknown): s is string => typeof s === "string" && /^[a-f0-9]{64}$/u.test(s);

/** One stable row lock per Cloudflare account, shared by translation and AI.
 * Locks are released before inference. Limits/config changes never reset usage.
 * Ambiguous/failed provider calls remain fully charged. */
export class WorkersAiAdmissionStore implements UserAiAdmission {
  constructor(private readonly db: NodePgDatabase, private readonly policy: UserAiPolicy) {
    if (!validUserAiPolicy(policy)) throw new TypeError("Workers AI policy is not approved");
  }

  private async account<T>(account: string, operation: (tx: Tx, now: Date, day: Date) => Promise<T>): Promise<T> {
    if (!key(account)) throw new TypeError("Invalid admission key");
    return this.db.transaction(async tx => {
      await tx.execute(sql`SET LOCAL lock_timeout = '500ms'`);
      await tx.execute(sql`SET LOCAL statement_timeout = '1500ms'`);
      await tx.execute(sql`INSERT INTO workers_ai_budget (account_key, window_start)
        VALUES (${account}, date_trunc('day', clock_timestamp() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') ON CONFLICT DO NOTHING`);
      await tx.execute(sql`SELECT account_key FROM workers_ai_budget WHERE account_key=${account} FOR UPDATE`);
      const clock = (await tx.execute<{ now_ms: string; day_ms: string }>(sql`WITH clock AS MATERIALIZED (SELECT clock_timestamp() AS now)
        SELECT floor(extract(epoch FROM now)*1000)::text AS now_ms,
          floor(extract(epoch FROM (date_trunc('day', now AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'))*1000)::text AS day_ms FROM clock`)).rows[0];
      const now = new Date(Number(clock.now_ms)), day = new Date(Number(clock.day_ms));
      if (!Number.isFinite(now.getTime()) || !Number.isFinite(day.getTime()) || day.getTime() > now.getTime()) throw new Error("Invalid admission clock");
      await tx.execute(sql`UPDATE workers_ai_budget SET window_start=${day}, reserved=0, interactive=0, backfill=0, calls=0, ai_calls=0, turns=0
        WHERE account_key=${account} AND window_start < ${day}`);
      return operation(tx, now, day);
    });
  }

  async beginTurn(accountKey: string, consultationKey: string, turnKey: string): ReturnType<UserAiAdmission["beginTurn"]> {
    if (!key(consultationKey) || !key(turnKey)) return "denied";
    return this.account(accountKey, async (tx, now, day) => {
      const previous = (await tx.execute<{ completed: boolean }>(sql`SELECT completed_at IS NOT NULL AS completed FROM workers_ai_attempts
        WHERE account_key=${accountKey} AND occurrence_key=${turnKey}`)).rows[0];
      if (previous) return previous.completed ? "completed" : "in-progress";
      const budget = (await tx.execute<{ turns: number }>(sql`SELECT turns FROM workers_ai_budget WHERE account_key=${accountKey}`)).rows[0];
      if (budget.turns >= this.policy.dailyCalls) return "denied";
      const busy = await tx.execute(sql`SELECT 1 FROM workers_ai_attempts WHERE account_key=${accountKey}
        AND purpose='turn' AND consultation_key=${consultationKey} AND completed_at IS NULL AND expires_at>${now} LIMIT 1`);
      if (busy.rows.length) return "in-progress";
      const userTurns = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
        WHERE account_key=${accountKey} AND consultation_key=${consultationKey} AND purpose='turn' AND created_at>=${day}`)).rows[0].count;
      if (userTurns >= this.policy.perUserDailyCalls) return "denied";
      await tx.execute(sql`INSERT INTO workers_ai_attempts (account_key, occurrence_key, consultation_key, purpose, micro_neurons, created_at, expires_at)
        VALUES (${accountKey}, ${turnKey}, ${consultationKey}, 'turn', 0, ${now}, ${new Date(now.getTime() + 86_400_000)})`);
      await tx.execute(sql`UPDATE workers_ai_budget SET turns=turns+1 WHERE account_key=${accountKey}`);
      return "started";
    });
  }

  async endTurn(accountKey: string, turnKey: string): Promise<void> { return this.complete(accountKey, turnKey); }

  async reserve(r: ProviderReservation): Promise<boolean> {
    if (!key(r.occurrenceKey) || (r.subjectKey !== null && !key(r.subjectKey)) ||
        (r.consultationKey !== null && !key(r.consultationKey)) || (r.turnKey !== null && !key(r.turnKey)) ||
        !["query", "document", "generation", "translation"].includes(r.purpose) ||
        !Number.isSafeInteger(r.microNeurons) || r.microNeurons <= 0 || r.microNeurons > this.policy.dailyMicroNeurons ||
        (["query", "generation"].includes(r.purpose) && (!r.subjectKey || !r.consultationKey || !r.turnKey))) return false;
    return this.account(r.accountKey, async (tx, now, day) => {
      if (r.turnKey) {
        const turn = await tx.execute(sql`SELECT 1 FROM workers_ai_attempts WHERE account_key=${r.accountKey}
          AND occurrence_key=${r.turnKey} AND consultation_key=${r.consultationKey} AND purpose='turn'
          AND completed_at IS NULL AND expires_at>${now}`);
        if (!turn.rows.length) return false;
      }
      const state = (await tx.execute<{ reserved: string; interactive: string; backfill: string; calls: number; ai_calls: number }>(sql`
        SELECT reserved::text, interactive::text, backfill::text, calls, ai_calls FROM workers_ai_budget WHERE account_key=${r.accountKey}`)).rows[0];
      const interactive = r.purpose === "query" || r.purpose === "generation";
      const aiUsed = Number(state.interactive) + Number(state.backfill);
      if (state.calls >= this.policy.dailyCalls || Number(state.reserved) + r.microNeurons > this.policy.dailyMicroNeurons ||
          (r.purpose !== "translation" && state.ai_calls >= this.policy.dailyCalls - this.policy.translationReserveCalls) ||
          (r.purpose !== "translation" && aiUsed + r.microNeurons > this.policy.dailyMicroNeurons - this.policy.translationReserveMicroNeurons) ||
          (interactive && Number(state.interactive) + r.microNeurons > this.policy.interactiveMicroNeurons) ||
          (r.purpose === "document" && Number(state.backfill) + r.microNeurons > this.policy.backfillMicroNeurons)) return false;
      const active = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
        WHERE account_key=${r.accountKey} AND purpose<>'turn' AND completed_at IS NULL`)).rows[0].count;
      // Unknown outcomes retain their slot until reconciled; an expired lease
      // is not evidence that the external operation stopped.
      if (active >= this.policy.concurrency) return false;
      if (r.purpose !== "translation" && active >= this.policy.concurrency - 1) return false;
      if (r.subjectKey) {
        const used = (await tx.execute<{ count: number }>(sql`SELECT count(*)::int AS count FROM workers_ai_attempts
          WHERE account_key=${r.accountKey} AND subject_key=${r.subjectKey} AND purpose<>'turn' AND created_at>=${day}`)).rows[0].count;
        if (used >= this.policy.perUserDailyCalls) return false;
      }
      const inserted = await tx.execute(sql`INSERT INTO workers_ai_attempts
        (account_key, occurrence_key, subject_key, consultation_key, turn_key, purpose, micro_neurons, created_at, expires_at)
        VALUES (${r.accountKey}, ${r.occurrenceKey}, ${r.subjectKey}, ${r.consultationKey}, ${r.turnKey}, ${r.purpose}, ${r.microNeurons}, ${now}, ${new Date(now.getTime() + 86_400_000)})
        ON CONFLICT DO NOTHING RETURNING 1`);
      if (!inserted.rows.length) return false;
      await tx.execute(sql`UPDATE workers_ai_budget SET reserved=reserved+${r.microNeurons}, calls=calls+1, ai_calls=ai_calls+${r.purpose === "translation" ? 0 : 1},
        interactive=interactive+${interactive ? r.microNeurons : 0}, backfill=backfill+${r.purpose === "document" ? r.microNeurons : 0}
        WHERE account_key=${r.accountKey}`);
      return true;
    });
  }

  async complete(accountKey: string, occurrenceKey: string): Promise<void> {
    if (!key(accountKey) || !key(occurrenceKey)) return;
    await this.db.execute(sql`UPDATE workers_ai_attempts SET completed_at=clock_timestamp()
      WHERE account_key=${accountKey} AND occurrence_key=${occurrenceKey} AND completed_at IS NULL`);
  }

  async cleanup(limit = 100): Promise<number> {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000) throw new RangeError("Invalid cleanup limit");
    // Never remove an unresolved call and thereby release unknown concurrency.
    return (await this.db.execute(sql`WITH old AS (SELECT account_key, occurrence_key FROM workers_ai_attempts
      WHERE expires_at<clock_timestamp() AND (completed_at IS NOT NULL OR purpose='turn') ORDER BY expires_at LIMIT ${limit} FOR UPDATE SKIP LOCKED)
      DELETE FROM workers_ai_attempts a USING old WHERE a.account_key=old.account_key AND a.occurrence_key=old.occurrence_key RETURNING 1`)).rows.length;
  }
}

export function createHyperdriveUserAiAdmission(connection: string, policy: UserAiPolicy): UserAiAdmission {
  async function run<T>(operation: (store: WorkersAiAdmissionStore) => Promise<T>): Promise<T> {
    const client = createWebClient(connection);
    try { await client.connect(); return await operation(new WorkersAiAdmissionStore(drizzle(client), policy)); }
    finally { bestEffortDiscardClient(client); }
  }
  return {
    beginTurn: (a, c, t) => run(store => store.beginTurn(a, c, t)),
    endTurn: (a, t) => run(store => store.endTurn(a, t)),
    reserve: r => run(store => store.reserve(r)),
    complete: (a, o) => run(store => store.complete(a, o)),
  };
}
