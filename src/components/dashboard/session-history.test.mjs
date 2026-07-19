import assert from "node:assert/strict";
import test from "node:test";

let helpers;
let data;
try {
  helpers = await import("./session-history.ts");
  data = await import("./mock-data.ts");
} catch {
  // RED: modules or exports do not exist yet.
}

test("mock sessions are valid and ordered earliest to latest", () => {
  assert.ok(helpers);
  assert.ok(data);
  const sessions = data.MOCK_TRAINING_SESSIONS;
  assert.equal(sessions.length, 4);
  assert.deepEqual(helpers.sortSessionsChronologically(sessions), sessions);

  for (const session of sessions) {
    assert.ok(Number.isFinite(Date.parse(session.startsAt)));
    assert.ok(Number.isFinite(Date.parse(session.endsAt)));
    assert.ok(helpers.getSessionDurationMinutes(session) > 0);
    assert.equal(
      helpers.getSessionDurationMinutes(session),
      (Date.parse(session.endsAt) - Date.parse(session.startsAt)) / 60_000,
    );
    assert.ok(session.gpsPoints.length >= 8);
    for (const point of session.gpsPoints) {
      assert.ok(point.x >= 0 && point.x <= 1);
      assert.ok(point.y >= 0 && point.y <= 1);
      assert.ok(point.intensity >= 0 && point.intensity <= 1);
    }
  }
});

test("adjacent navigation respects chronological boundaries", () => {
  const sessions = data.MOCK_TRAINING_SESSIONS;
  assert.deepEqual(helpers.getAdjacentSessionIds(sessions, sessions[0].id), {
    previousId: undefined,
    nextId: sessions[1].id,
  });
  assert.deepEqual(helpers.getAdjacentSessionIds(sessions, sessions[2].id), {
    previousId: sessions[1].id,
    nextId: sessions[3].id,
  });
  assert.deepEqual(helpers.getAdjacentSessionIds(sessions, sessions[3].id), {
    previousId: sessions[2].id,
    nextId: undefined,
  });
  assert.deepEqual(helpers.getAdjacentSessionIds(sessions, "missing"), {
    previousId: undefined,
    nextId: undefined,
  });
});

test("role selection and heatmap summaries are explicit", () => {
  const session = data.MOCK_TRAINING_SESSIONS[0];
  assert.equal(helpers.getSessionMetrics(session, "coach"), session.teamMetrics);
  assert.equal(helpers.getSessionMetrics(session, "player"), session.playerMetrics);
  assert.notDeepEqual(session.teamMetrics, session.playerMetrics);
  assert.match(
    helpers.buildHeatmapAccessibilityLabel(session),
    /GPS activity heatmap.*left|GPS activity heatmap.*right|GPS activity heatmap.*central/i,
  );
});
