# Analytics Session History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add expandable mock SportTracker session history to Coach and Player Analytics, with role-specific detail pages, GPS football-pitch heatmaps, soccer metrics, and chronological Previous/Next navigation.

**Architecture:** A shared mock dataset and pure helpers provide stable chronology, formatting, role metrics, and adjacent-session lookup. Shared Gluestack components render the Analytics section and detail content; four thin route integrations connect the shared UI to the Coach and Player Expo Router trees. The existing `react-native-svg` dependency renders the pitch without adding a chart or mapping package.

**Tech Stack:** Expo Router 56, React Native 0.85, TypeScript 6, gluestack-ui v5, NativeWind v5, Lucide, react-native-svg, Node test runner.

## Global Constraints

- Follow `docs/superpowers/specs/2026-07-19-analytics-session-history-design.md`.
- Mock data only: do not add BLE, SportTracker ingestion, Supabase, persistence, maps, editing, sharing, filters, or exports.
- Reuse semantic classes from `global.css`; do not introduce a second application palette.
- Use Gluestack components, component props before `className`, and semantic colour tokens.
- Use the locally configured gluestack MCP in this order: `get_all_components_metadata`, `select_components`, `get_selected_components_docs`. The selected set is `accordion`, `button`, `card`, `pressable`, `hstack`, `vstack`, `text`, `heading`, `icon`, `divider`, and `badge`.
- Do not use the generated Accordion animation for this section because it does not currently honor OS Reduce Motion; use the Gluestack `Pressable` with conditional content and a static chevron state.
- Every interactive target is at least 44 pt on iOS and 48 dp on Android, has an accessibility label/role/state, and is separated by at least 8 px.
- Use `react-native-svg` only for the pitch. SVG colour props are the documented last-resort exception to `className`; keep them inside the heatmap component and match existing semantic palette values.
- Preserve the dirty worktree. Stage and commit only files named by the current task.

## File Map

### Create

- `src/components/dashboard/session-history.ts` — pure session types, formatting, ordering, navigation, duration, metrics, and heatmap summary helpers.
- `src/components/dashboard/session-history.test.mjs` — behavior and mock-contract tests.
- `src/components/dashboard/SessionHistorySection.tsx` — collapsible Analytics section and tappable rows.
- `src/components/dashboard/FootballPitchHeatmap.tsx` — accessible SVG pitch and density visualization.
- `src/components/dashboard/SessionDetailScreen.tsx` — shared role-aware detail screen and boundary navigation UI.
- `src/components/dashboard/session-history-source.test.mjs` — route and Analytics integration assertions.
- `src/app/(coach)/session/[id].tsx` — Coach route adapter.
- `src/app/(player)/session/[id].tsx` — Player route adapter.

### Modify

- `src/components/dashboard/mock-data.ts` — add four deterministic mock sessions.
- `src/components/dashboard/index.ts` — export new helpers, types, and components.
- `src/app/(coach)/(tabs)/analytics.tsx` — insert Coach Sessions section before Top performers.
- `src/app/(player)/(tabs)/analytics.tsx` — insert Player Sessions section before Coach feedback.
- `src/app/(coach)/_layout.tsx` — register the Coach session detail route.
- `src/app/(player)/_layout.tsx` — register the Player session detail route.

---

### Task 1: Session data contract and chronological helpers

**Files:**
- Create: `src/components/dashboard/session-history.ts`
- Create: `src/components/dashboard/session-history.test.mjs`
- Modify: `src/components/dashboard/mock-data.ts`
- Modify: `src/components/dashboard/index.ts`

**Interfaces:**
- Produces: `SessionRole = "coach" | "player"`.
- Produces: `GpsHeatPoint = { x: number; y: number; intensity: number }`, normalized from `0` through `1`.
- Produces: `SessionMetrics` containing `distanceKm`, `trainingLoadAu`, `averageSpeedKmh`, `maxSpeedKmh`, `sprints`, `highSpeedRunningM`, `accelerations`, `decelerations`, `averageHeartRateBpm`, `maxHeartRateBpm`, and `workRestRatio`.
- Produces: `MockTrainingSession` with identity, ISO timestamps, coach, venue, intensity, attendance, GPS points, `teamMetrics`, and `playerMetrics`.
- Produces: `MOCK_TRAINING_SESSIONS: MockTrainingSession[]`, earliest to latest.
- Produces: `sortSessionsChronologically`, `getSessionById`, `getAdjacentSessionIds`, `getSessionDurationMinutes`, `getSessionMetrics`, `formatSessionDate`, `formatSessionTime`, and `buildHeatmapAccessibilityLabel`.

- [ ] **Step 1: Write the failing contract test**

Create `src/components/dashboard/session-history.test.mjs`:

```js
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
```

- [ ] **Step 2: Run the test and verify RED**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history.test.mjs
```

Expected: FAIL because `session-history.ts` and `MOCK_TRAINING_SESSIONS` do not exist.

- [ ] **Step 3: Implement the pure contract and helpers**

Create `src/components/dashboard/session-history.ts` with these exact exports and behavior:

```ts
export type SessionRole = "coach" | "player";
export type SessionIntensity = "Low" | "Moderate" | "High" | "Max";
export type GpsHeatPoint = { x: number; y: number; intensity: number };
export type SessionMetrics = {
  distanceKm: number;
  trainingLoadAu: number;
  averageSpeedKmh: number;
  maxSpeedKmh: number;
  sprints: number;
  highSpeedRunningM: number;
  accelerations: number;
  decelerations: number;
  averageHeartRateBpm: number;
  maxHeartRateBpm: number;
  workRestRatio: string;
};
export type MockTrainingSession = {
  id: string;
  name: string;
  type: string;
  startsAt: string;
  endsAt: string;
  coach: string;
  venue: string;
  intensity: SessionIntensity;
  attendance: { present: number; expected: number };
  gpsPoints: GpsHeatPoint[];
  teamMetrics: SessionMetrics;
  playerMetrics: SessionMetrics;
};

export function sortSessionsChronologically(sessions: MockTrainingSession[]) {
  return [...sessions].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
}

export function getSessionById(sessions: MockTrainingSession[], id: string) {
  return sessions.find((session) => session.id === id);
}

export function getAdjacentSessionIds(
  sessions: MockTrainingSession[],
  id: string,
) {
  const ordered = sortSessionsChronologically(sessions);
  const index = ordered.findIndex((session) => session.id === id);
  if (index < 0) return { previousId: undefined, nextId: undefined };
  return {
    previousId: ordered[index - 1]?.id,
    nextId: ordered[index + 1]?.id,
  };
}

export function getSessionDurationMinutes(session: MockTrainingSession) {
  return Math.max(
    0,
    (Date.parse(session.endsAt) - Date.parse(session.startsAt)) / 60_000,
  );
}

export function getSessionMetrics(
  session: MockTrainingSession,
  role: SessionRole,
) {
  return role === "coach" ? session.teamMetrics : session.playerMetrics;
}

export function formatSessionDate(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatSessionTime(value: string) {
  return new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function buildHeatmapAccessibilityLabel(session: MockTrainingSession) {
  const averageX =
    session.gpsPoints.reduce((sum, point) => sum + point.x * point.intensity, 0) /
    Math.max(1, session.gpsPoints.reduce((sum, point) => sum + point.intensity, 0));
  const area = averageX < 0.4 ? "left" : averageX > 0.6 ? "right" : "central";
  return `GPS activity heatmap for ${session.name}. Highest activity is concentrated in the ${area} area of the pitch.`;
}
```

- [ ] **Step 4: Add four deterministic mock sessions**

Append `MOCK_TRAINING_SESSIONS` to `mock-data.ts`, using IDs `session-2026-07-05`, `session-2026-07-09`, `session-2026-07-13`, and `session-2026-07-18`; ISO timestamps use `+02:00` and remain earliest to latest. Use the names `Recovery & Possession`, `Acceleration Blocks`, `Tactical Shape`, and `High-Intensity Small-Sided Games`. Each record supplies at least eight normalized GPS points plus complete, distinct team and player metric objects. Import `MockTrainingSession` with `import type` from `./session-history` and declare:

```ts
export const MOCK_TRAINING_SESSIONS: MockTrainingSession[] = [
  {
    id: "session-2026-07-05",
    name: "Recovery & Possession",
    type: "Recovery",
    startsAt: "2026-07-05T09:00:00+02:00",
    endsAt: "2026-07-05T10:05:00+02:00",
    coach: "Coach Sipho Dlamini",
    venue: "Izandla Academy Pitch 2",
    intensity: "Moderate",
    attendance: { present: 18, expected: 20 },
    gpsPoints: [
      { x: 0.18, y: 0.22, intensity: 0.42 }, { x: 0.3, y: 0.35, intensity: 0.58 },
      { x: 0.43, y: 0.47, intensity: 0.76 }, { x: 0.52, y: 0.53, intensity: 0.82 },
      { x: 0.61, y: 0.4, intensity: 0.68 }, { x: 0.72, y: 0.28, intensity: 0.51 },
      { x: 0.39, y: 0.7, intensity: 0.61 }, { x: 0.64, y: 0.73, intensity: 0.47 },
    ],
    teamMetrics: { distanceKm: 5.8, trainingLoadAu: 388, averageSpeedKmh: 5.4, maxSpeedKmh: 24.1, sprints: 42, highSpeedRunningM: 620, accelerations: 118, decelerations: 109, averageHeartRateBpm: 142, maxHeartRateBpm: 181, workRestRatio: "1.8:1" },
    playerMetrics: { distanceKm: 6.2, trainingLoadAu: 410, averageSpeedKmh: 5.7, maxSpeedKmh: 26.8, sprints: 7, highSpeedRunningM: 710, accelerations: 21, decelerations: 19, averageHeartRateBpm: 148, maxHeartRateBpm: 186, workRestRatio: "1.9:1" },
  },
  {
    id: "session-2026-07-09",
    name: "Acceleration Blocks",
    type: "Speed",
    startsAt: "2026-07-09T16:00:00+02:00",
    endsAt: "2026-07-09T17:20:00+02:00",
    coach: "Coach Lerato Molefe",
    venue: "Moses Mabhida Training Ground",
    intensity: "High",
    attendance: { present: 21, expected: 22 },
    gpsPoints: [
      { x: 0.12, y: 0.18, intensity: 0.75 }, { x: 0.22, y: 0.29, intensity: 0.88 },
      { x: 0.35, y: 0.41, intensity: 0.96 }, { x: 0.48, y: 0.51, intensity: 0.72 },
      { x: 0.63, y: 0.6, intensity: 0.9 }, { x: 0.78, y: 0.7, intensity: 0.84 },
      { x: 0.87, y: 0.81, intensity: 0.69 }, { x: 0.55, y: 0.25, intensity: 0.63 },
    ],
    teamMetrics: { distanceKm: 7.1, trainingLoadAu: 612, averageSpeedKmh: 6.1, maxSpeedKmh: 31.2, sprints: 96, highSpeedRunningM: 1280, accelerations: 184, decelerations: 166, averageHeartRateBpm: 158, maxHeartRateBpm: 194, workRestRatio: "2.4:1" },
    playerMetrics: { distanceKm: 7.6, trainingLoadAu: 648, averageSpeedKmh: 6.4, maxSpeedKmh: 32.6, sprints: 12, highSpeedRunningM: 1420, accelerations: 26, decelerations: 23, averageHeartRateBpm: 164, maxHeartRateBpm: 197, workRestRatio: "2.6:1" },
  },
  {
    id: "session-2026-07-13",
    name: "Tactical Shape",
    type: "Tactical",
    startsAt: "2026-07-13T10:00:00+02:00",
    endsAt: "2026-07-13T11:35:00+02:00",
    coach: "Coach Sipho Dlamini",
    venue: "Izandla Academy Main Pitch",
    intensity: "Moderate",
    attendance: { present: 22, expected: 22 },
    gpsPoints: [
      { x: 0.16, y: 0.5, intensity: 0.48 }, { x: 0.28, y: 0.31, intensity: 0.61 },
      { x: 0.31, y: 0.69, intensity: 0.66 }, { x: 0.48, y: 0.42, intensity: 0.85 },
      { x: 0.53, y: 0.62, intensity: 0.79 }, { x: 0.7, y: 0.33, intensity: 0.72 },
      { x: 0.73, y: 0.67, intensity: 0.64 }, { x: 0.86, y: 0.5, intensity: 0.55 },
    ],
    teamMetrics: { distanceKm: 6.6, trainingLoadAu: 472, averageSpeedKmh: 5.2, maxSpeedKmh: 27.4, sprints: 58, highSpeedRunningM: 810, accelerations: 139, decelerations: 133, averageHeartRateBpm: 149, maxHeartRateBpm: 187, workRestRatio: "2.0:1" },
    playerMetrics: { distanceKm: 6.9, trainingLoadAu: 501, averageSpeedKmh: 5.5, maxSpeedKmh: 28.9, sprints: 8, highSpeedRunningM: 895, accelerations: 22, decelerations: 21, averageHeartRateBpm: 153, maxHeartRateBpm: 190, workRestRatio: "2.1:1" },
  },
  {
    id: "session-2026-07-18",
    name: "High-Intensity Small-Sided Games",
    type: "Conditioning",
    startsAt: "2026-07-18T15:30:00+02:00",
    endsAt: "2026-07-18T17:00:00+02:00",
    coach: "Coach Lerato Molefe",
    venue: "Kings Park Outer Field",
    intensity: "Max",
    attendance: { present: 20, expected: 22 },
    gpsPoints: [
      { x: 0.22, y: 0.23, intensity: 0.7 }, { x: 0.3, y: 0.48, intensity: 0.91 },
      { x: 0.38, y: 0.72, intensity: 0.77 }, { x: 0.48, y: 0.35, intensity: 0.98 },
      { x: 0.55, y: 0.58, intensity: 1 }, { x: 0.64, y: 0.27, intensity: 0.86 },
      { x: 0.7, y: 0.52, intensity: 0.94 }, { x: 0.78, y: 0.74, intensity: 0.73 },
    ],
    teamMetrics: { distanceKm: 8.4, trainingLoadAu: 735, averageSpeedKmh: 6.8, maxSpeedKmh: 32.8, sprints: 112, highSpeedRunningM: 1540, accelerations: 214, decelerations: 201, averageHeartRateBpm: 166, maxHeartRateBpm: 198, workRestRatio: "2.8:1" },
    playerMetrics: { distanceKm: 8.9, trainingLoadAu: 782, averageSpeedKmh: 7.1, maxSpeedKmh: 34.2, sprints: 15, highSpeedRunningM: 1710, accelerations: 31, decelerations: 29, averageHeartRateBpm: 171, maxHeartRateBpm: 201, workRestRatio: "3.0:1" },
  },
];
```

Do not use generated/random values; screenshots and tests must be deterministic.

- [ ] **Step 5: Export the contract**

Append to `src/components/dashboard/index.ts`:

```ts
export * from "./session-history";
```

- [ ] **Step 6: Run GREEN and the existing dashboard tests**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history.test.mjs
node --experimental-strip-types --test src/components/dashboard/*.test.mjs src/components/dashboard/charts/*.test.mjs
```

Expected: all tests pass with zero failures.

- [ ] **Step 7: Commit Task 1**

```bash
git add src/components/dashboard/session-history.ts src/components/dashboard/session-history.test.mjs src/components/dashboard/mock-data.ts src/components/dashboard/index.ts
git commit -m "feat: add mock soccer session history"
```

---

### Task 2: Expandable Analytics session list

**Files:**
- Create: `src/components/dashboard/SessionHistorySection.tsx`
- Create: `src/components/dashboard/session-history-source.test.mjs`
- Modify: `src/components/dashboard/index.ts`
- Modify: `src/app/(coach)/(tabs)/analytics.tsx`
- Modify: `src/app/(player)/(tabs)/analytics.tsx`

**Interfaces:**
- Consumes: `MockTrainingSession`, `formatSessionDate`, `formatSessionTime`, and `getSessionDurationMinutes` from Task 1.
- Produces: `SessionHistorySection({ sessions, onSelect })`, where `onSelect` receives the stable session ID.

- [ ] **Step 1: Write the failing source integration test**

Create `src/components/dashboard/session-history-source.test.mjs`:

```js
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = (path) => fs.readFileSync(path, "utf8");

test("both Analytics screens expose the shared session history section", () => {
  const coach = read("src/app/(coach)/(tabs)/analytics.tsx");
  const player = read("src/app/(player)/(tabs)/analytics.tsx");
  for (const source of [coach, player]) {
    assert.match(source, /SessionHistorySection/);
    assert.match(source, /MOCK_TRAINING_SESSIONS/);
  }
  assert.match(coach, /\(coach\)\/session\/\[id\]/);
  assert.match(player, /\(player\)\/session\/\[id\]/);
});

test("session history exposes expansion and row accessibility", () => {
  const source = read("src/components/dashboard/SessionHistorySection.tsx");
  assert.match(source, /accessibilityState=\{\{ expanded/);
  assert.match(source, /accessibilityRole="button"/);
  assert.match(source, /Recorded sessions/);
  assert.match(source, /getSessionDurationMinutes/);
});
```

- [ ] **Step 2: Run the test and verify RED**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history-source.test.mjs
```

Expected: FAIL because `SessionHistorySection.tsx` and both integrations do not exist.

- [ ] **Step 3: Build `SessionHistorySection`**

Create a controlled local expanded state defaulting to `false`. Render a `Card` containing a Gluestack `Pressable` header with `accessibilityRole="button"`, `accessibilityLabel="Recorded sessions"`, `accessibilityState={{ expanded }}`, a count, and a `ChevronDown` whose class changes between normal and `rotate-180`. Conditionally render rows without animation. Each row is another Gluestack `Pressable` with `min-h-12`, a full accessible summary, `CalendarDays`, `MapPin`, and `ChevronRight` icons, semantic colours, and a `Divider` between rows.

Use this complete component:

```tsx
import React, { useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, MapPin } from "lucide-react-native";

import { Badge, BadgeText } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  formatSessionDate,
  formatSessionTime,
  getSessionDurationMinutes,
  type MockTrainingSession,
} from "./session-history";

type SessionHistorySectionProps = {
  sessions: MockTrainingSession[];
  onSelect: (sessionId: string) => void;
};

export function SessionHistorySection({
  sessions,
  onSelect,
}: SessionHistorySectionProps) {
  const [expanded, setExpanded] = useState(false);
  const rows = [...sessions].reverse();

  return (
    <Card className="overflow-hidden rounded-2xl p-0">
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel="Recorded sessions"
        accessibilityState={{ expanded }}
        className="min-h-12 flex-row items-center justify-between gap-3 px-4 py-3"
      >
        <VStack className="flex-1 gap-0.5">
          <Text size="lg" bold className="text-foreground">Sessions</Text>
          <Text size="sm" className="text-muted-foreground">
            {sessions.length} recorded sessions
          </Text>
        </VStack>
        <Icon
          as={ChevronDown}
          size="md"
          className={expanded ? "rotate-180 text-muted-foreground" : "text-muted-foreground"}
        />
      </Pressable>

      {expanded ? (
        <VStack>
          <Divider />
          {rows.map((session, index) => {
            const duration = Math.round(getSessionDurationMinutes(session));
            const label = `${session.name}. ${formatSessionDate(session.startsAt)} at ${formatSessionTime(session.startsAt)}. ${duration} minutes. ${session.venue}. ${session.intensity} intensity.`;
            return (
              <VStack key={session.id}>
                <Pressable
                  onPress={() => onSelect(session.id)}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  className="min-h-12 flex-row items-center gap-3 px-4 py-4"
                >
                  <VStack className="flex-1 gap-2">
                    <HStack className="items-start justify-between gap-2">
                      <Text size="md" bold className="flex-1 text-foreground">
                        {session.name}
                      </Text>
                      <Badge size="sm" variant="outline" action="muted">
                        <BadgeText>{session.intensity}</BadgeText>
                      </Badge>
                    </HStack>
                    <HStack className="flex-wrap items-center gap-3">
                      <HStack className="items-center gap-1">
                        <Icon as={CalendarDays} size="sm" className="text-muted-foreground" />
                        <Text size="xs" className="text-muted-foreground">
                          {formatSessionDate(session.startsAt)} · {formatSessionTime(session.startsAt)} · {duration} min
                        </Text>
                      </HStack>
                      <HStack className="items-center gap-1">
                        <Icon as={MapPin} size="sm" className="text-muted-foreground" />
                        <Text size="xs" className="text-muted-foreground">{session.venue}</Text>
                      </HStack>
                    </HStack>
                  </VStack>
                  <Icon as={ChevronRight} size="md" className="text-muted-foreground" />
                </Pressable>
                {index < rows.length - 1 ? <Divider /> : null}
              </VStack>
            );
          })}
        </VStack>
      ) : null}
    </Card>
  );
}
```

Rows display `formatSessionDate`, `formatSessionTime`, rounded duration minutes, venue, and intensity. Render newest first with `[...sessions].reverse()` while preserving Task 1's chronological source order for detail navigation.

- [ ] **Step 4: Integrate Coach Analytics**

Import `router`, `SessionHistorySection`, and `MOCK_TRAINING_SESSIONS`. Insert before Top performers:

```tsx
<FadeIn delay={0.32}>
  <SessionHistorySection
    sessions={MOCK_TRAINING_SESSIONS}
    onSelect={(id) =>
      router.push({ pathname: "/(coach)/session/[id]", params: { id } })
    }
  />
</FadeIn>
```

Move Top performers to the next delay so ordering remains deterministic.

- [ ] **Step 5: Integrate Player Analytics**

Import `router`, `SessionHistorySection`, and `MOCK_TRAINING_SESSIONS`. Insert before Coach feedback:

```tsx
<FadeIn delay={0.4}>
  <SessionHistorySection
    sessions={MOCK_TRAINING_SESSIONS}
    onSelect={(id) =>
      router.push({ pathname: "/(player)/session/[id]", params: { id } })
    }
  />
</FadeIn>
```

Move Coach feedback to the next delay.

- [ ] **Step 6: Export, run GREEN, and lint touched UI**

Add:

```ts
export { SessionHistorySection } from "./SessionHistorySection";
```

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history-source.test.mjs
npx eslint src/components/dashboard/SessionHistorySection.tsx 'src/app/(coach)/(tabs)/analytics.tsx' 'src/app/(player)/(tabs)/analytics.tsx'
```

Expected: test and ESLint exit 0.

- [ ] **Step 7: Commit Task 2**

```bash
git add src/components/dashboard/SessionHistorySection.tsx src/components/dashboard/session-history-source.test.mjs src/components/dashboard/index.ts 'src/app/(coach)/(tabs)/analytics.tsx' 'src/app/(player)/(tabs)/analytics.tsx'
git commit -m "feat: add analytics session lists"
```

---

### Task 3: Accessible pitch heatmap and shared detail screen

**Files:**
- Create: `src/components/dashboard/FootballPitchHeatmap.tsx`
- Create: `src/components/dashboard/SessionDetailScreen.tsx`
- Modify: `src/components/dashboard/index.ts`
- Modify: `src/components/dashboard/session-history-source.test.mjs`

**Interfaces:**
- Consumes: all Task 1 helpers and `MOCK_TRAINING_SESSIONS`.
- Produces: `FootballPitchHeatmap({ session })`.
- Produces: `SessionDetailScreen({ role, sessionId, onBack, onNavigate })`.

- [ ] **Step 1: Extend the failing source test**

Append:

```js
test("detail UI includes bounded navigation, heatmap legend, and role metrics", () => {
  const detail = read("src/components/dashboard/SessionDetailScreen.tsx");
  const heatmap = read("src/components/dashboard/FootballPitchHeatmap.tsx");
  assert.match(detail, /Previous/);
  assert.match(detail, /Next/);
  assert.match(detail, /isDisabled=\{!previousId\}/);
  assert.match(detail, /isDisabled=\{!nextId\}/);
  assert.match(detail, /getSessionMetrics/);
  assert.match(heatmap, /buildHeatmapAccessibilityLabel/);
  assert.match(heatmap, /Low/);
  assert.match(heatmap, /High/);
});
```

- [ ] **Step 2: Run the test and verify RED**

Run the source test. Expected: FAIL because both detail components are absent.

- [ ] **Step 3: Implement the heatmap**

Create `FootballPitchHeatmap.tsx`:

```tsx
import React from "react";
import Svg, { Circle, Line, Rect } from "react-native-svg";

import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import {
  buildHeatmapAccessibilityLabel,
  type MockTrainingSession,
} from "./session-history";

// ponytail: react-native-svg cannot consume NativeWind semantic classes;
// these values mirror the existing primary, warning, and destructive tokens.
const HEAT = { low: "#22C55E", medium: "#F59E0B", high: "#EF4444" };
const PITCH = { field: "#166534", marking: "#FFFFFF" };

function heatColor(intensity: number) {
  return intensity >= 0.8 ? HEAT.high : intensity >= 0.55 ? HEAT.medium : HEAT.low;
}

export function FootballPitchHeatmap({ session }: { session: MockTrainingSession }) {
  return (
    <Card className="rounded-2xl p-4">
      <VStack className="gap-3">
        <VStack className="gap-1">
          <Text size="lg" bold className="text-foreground">GPS activity</Text>
          <Text size="sm" className="text-muted-foreground">
            Relative movement density across the pitch
          </Text>
        </VStack>
        <Svg
          width="100%"
          height={220}
          viewBox="0 0 100 64"
          accessible
          accessibilityRole="image"
          accessibilityLabel={buildHeatmapAccessibilityLabel(session)}
        >
          <Rect x="1" y="1" width="98" height="62" rx="2" fill={PITCH.field} stroke={PITCH.marking} strokeWidth="0.7" />
          <Line x1="50" y1="1" x2="50" y2="63" stroke={PITCH.marking} strokeWidth="0.7" />
          <Circle cx="50" cy="32" r="8" fill="none" stroke={PITCH.marking} strokeWidth="0.7" />
          <Circle cx="50" cy="32" r="0.8" fill={PITCH.marking} />
          <Rect x="1" y="15" width="16" height="34" fill="none" stroke={PITCH.marking} strokeWidth="0.7" />
          <Rect x="83" y="15" width="16" height="34" fill="none" stroke={PITCH.marking} strokeWidth="0.7" />
          <Rect x="1" y="23" width="6" height="18" fill="none" stroke={PITCH.marking} strokeWidth="0.7" />
          <Rect x="93" y="23" width="6" height="18" fill="none" stroke={PITCH.marking} strokeWidth="0.7" />
          {session.gpsPoints.map((point, index) => (
            <Circle
              key={`${session.id}-${index}`}
              cx={point.x * 100}
              cy={point.y * 64}
              r={3 + point.intensity * 8}
              fill={heatColor(point.intensity)}
              opacity={0.25 + point.intensity * 0.5}
            />
          ))}
        </Svg>
        <HStack className="items-center justify-center gap-2" accessible accessibilityLabel="Heat intensity legend from low to high">
          <Text size="xs" className="text-muted-foreground">Low</Text>
          <HStack className="h-2 w-8 rounded-full bg-primary" />
          <HStack className="h-2 w-8 rounded-full bg-warning" />
          <HStack className="h-2 w-8 rounded-full bg-destructive" />
          <Text size="xs" className="text-muted-foreground">High</Text>
        </HStack>
      </VStack>
    </Card>
  );
}
```

- [ ] **Step 4: Implement `SessionDetailScreen`**

Create `SessionDetailScreen.tsx` with this complete implementation:

```tsx
import React from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, FileQuestion, MapPin, UserRound, Users } from "lucide-react-native";

import { Button, ButtonGroup, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

import { DashboardScreen } from "./DashboardScreen";
import { EmptyState } from "./EmptyState";
import { FootballPitchHeatmap } from "./FootballPitchHeatmap";
import { InfoRow } from "./InfoRow";
import { MetricStrip, type MetricStripItem } from "./MetricStrip";
import { ScreenHeader } from "./ScreenHeader";
import { SettingsGroup } from "./SettingsGroup";
import { MOCK_TRAINING_SESSIONS } from "./mock-data";
import {
  formatSessionDate,
  formatSessionTime,
  getAdjacentSessionIds,
  getSessionById,
  getSessionDurationMinutes,
  getSessionMetrics,
  type SessionRole,
} from "./session-history";

type SessionDetailScreenProps = {
  role: SessionRole;
  sessionId: string;
  onBack: () => void;
  onNavigate: (sessionId: string) => void;
};

export function SessionDetailScreen({ role, sessionId, onBack, onNavigate }: SessionDetailScreenProps) {
  const session = getSessionById(MOCK_TRAINING_SESSIONS, sessionId);
  if (!session) {
    return (
      <DashboardScreen header={<ScreenHeader title="Session" onBack={onBack} />}>
        <EmptyState icon={FileQuestion} title="Session unavailable" subtitle="This mock session could not be found." />
      </DashboardScreen>
    );
  }

  const { previousId, nextId } = getAdjacentSessionIds(MOCK_TRAINING_SESSIONS, session.id);
  const metrics = getSessionMetrics(session, role);
  const items: MetricStripItem[] = [
    { id: "distance", label: "Total distance", value: metrics.distanceKm.toFixed(1), unit: "km" },
    { id: "load", label: "Training load", value: String(metrics.trainingLoadAu), unit: "AU" },
    { id: "average-speed", label: "Average speed", value: metrics.averageSpeedKmh.toFixed(1), unit: "km/h" },
    { id: "max-speed", label: "Maximum speed", value: metrics.maxSpeedKmh.toFixed(1), unit: "km/h" },
    { id: "sprints", label: "Sprints", value: String(metrics.sprints) },
    { id: "high-speed", label: "High-speed running", value: String(metrics.highSpeedRunningM), unit: "m" },
    { id: "accelerations", label: "Accelerations", value: String(metrics.accelerations) },
    { id: "decelerations", label: "Decelerations", value: String(metrics.decelerations) },
    { id: "average-heart-rate", label: "Average heart rate", value: String(metrics.averageHeartRateBpm), unit: "bpm" },
    { id: "max-heart-rate", label: "Maximum heart rate", value: String(metrics.maxHeartRateBpm), unit: "bpm" },
    { id: "work-rest", label: "Work-to-rest ratio", value: metrics.workRestRatio },
  ];

  return (
    <DashboardScreen
      header={<ScreenHeader title={session.name} subtitle={role === "coach" ? "Team session" : "Your session"} onBack={onBack} />}
    >
      <VStack className="gap-6 pt-2">
        <ButtonGroup flexDirection="row" space="sm" className="w-full">
          <Button variant="outline" size="lg" className="min-h-12 flex-1" isDisabled={!previousId} onPress={() => previousId && onNavigate(previousId)} accessibilityLabel="Previous session">
            <ButtonIcon as={ArrowLeft} />
            <ButtonText>Previous</ButtonText>
          </Button>
          <Button variant="outline" size="lg" className="min-h-12 flex-1" isDisabled={!nextId} onPress={() => nextId && onNavigate(nextId)} accessibilityLabel="Next session">
            <ButtonText>Next</ButtonText>
            <ButtonIcon as={ArrowRight} />
          </Button>
        </ButtonGroup>

        <SettingsGroup title="Session details">
          <InfoRow icon={CalendarDays} label="Date" value={formatSessionDate(session.startsAt)} />
          <InfoRow icon={Clock3} label="Start" value={formatSessionTime(session.startsAt)} />
          <InfoRow icon={Clock3} label="End" value={formatSessionTime(session.endsAt)} />
          <InfoRow icon={Clock3} label="Duration" value={String(Math.round(getSessionDurationMinutes(session)))} valueSuffix="min" />
          <InfoRow label="Session type" value={session.type} />
          <InfoRow icon={MapPin} label="Venue" value={session.venue} />
          <InfoRow icon={UserRound} label="Coach" value={session.coach} />
          {role === "coach" ? <InfoRow icon={Users} label="Attendance" value={`${session.attendance.present}/${session.attendance.expected}`} /> : null}
        </SettingsGroup>

        <FootballPitchHeatmap session={session} />
        <VStack className="gap-3">
          <Text size="lg" bold className="text-foreground">Soccer metrics</Text>
          <MetricStrip items={items} />
        </VStack>
        <Text size="xs" className="text-center text-muted-foreground">
          Mock SportTracker session · GPS visualization for preview
        </Text>
      </VStack>
    </DashboardScreen>
  );
}
```

- [ ] **Step 5: Export and run GREEN**

Add:

```ts
export { FootballPitchHeatmap } from "./FootballPitchHeatmap";
export { SessionDetailScreen } from "./SessionDetailScreen";
```

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history.test.mjs src/components/dashboard/session-history-source.test.mjs
npx eslint src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/SessionDetailScreen.tsx
```

Expected: tests and ESLint exit 0.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/components/dashboard/FootballPitchHeatmap.tsx src/components/dashboard/SessionDetailScreen.tsx src/components/dashboard/index.ts src/components/dashboard/session-history-source.test.mjs
git commit -m "feat: add soccer session detail UI"
```

---

### Task 4: Role-specific detail routes

**Files:**
- Create: `src/app/(coach)/session/[id].tsx`
- Create: `src/app/(player)/session/[id].tsx`
- Modify: `src/app/(coach)/_layout.tsx`
- Modify: `src/app/(player)/_layout.tsx`
- Modify: `src/components/dashboard/session-history-source.test.mjs`

**Interfaces:**
- Consumes: `SessionDetailScreen` from Task 3.
- Produces: `/\(coach\)/session/[id]` and `/\(player\)/session/[id]` detail destinations.

- [ ] **Step 1: Extend the failing route test**

Append:

```js
test("role routes supply stable role and replace adjacent session IDs", () => {
  const coach = read("src/app/(coach)/session/[id].tsx");
  const player = read("src/app/(player)/session/[id].tsx");
  assert.match(coach, /role="coach"/);
  assert.match(player, /role="player"/);
  for (const source of [coach, player]) {
    assert.match(source, /useLocalSearchParams/);
    assert.match(source, /router\.replace/);
    assert.match(source, /router\.back/);
  }
});
```

- [ ] **Step 2: Run the test and verify RED**

Run the source test. Expected: FAIL because route files do not exist.

- [ ] **Step 3: Add the Coach adapter**

Create `src/app/(coach)/session/[id].tsx`:

```tsx
import React from "react";
import { router, useLocalSearchParams } from "expo-router";

import { SessionDetailScreen } from "../../../components/dashboard";

export default function CoachSessionDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");
  return (
    <SessionDetailScreen
      role="coach"
      sessionId={sessionId}
      onBack={() => router.back()}
      onNavigate={(nextId) =>
        router.replace({
          pathname: "/(coach)/session/[id]",
          params: { id: nextId },
        })
      }
    />
  );
}
```

- [ ] **Step 4: Add the Player adapter**

Create `src/app/(player)/session/[id].tsx`:

```tsx
import React from "react";
import { router, useLocalSearchParams } from "expo-router";

import { SessionDetailScreen } from "../../../components/dashboard";

export default function PlayerSessionDetailRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(id) ? (id[0] ?? "") : (id ?? "");
  return (
    <SessionDetailScreen
      role="player"
      sessionId={sessionId}
      onBack={() => router.back()}
      onNavigate={(nextId) =>
        router.replace({
          pathname: "/(player)/session/[id]",
          params: { id: nextId },
        })
      }
    />
  );
}
```

- [ ] **Step 5: Register both push routes**

Add after each layout's `(tabs)` screen:

```tsx
<Stack.Screen name="session/[id]" />
```

- [ ] **Step 6: Run GREEN and route compilation checks**

Run:

```bash
node --experimental-strip-types --test src/components/dashboard/session-history-source.test.mjs
npx eslint 'src/app/(coach)/session/[id].tsx' 'src/app/(player)/session/[id].tsx' 'src/app/(coach)/_layout.tsx' 'src/app/(player)/_layout.tsx'
npx tsc --noEmit
```

Expected: source test and ESLint exit 0. TypeScript must introduce no new errors; compare any existing generated-component errors against the recorded baseline.

- [ ] **Step 7: Commit Task 4**

```bash
git add 'src/app/(coach)/session/[id].tsx' 'src/app/(player)/session/[id].tsx' 'src/app/(coach)/_layout.tsx' 'src/app/(player)/_layout.tsx' src/components/dashboard/session-history-source.test.mjs
git commit -m "feat: route session details by role"
```

---

### Task 5: Full verification and visual walkthrough

**Files:**
- Modify only if a verification failure requires a scoped fix in the files above.
- Update: `docs/superpowers/plans/2026-07-19-analytics-session-history.md` by checking completed boxes as work proceeds.

- [ ] **Step 1: Run focused and full automated checks**

```bash
node --experimental-strip-types --test src/components/dashboard/*.test.mjs src/components/dashboard/charts/*.test.mjs
npm run test:protocol
npm run lint
npx tsc --noEmit
npx expo export --platform web
git diff --check
```

Expected: dashboard and protocol tests pass, lint passes, web export succeeds, and `git diff --check` is clean. TypeScript must show no feature-file errors; document any unchanged generated gluestack baseline errors exactly.

- [ ] **Step 2: Refresh the running Expo application**

Keep the existing Metro, iPhone 17 simulator, and Pixel 9 emulator alive. Check `http://127.0.0.1:8092/status`; if that server is unavailable, start `npx expo start --clear --port 8093`, then open the resulting URL on both devices.

- [ ] **Step 3: Verify Coach flow on iOS and Android**

Open Coach Analytics, expand Sessions, inspect all four newest-first rows, open each row, and verify:

- Native back returns to Analytics.
- Previous moves earlier; Next moves later.
- Previous is disabled on `session-2026-07-05`.
- Next is disabled on `session-2026-07-18`.
- Attendance and team metrics render.
- Pitch, heat density, and Low/High legend are visible without clipping.

- [ ] **Step 4: Verify Player flow on iOS and Android**

Repeat the flow and confirm Player metrics differ from team aggregates and attendance is absent.

- [ ] **Step 5: Verify appearance and accessibility**

Capture and inspect at least one Coach and one Player detail screenshot in light and dark modes on iPhone 17, plus Coach and Player details on Android. Check large text, reduced motion, safe areas, 48 dp buttons, accessible disabled states, and scroll clearance above native tabs/home indicator.

- [ ] **Step 6: Review the final diff**

```bash
git status --short
git diff --stat
git diff -- src/components/dashboard 'src/app/(coach)' 'src/app/(player)'
```

Expected: only intended session-history implementation and pre-existing user changes are present; no unrelated cleanup is included.

- [ ] **Step 7: Commit any verification-only fixes**

Stage only the exact files fixed and commit:

```bash
git commit -m "fix: polish session history across platforms"
```

Skip this commit if no fixes were required.

## Continuation Checklist

- [ ] Task 1 RED observed
- [ ] Task 1 GREEN observed and mock contract committed
- [ ] Task 2 RED observed
- [ ] Task 2 GREEN observed and Analytics list committed
- [ ] Task 3 RED observed
- [ ] Task 3 GREEN observed and detail UI committed
- [ ] Task 4 RED observed
- [ ] Task 4 GREEN observed and role routes committed
- [ ] Full dashboard tests pass
- [ ] Protocol tests pass
- [ ] Lint passes
- [ ] TypeScript has no new feature errors
- [ ] Expo web export succeeds
- [ ] Coach iOS walkthrough passes
- [ ] Player iOS walkthrough passes
- [ ] Coach Android walkthrough passes
- [ ] Player Android walkthrough passes
- [ ] Light/dark, Dynamic Type, reduced-motion, safe-area review passes
- [ ] Final diff contains no unrelated edits
