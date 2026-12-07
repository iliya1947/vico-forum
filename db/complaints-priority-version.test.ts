import { describe, expect, it, vi } from "vitest";
import { ComplaintsService } from "./complaints-service";
import { ComplaintInputError } from "./complaints-domain";

function setup() {
  const changePriority = vi.fn(async () => ({ status: "updated" }));
  const service = new ComplaintsService({ changePriority } as never,
    { forUser: () => ({ has: async () => true }) } as never);
  return { service, changePriority };
}
const command = { caseId: "case-one", operationId: "operation-one", priority: 2 as const };
describe("complaint priority version domain", () => {
  it.each([1, 2147483647])("passes representable version %i to the repository unchanged", async expectedVersion => {
    const { service, changePriority } = setup();
    await expect(service.changePriority("reviewer-one", { ...command, expectedVersion }))
      .resolves.toEqual({ status: "updated" });
    expect(changePriority).toHaveBeenCalledExactlyOnceWith("reviewer-one", { ...command, expectedVersion });
  });
  it.each([0, 1.5, 2147483648])("rejects out-of-domain version %s before repository work", async expectedVersion => {
    const { service, changePriority } = setup();
    await expect(service.changePriority("reviewer-one", { ...command, expectedVersion }))
      .rejects.toBeInstanceOf(ComplaintInputError);
    expect(changePriority).not.toHaveBeenCalled();
  });
});
