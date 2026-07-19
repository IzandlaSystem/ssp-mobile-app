// Mock data for the SSP Coach & Player dashboards (Phase 0 skeleton).
// Values are intentional placeholders — kept in one module so screens stay
// declarative and numbers stay consistent across tabs. See design spec §6.

import type { LucideIcon } from "lucide-react-native";
import type { MockTrainingSession } from "./session-history";

export type Position = "GK" | "DEF" | "MID" | "FWD";
export type PlayerStatus = "active" | "resting";

export type MockPlayer = {
  id: string;
  name: string;
  position: Position;
  status: PlayerStatus;
  weeklyLoad: number; // AU
};

export const MOCK_PLAYERS: MockPlayer[] = [
  { id: "p1",  name: "S. Mokoena",     position: "FWD", status: "active",   weeklyLoad: 2980 },
  { id: "p2",  name: "L. Adams",       position: "MID", status: "active",   weeklyLoad: 3120 },
  { id: "p3",  name: "T. Nkosi",       position: "MID", status: "active",   weeklyLoad: 3120 },
  { id: "p4",  name: "J. Pieterse",    position: "DEF", status: "active",   weeklyLoad: 2640 },
  { id: "p5",  name: "S. Kolisi",      position: "FWD", status: "active",   weeklyLoad: 2310 },
  { id: "p6",  name: "R. Dube",        position: "GK",  status: "resting",  weeklyLoad: 1820 },
  { id: "p7",  name: "K. Naidoo",      position: "DEF", status: "active",   weeklyLoad: 2750 },
  { id: "p8",  name: "M. Sithole",     position: "MID", status: "active",   weeklyLoad: 2890 },
  { id: "p9",  name: "A. van Wyk",     position: "FWD", status: "active",   weeklyLoad: 2470 },
  { id: "p10", name: "P. Mahlangu",    position: "DEF", status: "resting",  weeklyLoad: 1980 },
  { id: "p11", name: "D. Botha",       position: "MID", status: "active",   weeklyLoad: 2620 },
  { id: "p12", name: "N. Khumalo",     position: "GK",  status: "active",   weeklyLoad: 2110 },
];

export type MockTarget = {
  label: string;
  value: number;
  target: number;
  unit: string;
  delta?: string;
};

// 2×2 target cards — Coach Home (spec §6 Coach Home).
export const MOCK_TARGETS: MockTarget[] = [
  { label: "Weekly Load", value: 2840, target: 3200, unit: "AU",  delta: "+6%" },
  { label: "Distance",    value: 412,  target: 480,  unit: "km",  delta: "+3%" },
  { label: "Intensity",   value: 78,   target: 85,   unit: "%",   delta: "+2" },
  { label: "Recovery",    value: 82,   target: 100,  unit: "",    delta: "+5" },
];

// Player personal goals (spec §6 Player Dashboard).
export const MOCK_PLAYER_TARGETS: MockTarget[] = [
  { label: "Distance",  value: 38,   target: 50,   unit: "km", delta: "+4%" },
  { label: "Load",      value: 2310, target: 2800, unit: "AU", delta: "+3%" },
  { label: "Intensity", value: 80,   target: 85,   unit: "%",  delta: "+1" },
  { label: "Recovery",  value: 88,   target: 100,  unit: "",   delta: "+2" },
];

export type MockStat = {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  deltaDirection?: "up" | "down";
  icon?: LucideIcon; // screens currently map by index to icon arrays; typed for future use
};

// Coach Home "Team metrics" grid (spec §6).
export const MOCK_TEAM_METRICS: MockStat[] = [
  { label: "Total Distance",     value: "412",  unit: "km",   delta: "+3%",  deltaDirection: "up" },
  { label: "Top Speed",          value: "31.4", unit: "km/h", delta: "+0.4", deltaDirection: "up" },
  { label: "Sprints",            value: "218",  delta: "+12", deltaDirection: "up" },
  { label: "Max Acceleration",   value: "7.2",  unit: "m/s²", delta: "+0.3", deltaDirection: "up" },
  { label: "Training Load",      value: "2,840", unit: "AU" },
  { label: "Active Players",     value: "16" },
];

// Player Dashboard stat grid (spec §6 Player Dashboard).
export const MOCK_PLAYER_METRICS: MockStat[] = [
  { label: "Distance",       value: "38",   unit: "km" },
  { label: "Top Speed",      value: "29.1", unit: "km/h" },
  { label: "Training Load",  value: "2,310", unit: "AU" },
  { label: "Avg Intensity",  value: "80",   unit: "%" },
  { label: "Calories",       value: "2,480", unit: "kcal" },
  { label: "Active Time",    value: "84",   unit: "min" },
];

export type TimeRange = "day" | "week" | "month";
export type MockSeriesDatum = { label: string; value: number };

export type MockZone = { label: string; value: number }; // value is %

export const MOCK_WORKLOAD_ZONES: MockZone[] = [
  { label: "Low",  value: 32 },
  { label: "Med",  value: 41 },
  { label: "High", value: 19 },
  { label: "Max",  value: 8 },
];

export type MockAnalyticsRange = {
  meta: string;
  trainingLoad: MockSeriesDatum[];
  intensity: MockSeriesDatum[];
  distance: MockSeriesDatum[];
  workloadZones: MockZone[];
};

const series = (labels: string[], values: number[]) =>
  labels.map((label, index) => ({ label, value: values[index] }));

const analyticsRange = (
  labels: string[],
  meta: string,
  trainingLoad: number[],
  intensity: number[],
  distance: number[],
  workloadZones: MockZone[],
): MockAnalyticsRange => ({
  meta,
  trainingLoad: series(labels, trainingLoad),
  intensity: series(labels, intensity),
  distance: series(labels, distance),
  workloadZones,
});

export const MOCK_COACH_ANALYTICS: Record<TimeRange, MockAnalyticsRange> = {
  day: analyticsRange(
    ["08", "10", "12", "14", "16", "18"],
    "Today · hourly",
    [340, 510, 690, 820, 1080, 1260],
    [64, 70, 73, 77, 82, 78],
    [8, 15, 24, 35, 49, 59],
    [{ label: "Low", value: 24 }, { label: "Med", value: 46 }, { label: "High", value: 22 }, { label: "Max", value: 8 }],
  ),
  week: analyticsRange(
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    "This week · daily",
    [2100, 2400, 1950, 2800, 2600, 3100, 2840],
    [72, 74, 70, 78, 76, 82, 78],
    [55, 62, 48, 71, 66, 79, 59],
    MOCK_WORKLOAD_ZONES,
  ),
  month: analyticsRange(
    ["W1", "W2", "W3", "W4"],
    "This month · weekly",
    [2440, 2580, 2930, 2840],
    [74, 76, 81, 78],
    [347, 382, 436, 412],
    [{ label: "Low", value: 29 }, { label: "Med", value: 39 }, { label: "High", value: 23 }, { label: "Max", value: 9 }],
  ),
};

export type MockLeaderEntry = {
  field: string; // "Top Speed" | "Top Distance" | ...
  name: string;
  value: number;
  unit: string;
};

export const MOCK_LEADERBOARD: MockLeaderEntry[] = [
  { field: "Top Speed",     name: "S. Mokoena",  value: 31.4, unit: "km/h" },
  { field: "Top Distance",  name: "L. Adams",    value: 64.2, unit: "km" },
  { field: "Top Load",      name: "T. Nkosi",    value: 3120, unit: "AU" },
  { field: "Top Intensity", name: "J. Pieterse", value: 88,   unit: "%" },
];

// Coach Home "Next session" card (spec §6 Coach Home).
export type MockNextSession = {
  when: string;
  focus: string;
  squadCount: number;
};

export const MOCK_NEXT_SESSION: MockNextSession = {
  when: "Tomorrow · 16:00",
  focus: "High-intensity intervals",
  squadCount: 16,
};

// Coach Profile identity + info (spec §6 Coach Profile).
export type MockCoachProfile = {
  name: string;
  initials: string;
  role: string;
  organisation: string;
  email: string;
  phone: string;
  team: string;
};

export const MOCK_COACH_PROFILE: MockCoachProfile = {
  name: "Coach Sipho",
  initials: "CS",
  role: "Coach",
  organisation: "Izandla Academy",
  email: "coach.sipho@izandla.co.za",
  phone: "+27 82 000 0000",
  team: "Izandla Academy U21",
};

// Paired SSP-S1 device (spec §6 Coach Profile → Device).
export type MockDevice = {
  name: string;
  battery: number; // %
  lastSync: string;
  firmware: string;
};

export const MOCK_DEVICE: MockDevice = {
  name: "SSP-S1 · 00:11:22:33:44:55",
  battery: 78,
  lastSync: "2h ago",
  firmware: "v1.4.2",
};

// Team details (spec §6 Coach Profile → Team).
export type MockTeamDetails = {
  name: string;
  season: string;
  rosterSize: number;
  defaultWeeklyGoal: string;
  positionGroups: string;
};

export const MOCK_TEAM_DETAILS: MockTeamDetails = {
  name: "Izandla Academy U21",
  season: "2026",
  rosterSize: 16,
  defaultWeeklyGoal: "3,200 AU",
  positionGroups: "GK 2 · DEF 5 · MID 5 · FWD 4",
};

// Organisation details (spec §6 Coach Profile → Organisation).
export type MockOrgDetails = {
  name: string;
  memberCount: number;
  role: string;
};

export const MOCK_ORG_DETAILS: MockOrgDetails = {
  name: "Izandla Academy",
  memberCount: 24,
  role: "Coach",
};

// Player Dashboard — individual power score + identity + today's plan
// (spec §6 Player Dashboard). The 4 personal targets and 6 metric tiles live
// in MOCK_PLAYER_TARGETS / MOCK_PLAYER_METRICS above; these are the remaining
// player-dashboard constants, defined once so Player Analytics (Phase 6) can
// reuse the same numbers.
export type MockPowerScore = { score: number; delta: string };

export const MOCK_PLAYER_POWER_SCORE: MockPowerScore = {
  score: 79,
  delta: "+2",
};

// Coach Home team power score (spec §6 Coach Home). Sourced from this module
// so both dashboards pull power scores from one place (Phase 8 data hygiene).
export const MOCK_COACH_POWER_SCORE: MockPowerScore = {
  score: 87,
  delta: "+4",
};

// Player Profile — full identity/details (also used by the Dashboard greeting,
// which derives the first-name from `name`). One source of truth for the player.
export type MockPlayerProfile = {
  name: string;
  initials: string;
  role: string;
  email: string;
  phone: string;
  team: string;
  organisation: string;
};

export type MockTodayPlan = { title: string; meta: string; focus: string };

export const MOCK_TODAY_PLAN: MockTodayPlan = {
  title: "Today's session",
  meta: "Duration 45 min · High intensity",
  focus: "Focus: speed endurance · 4×400m intervals",
};

// Player personal workload zones (ordinal Low → Max), spec §6 Player Analytics.
export const MOCK_PLAYER_WORKLOAD_ZONES: MockZone[] = [
  { label: "Low",  value: 28 },
  { label: "Med",  value: 44 },
  { label: "High", value: 20 },
  { label: "Max",  value: 8 },
];

export const MOCK_PLAYER_ANALYTICS: Record<TimeRange, MockAnalyticsRange> = {
  day: analyticsRange(
    ["08", "10", "12", "14", "16", "18"],
    "Today · hourly",
    [260, 430, 610, 840, 1050, 1180],
    [66, 71, 75, 81, 84, 80],
    [0.8, 1.7, 2.9, 4.6, 6.3, 7.8],
    [{ label: "Low", value: 22 }, { label: "Med", value: 48 }, { label: "High", value: 22 }, { label: "Max", value: 8 }],
  ),
  week: analyticsRange(
    ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    "This week · daily",
    [1800, 2100, 1650, 2400, 2200, 2600, 2310],
    [74, 76, 72, 82, 78, 84, 80],
    [4, 6, 3, 8, 5, 9, 3],
    MOCK_PLAYER_WORKLOAD_ZONES,
  ),
  month: analyticsRange(
    ["W1", "W2", "W3", "W4"],
    "This month · weekly",
    [2050, 2180, 2380, 2310],
    [77, 79, 82, 80],
    [34, 36, 41, 38],
    [{ label: "Low", value: 26 }, { label: "Med", value: 43 }, { label: "High", value: 23 }, { label: "Max", value: 8 }],
  ),
};

export type CoachFeedback = {
  id: string;
  coachName: string;
  coachInitials: string;
  sessionContext?: string;
  createdAt: string;
  body: string;
};

// Local coach feedback feed for Player Analytics, newest first.
export const MOCK_COACH_FEEDBACK: CoachFeedback[] = [
  {
    id: "feedback-3",
    coachName: "Coach Sipho Dlamini",
    coachInitials: "SD",
    sessionContext: "Speed endurance · 4 × 400 m",
    createdAt: "2026-07-18T14:30:00.000Z",
    body: "Strong work through the middle reps. Keep the first 100 metres controlled so you can hold your posture and cadence in the final straight, then take the full recovery before the next effort.",
  },
  {
    id: "feedback-2",
    coachName: "Coach Lerato Molefe",
    coachInitials: "LM",
    createdAt: "2026-07-15T09:15:00.000Z",
    body: "Your acceleration mechanics are improving. Stay patient for the first three steps and drive through the ground before lifting into top speed.",
  },
  {
    id: "feedback-1",
    coachName: "Coach Sipho Dlamini",
    coachInitials: "SD",
    sessionContext: "Recovery run · 20 min",
    createdAt: "2026-07-11T16:45:00.000Z",
    body: "Good discipline keeping this session easy. Continue prioritising sleep and hydration before the next high-intensity block.",
  },
];

// Player Trainer — assigned exercises (spec §6 Player Trainer).
export type MockExercise = {
  id: string;
  name: string;
  setsReps: string;
  intensityPct: number; // 0–100
};

export const MOCK_EXERCISES: MockExercise[] = [
  { id: "e1", name: "Sprint intervals",      setsReps: "4 × 400m", intensityPct: 90 },
  { id: "e2", name: "Plyometric box jumps",  setsReps: "3 × 12",   intensityPct: 75 },
  { id: "e3", name: "Agility ladder",        setsReps: "5 min",    intensityPct: 60 },
  { id: "e4", name: "Recovery jog",          setsReps: "10 min",   intensityPct: 40 },
];

// Player Trainer — assigned coach (spec §6 Player Trainer).
export type MockAssignedCoach = {
  name: string;
  initials: string;
  team: string;
  nextSession: string;
};

export const MOCK_ASSIGNED_COACH: MockAssignedCoach = {
  name: "Coach Sipho",
  initials: "CS",
  team: "Izandla Academy U21",
  nextSession: "Tomorrow · 16:00",
};

export const MOCK_PLAYER_PROFILE: MockPlayerProfile = {
  name: "Siya Kolisi",
  initials: "SK",
  role: "Player",
  email: "siya.kolisi@izandla.co.za",
  phone: "+27 82 555 0000",
  team: "Izandla Academy U21",
  organisation: "Izandla Academy",
};

// Player Profile → Device. Mirrors `MOCK_DEVICE` shape with player-specific
// values (different MAC, higher battery, more recent sync — same firmware).
export const MOCK_PLAYER_DEVICE: MockDevice = {
  name: "SSP-S1 · 00:11:22:33:44:66",
  battery: 82,
  lastSync: "1h ago",
  firmware: "v1.4.2",
};

// Player Profile → Team. Same shape as `MOCK_TEAM_DETAILS` plus the player's
// own position. Overlapping fields kept consistent with the coach view.
export type MockPlayerTeamDetails = MockTeamDetails & {
  position: string;
};

export const MOCK_PLAYER_TEAM_DETAILS: MockPlayerTeamDetails = {
  name: "Izandla Academy U21",
  season: "2026",
  rosterSize: 16,
  defaultWeeklyGoal: "3,200 AU",
  positionGroups: "GK 2 · DEF 5 · MID 5 · FWD 4",
  position: "Midfielder",
};

// Player Profile → Organisation. Same shape as `MOCK_ORG_DETAILS` with the
// player's role. Org name + member count kept consistent with the coach view.
export const MOCK_PLAYER_ORG_DETAILS: MockOrgDetails = {
  name: "Izandla Academy",
  memberCount: 24,
  role: "Player",
};

export const MOCK_TRAINING_SESSIONS: MockTrainingSession[] = [
  {
    id: "session-2026-07-05", name: "Recovery & Possession", type: "Recovery", startsAt: "2026-07-05T09:00:00+02:00", endsAt: "2026-07-05T10:05:00+02:00", coach: "Coach Sipho Dlamini", venue: "Izandla Academy Pitch 2", intensity: "Moderate", attendance: { present: 18, expected: 20 },
    gpsPoints: [{ x: 0.18, y: 0.22, intensity: 0.42 }, { x: 0.3, y: 0.35, intensity: 0.58 }, { x: 0.43, y: 0.47, intensity: 0.76 }, { x: 0.52, y: 0.53, intensity: 0.82 }, { x: 0.61, y: 0.4, intensity: 0.68 }, { x: 0.72, y: 0.28, intensity: 0.51 }, { x: 0.39, y: 0.7, intensity: 0.61 }, { x: 0.64, y: 0.73, intensity: 0.47 }],
    teamMetrics: { distanceKm: 5.8, trainingLoadAu: 388, averageSpeedKmh: 5.4, maxSpeedKmh: 24.1, sprints: 42, highSpeedRunningM: 620, accelerations: 118, decelerations: 109, averageHeartRateBpm: 142, maxHeartRateBpm: 181, workRestRatio: "1.8:1" },
    playerMetrics: { distanceKm: 6.2, trainingLoadAu: 410, averageSpeedKmh: 5.7, maxSpeedKmh: 26.8, sprints: 7, highSpeedRunningM: 710, accelerations: 21, decelerations: 19, averageHeartRateBpm: 148, maxHeartRateBpm: 186, workRestRatio: "1.9:1" },
  },
  {
    id: "session-2026-07-09", name: "Acceleration Blocks", type: "Speed", startsAt: "2026-07-09T16:00:00+02:00", endsAt: "2026-07-09T17:20:00+02:00", coach: "Coach Lerato Molefe", venue: "Moses Mabhida Training Ground", intensity: "High", attendance: { present: 21, expected: 22 },
    gpsPoints: [{ x: 0.12, y: 0.18, intensity: 0.75 }, { x: 0.22, y: 0.29, intensity: 0.88 }, { x: 0.35, y: 0.41, intensity: 0.96 }, { x: 0.48, y: 0.51, intensity: 0.72 }, { x: 0.63, y: 0.6, intensity: 0.9 }, { x: 0.78, y: 0.7, intensity: 0.84 }, { x: 0.87, y: 0.81, intensity: 0.69 }, { x: 0.55, y: 0.25, intensity: 0.63 }],
    teamMetrics: { distanceKm: 7.1, trainingLoadAu: 612, averageSpeedKmh: 6.1, maxSpeedKmh: 31.2, sprints: 96, highSpeedRunningM: 1280, accelerations: 184, decelerations: 166, averageHeartRateBpm: 158, maxHeartRateBpm: 194, workRestRatio: "2.4:1" },
    playerMetrics: { distanceKm: 7.6, trainingLoadAu: 648, averageSpeedKmh: 6.4, maxSpeedKmh: 32.6, sprints: 12, highSpeedRunningM: 1420, accelerations: 26, decelerations: 23, averageHeartRateBpm: 164, maxHeartRateBpm: 197, workRestRatio: "2.6:1" },
  },
  {
    id: "session-2026-07-13", name: "Tactical Shape", type: "Tactical", startsAt: "2026-07-13T10:00:00+02:00", endsAt: "2026-07-13T11:35:00+02:00", coach: "Coach Sipho Dlamini", venue: "Izandla Academy Main Pitch", intensity: "Moderate", attendance: { present: 22, expected: 22 },
    gpsPoints: [{ x: 0.16, y: 0.5, intensity: 0.48 }, { x: 0.28, y: 0.31, intensity: 0.61 }, { x: 0.31, y: 0.69, intensity: 0.66 }, { x: 0.48, y: 0.42, intensity: 0.85 }, { x: 0.53, y: 0.62, intensity: 0.79 }, { x: 0.7, y: 0.33, intensity: 0.72 }, { x: 0.73, y: 0.67, intensity: 0.64 }, { x: 0.86, y: 0.5, intensity: 0.55 }],
    teamMetrics: { distanceKm: 6.6, trainingLoadAu: 472, averageSpeedKmh: 5.2, maxSpeedKmh: 27.4, sprints: 58, highSpeedRunningM: 810, accelerations: 139, decelerations: 133, averageHeartRateBpm: 149, maxHeartRateBpm: 187, workRestRatio: "2.0:1" },
    playerMetrics: { distanceKm: 6.9, trainingLoadAu: 501, averageSpeedKmh: 5.5, maxSpeedKmh: 28.9, sprints: 8, highSpeedRunningM: 895, accelerations: 22, decelerations: 21, averageHeartRateBpm: 153, maxHeartRateBpm: 190, workRestRatio: "2.1:1" },
  },
  {
    id: "session-2026-07-18", name: "High-Intensity Small-Sided Games", type: "Conditioning", startsAt: "2026-07-18T15:30:00+02:00", endsAt: "2026-07-18T17:00:00+02:00", coach: "Coach Lerato Molefe", venue: "Kings Park Outer Field", intensity: "Max", attendance: { present: 20, expected: 22 },
    gpsPoints: [{ x: 0.22, y: 0.23, intensity: 0.7 }, { x: 0.3, y: 0.48, intensity: 0.91 }, { x: 0.38, y: 0.72, intensity: 0.77 }, { x: 0.48, y: 0.35, intensity: 0.98 }, { x: 0.55, y: 0.58, intensity: 1 }, { x: 0.64, y: 0.27, intensity: 0.86 }, { x: 0.7, y: 0.52, intensity: 0.94 }, { x: 0.78, y: 0.74, intensity: 0.73 }],
    teamMetrics: { distanceKm: 8.4, trainingLoadAu: 735, averageSpeedKmh: 6.8, maxSpeedKmh: 32.8, sprints: 112, highSpeedRunningM: 1540, accelerations: 214, decelerations: 201, averageHeartRateBpm: 166, maxHeartRateBpm: 198, workRestRatio: "2.8:1" },
    playerMetrics: { distanceKm: 8.9, trainingLoadAu: 782, averageSpeedKmh: 7.1, maxSpeedKmh: 34.2, sprints: 15, highSpeedRunningM: 1710, accelerations: 31, decelerations: 29, averageHeartRateBpm: 171, maxHeartRateBpm: 201, workRestRatio: "3.0:1" },
  },
];
