import { describe, expect, it } from "vitest";
import { jsonByteLength, projectRead, readProjections } from "./read-projections";

describe("protected Admin History description allocation", () => {
  const project = (events: unknown[], maxBytes?: number) => projectRead(readProjections.read_admin_history, { events }, maxBytes);

  it("reserves every actor and target label before spending the 25-event page's remaining text on reasons", () => {
    const events = Array.from({ length: 25 }, (_, index) => ({
      eventId: "event-" + index, action: "topic.closed", targetType: "topic", targetId: "topic-" + index,
      actorId: "actor-" + index, actorLabel: ("Actor " + index + " ").padEnd(200, "a"),
      targetLabel: ("Target " + index + " ").padEnd(200, "t"),
      reason: index === 0 ? "x".repeat(2000) : "y".repeat(300),
    }));
    const input = events.map(event => ({ ...event, token: "not allowed", context: { reason: "not native" } }));
    const expected = { events: events.map((event, index) => ({
      ...event, reason: index === 0 ? event.reason : "", context: {},
    })) };
    expect(project(input)).toEqual({ projection: expected, partial: true });
    expect(input.at(-1)?.reason).toBe("y".repeat(300));
  });

  it("shortens even a short reason to the available UTF-8 bytes without changing labels or splitting a surrogate", () => {
    const base = [
      { eventId: "one", actorLabel: "Актёр", targetLabel: "🎯", reason: "" },
      { eventId: "two", actorLabel: "Другой", targetLabel: "Цель", reason: "" },
    ];
    const input = [{ ...base[0], reason: "📌tail" }, { ...base[1], reason: "z" }];
    const maxBytes = jsonByteLength({ events: base }) + 4;
    const expected = { events: [{ ...base[0], reason: "📌" }, base[1]] };
    const result = project(input, maxBytes);
    expect(result).toEqual({ projection: expected, partial: true });
    expect(jsonByteLength(result.projection)).toBe(maxBytes);
  });
});
