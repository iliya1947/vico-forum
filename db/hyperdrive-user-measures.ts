import { createWebPool, bestEffortDiscardClient, isPostgresConnectionTimeout, isPostgresQueryTimeout } from "./postgres-deadlines";
import { isPostgresAvailabilityFailure } from "../app/localization/persistent-registry";
import { AccountStateUnavailableError } from "./account-state";
import { PostgresUserMeasuresRepository, UserMeasuresService,
  type CreateUserMeasureInput, type ChangeUserMeasureInput, type LiftUserMeasureInput,
  type SubmitUserMeasureAppealInput, type ResolveUserMeasureAppealInput } from "./user-measures";
import { PostgresUserMeasureReader } from "./user-measure-read";
import type { UserMeasureCapability } from "../app/measures/request-context";

export class UserMeasuresUnavailableError extends Error {}

function unavailable(error: unknown): boolean {
  const seen = new Set<unknown>();
  let current = error;
  while (current && (typeof current === "object" || typeof current === "function") && !seen.has(current)) {
    seen.add(current);
    if (current instanceof AccountStateUnavailableError ||
      isPostgresAvailabilityFailure(current) ||
      isPostgresConnectionTimeout(current) || isPostgresQueryTimeout(current)) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** One bounded PostgreSQL pool per operation, including fresh active-session permission resolution. */
export function createHyperdriveUserMeasures(connectionString: string, ownerUserId?: string):
  UserMeasureCapability & Pick<PostgresUserMeasureReader, "adminTargetMeasuresPage" | "adminDetailExcerpt"> {
  async function run<T>(operation: (reader: PostgresUserMeasureReader, service: UserMeasuresService) => Promise<T>) {
    const pool = createWebPool(connectionString);
    try {
      return await operation(
        new PostgresUserMeasureReader(pool, ownerUserId),
        new UserMeasuresService(new PostgresUserMeasuresRepository(pool, ownerUserId)),
      );
    } catch (error) {
      if (unavailable(error)) throw new UserMeasuresUnavailableError("User measures unavailable", { cause: error });
      throw error;
    } finally {
      bestEffortDiscardClient(pool);
    }
  }
  return {
    ownList: subjectId => run(reader => reader.ownList(subjectId)),
    activeRestrictions: subjectId => run(reader => reader.activeRestrictions(subjectId)),
    ownDetail: (subjectId, measureId) => run(reader => reader.ownDetail(subjectId, measureId)),
    adminTarget: (actorId, targetId) => run(reader => reader.adminTarget(actorId, targetId)),
    adminTargetMeasuresPage: (actorId, targetId, before) => run(reader => reader.adminTargetMeasuresPage(actorId, targetId, before)),
    adminPendingAppeals: (actorId, page) => run(reader => reader.adminPendingAppeals(actorId, page)),
    adminDetail: (actorId, measureId) => run(reader => reader.adminDetail(actorId, measureId)),
    adminDetailExcerpt: (actorId, measureId) => run(reader => reader.adminDetailExcerpt(actorId, measureId)),
    create: (input: CreateUserMeasureInput) => run((_, service) => service.create(input)),
    change: (input: ChangeUserMeasureInput) => run((_, service) => service.change(input)),
    lift: (input: LiftUserMeasureInput) => run((_, service) => service.lift(input)),
    submitAppeal: (input: SubmitUserMeasureAppealInput) => run((_, service) => service.submitAppeal(input)),
    resolveAppeal: (input: ResolveUserMeasureAppealInput) => run((_, service) => service.resolveAppeal(input)),
  };
}
