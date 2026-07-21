# SSP Sports Tracker: API Protocol & Tech Stack Design

This document specifies the architecture, technology stack, and API protocols for the **SSP Sports Tracker** ecosystem across three surfaces:

1. **Expo Mobile App** (`SSP-Mobile-App`) — BLE companion for SSP-S1 (Nordic Thingy:91X / nRF9151).
2. **Next.js Web App** (`IzandlaSystem/SSP-Software`) — Coach / Admin / Athlete portal.
3. **API Gateway** — a single self-hosted **Hono** service that is the *only* API surface either client may call. Clients never touch PostgREST or tables directly.

> **Status legend:** ✅ exists in production · 🟡 proposed / not yet built · 🔴 mismatch with prior version of this doc, now corrected.
>
> **Migration drift is assumed fixed** (live DB and `SSP-Software/supabase/migrations` reconciled to `m001`–`m008` + the grant) — see §8 open question 1.

This revision was produced by auditing the **live Supabase project** (28 public tables, 9 migrations, RLS on every table) and the **SSP-Software** web repo, then defining a single gateway contract on top of that schema.

---

## 1. System Architecture Overview

```mermaid
graph TD
    Expo[Expo Mobile App]
    Next[Next.js Coach Web App]

    subgraph Gateway ["SSP API Gateway (single self-hosted Hono service)"]
        Hono["Hono app<br/>routes/* mounted in index.ts<br/>Zod validation + hono/client types"]
    end

    subgraph Supabase ["Supabase Cloud Platform"]
        Auth["Supabase Auth (JWT + app_metadata.roles)"]
        DB[(PostgreSQL + RLS)]
        Storage[("Supabase Storage<br/>🔴 no buckets yet")]
        Realtime["Supabase Realtime (Broadcast/Presence)"]
    end

    Thingy[SSP-S1 Device / Thingy:91X] -- BLE GATT --> Expo

    Expo -- "HTTPS + Bearer JWT (hono/client)" --> Hono
    Next -- "HTTPS + Bearer JWT (hono/client)" --> Hono
    Hono -- verify JWT --> Auth
    Hono -- "service-role / user-JWT writes" --> DB
    Hono -- presigned URLs --> Storage
    Hono -- enqueue parse --> DB

    Expo -- live telemetry broadcast --> Realtime
    Next -- live visuals <-- Realtime
    Storage -- object trigger --> DB
```

**The rule:** every read/write from both apps goes through the gateway. The gateway is the only thing that talks to Postgres/Storage. RLS remains enabled as a defense-in-depth backstop behind the gateway.

### 1.1 What is deployed today vs. proposed

| Component | Status | Notes |
| :--- | :--- | :--- |
| Supabase Postgres + RLS (28 tables) | ✅ | RLS on every public table; policies in m006/m007. |
| Supabase Auth (email + JWT) | ✅ | Roles in `app_metadata.roles`; web `proxy.ts` reads them. |
| Web app Supabase clients (`@supabase/ssr`) | ✅ today | Will be **replaced by `hono/client`** calls to the gateway. |
| Role-gated routing (5 roles) | ✅ | `src/lib/auth/roles.ts` matches DB `roles` table. |
| **SSP API Gateway (Hono, self-hosted)** | 🟡 | The single API surface defined in §4. To build. |
| Supabase Storage buckets | 🔴 | 0 buckets. Telemetry blob upload needs `session-telemetry` bucket. |
| Public RPC functions / parse worker | 🔴 | 0 functions. Phase 3. |
| PostGIS / pg_cron / pgvector | 🔴 | Not installed. Needed for heatmap + cron aggregations. |
| `session_telemetry_points` table | 🟡 | Proposed §3.3; not present. |
| Realtime broadcast channels | 🟡 | Protocol §4.3; not wired yet. |

### 1.2 Cross-repo items to resolve (drift assumed fixed separately)

- **`hasTeamAccess()` in the web app is a stub** (`src/lib/auth/roles.ts`: "team assignment data is not yet wired in Sprint 3"). Team-scoped authorization must be implemented against `team_memberships` — and the gateway enforces it server-side regardless.
- **Web dashboards run on mock data** (`src/data/mock*.ts`). They will be re-pointed at gateway routes, not at Supabase directly.

---

## 2. Suggested Tech Stack

A **unified TypeScript stack** with Hono as the single API gateway.

### 2.1 In use today (keep on the clients)

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Web | **Next.js 16** (App Router) + React 19 + Tailwind v4 | Already on Vercel. Will call the gateway via `hono/client` instead of `@supabase/ssr`. |
| Mobile | **Expo SDK 56** + React Native 0.85 + expo-router + NativeWind v5 | BLE needs a native dev client (`expo run:ios`). |
| Auth | **Supabase Auth** | Issues the JWT the gateway verifies; `app_metadata.roles` drives authorization. |
| Data viz | **Recharts** (web) | Already a dependency. |
| Icons / motion | `lucide-react` (web), `lucide-react-native` + `@legendapp/motion` (mobile) | Consistent across surfaces. |

### 2.2 The API Gateway (to build)

| Layer | Choice | Why |
| :--- | :--- | :--- |
| Framework | **Hono** | Ultra-light, TypeScript-native, runs on any runtime. One app = one gateway = one entry point. |
| Runtime / host | **Vercel Edge Runtime** via `hono/vercel` | One catch-all route (`api/[[...route]].ts`) handles all paths through the Hono router — single gateway entry, no Dockerfile, global edge cold starts. Falls back to Node 20 runtime only if a dependency needs Node APIs. `hono/vercel` is built into Hono — there is no separate `@hono/vercel` package. |
| Type contract | **`hono/client`** | The route definitions *are* the client SDK. Add/edit/remove a route → both apps get updated types automatically, no codegen. |
| Validation | **Zod** + `@hono/zod-validator` | One schema → request validation + response type + client type. |
| Data access | **`@supabase/supabase-js`** (service-role key for cross-tenant ops; user JWT for tenant-scoped reads where useful) | Gateway is the sole DB client. RLS stays on as a backstop. |
| Real-time | **Supabase Realtime Broadcast + Presence** | Live field tracking mobile → web; bypasses the gateway (hot path), clients connect directly to Realtime with their JWT. |
| Heavy telemetry encoding | **MessagePack** (Phase 3) | Compresses session uploads. |
| Spatial | **PostGIS** 🔴 (`CREATE EXTENSION` first) | GPS heatmaps. |
| Scheduling | **`pg_cron`** or a gateway cron route 🔴 | Rolling `workload_readiness` / `benchmarks` recomputation. |

> **Why Hono over alternatives:** tRPC is comparable on types but tied to a Node/TS server-client and less runtime-portable; Express/Fastify need extra codegen for end-to-end types; raw PostgREST exposes tables (no bounded contract); NestJS is overkill. Hono gives the gateway, the types, and runtime freedom in one small package.
>
> **Vercel caveat — long-running work:** Vercel functions have timeout limits (Edge ~25s hobby / higher on Pro; Node up to 60–300s). The **telemetry parse worker** (§4.2) must NOT run inline in a request. Run it as a **Vercel Cron** job hitting a dedicated `/internal/parse/:sessionId` route, or as `pg_cron` — see Phase 3.

---

## 3. Database Schema Mapping

The production database has **28 public tables**, all RLS-enabled. This is the verified source of truth the gateway is built on.

### 3.1 Verified table inventory (28 tables)

```
athlete_sport_memberships   goals                 roles
athletes                    notifications         session_athlete_metrics
audit_logs                  organisation_memberships   session_classifications
benchmarks                  organisations         session_participants
coach_sport_assignments     pairing_states        session_summaries
coaches                     permissions           session_targets
device_assignments          sessions              sports
devices                     sync_records          team_memberships
                            users                 workload_readiness
```

### 3.2 Live table definitions (verified against the DB)

```mermaid
erDiagram
    users ||--o{ athletes : "has athlete profile"
    users ||--o{ coaches : "has coach profile"
    users ||--o{ organisation_memberships : "belongs to"
    users ||--o{ user_roles : "granted"
    roles ||--o{ permissions : "defines"
    roles ||--o{ user_roles : "granted"
    organisations ||--o{ organisation_memberships : "has members"
    organisations ||--o{ teams : "tenant squads"
    organisations ||--o{ devices : "owns"
    sports ||--o{ teams : "categorises"
    sports ||--o{ athlete_sport_memberships : "categorises"
    sports ||--o{ coach_sport_assignments : "categorises"
    teams ||--o{ team_memberships : "roster"
    teams ||--o{ sessions : "hosts"
    athletes ||--o{ team_memberships : "assigned"
    athletes ||--o{ athlete_sport_memberships : "plays"
    athletes ||--o{ device_assignments : "holds device"
    athletes ||--o{ workload_readiness : "load snapshot"
    athletes ||--o{ session_participants : "participates"
    athletes ||--o{ session_athlete_metrics : "per-session stats"
    athletes ||--o{ session_targets : "targets"
    coaches ||--o{ team_memberships : "assigned"
    coaches ||--o{ coach_sport_assignments : "assigned"
    sessions ||--o{ session_participants : "includes"
    sessions ||--o{ session_athlete_metrics : "individual stats"
    sessions ||--o{ session_summaries : "aggregated stats"
    sessions ||--o{ session_targets : "objectives"
    sessions ||--o{ sync_records : "sync audit"
    session_classifications ||--o{ sessions : "classifies"
    devices ||--o{ device_assignments : "assigned"
    devices ||--o{ pairing_states : "bond state"
    devices ||--o{ sessions : "source_device"
    devices ||--o{ sync_records : "synced from"
```

#### Identity, tenancy & RBAC

| Table | Key columns | Notes |
| :--- | :--- | :--- |
| `users` | `id PK (→ auth.users)`, `email`, `phone`, `full_name`, `avatar_url`, `primary_organisation_id FK`, `is_active`, `created_at`, **`updated_at`** | 5 rows. |
| `organisations` | `id PK`, `name`, `slug`, `logo_url`, `timezone`, `created_at`, `updated_at` | 1 row. Tenant root. |
| `organisation_memberships` | `id PK`, `user_id`, `coach_id`, `athlete_id`, `organisation_id`, `membership_type`, `is_admin`, `is_primary`, `invited_by_user_id`, `joined_at`, `left_at` | Multi-org membership. |
| `roles` | `id PK`, `name`, `description`, `hierarchy_level` | **5 rows:** `ssp_super_admin`, `organisation_admin`, `coach`, `sub_coach`, `athlete`. Matches web `roles.ts`. |
| `permissions` | `id PK`, `role_id`, `resource`, `action`, `organisation_id` | Resource/action RBAC. |
| `user_roles` | `id PK`, `user_id`, `role_id`, `organisation_id`, `sport_id`, `team_id`, `granted_by_user_id`, `granted_at`, `revoked_at` | Scoped role grants. |
| `sports` | `id PK`, `name`, `slug`, `description` | 8 rows. |
| `session_classifications` | `id PK`, `name`, `slug`, `description`, `is_match` | 6 rows. **Prior doc called this `classifications` — corrected.** |

#### People & teams

| Table | Key columns |
| :--- | :--- |
| `athletes` | `id PK`, `user_id FK`, `first_name`, `last_name`, `squad_number`, `date_of_birth`, `created_at`, **`updated_at`** |
| `coaches` | `id PK`, `user_id FK`, `first_name`, `last_name`, `phone`, `email`, `created_at`, **`updated_at`** |
| `teams` | `id PK`, `organisation_id FK`, `sport_id FK`, `name`, `created_at`, **`updated_at`** |
| `team_memberships` | `id PK`, `team_id`, `athlete_id`, `coach_id`, `sub_coach_id`, `organisation_id`, `sport_id`, `role_in_team`, `assigned_by_user_id`, `joined_at`, `left_at` |
| `athlete_sport_memberships` | `id PK`, `athlete_id`, `organisation_id`, `sport_id`, `team_id`, `position_label`, `is_active`, `joined_at`, `left_at` |
| `coach_sport_assignments` | `id PK`, `coach_id`, `organisation_id`, `sport_id`, `team_id`, `assignment_type`, `is_active`, `started_at`, `ended_at` |

#### Devices & BLE pairing (mobile-critical)

| Table | Key columns | Notes |
| :--- | :--- | :--- |
| `devices` | `id PK`, `organisation_id`, `serial_number`, `hardware_model`, `firmware_version`, `protocol_version`, `capability_mask`, `ble_device_name`, `last_battery_pct`, `last_gnss_state`, `last_app_state`, `last_firmware_session_id`, `last_seen_at`, `status`, `created_at`, **`updated_at`** | 1 row. |
| `device_assignments` | `id PK`, `device_id`, `athlete_id`, `organisation_id`, `assigned_at`, `unassigned_at`, `assigned_by_user_id` | Which athlete wears a device. |
| `pairing_states` | `id PK`, `device_id`, `paired_user_id`, `organisation_id`, `app_instance_id`, `mobile_device_label`, `bond_status`, `encryption_required`, `encryption_confirmed`, `last_seen_at`, `revoked_at` | **BLE bond state.** Core to the mobile pairing flow. |

#### Sessions & metrics

| Table | Key columns | Notes |
| :--- | :--- | :--- |
| `sessions` | `id PK`, `organisation_id`, `sport_id`, `team_id`, `classification_id`, `created_by_user_id`, `title`, `description`, `scheduled_date`, `planned_start_at`, `planned_end_at`, `actual_start_at`, `actual_end_at`, `status`, `firmware_session_id`, `source_device_id`, `firmware_sport_code`, `data_point_count`, `sync_status`, `created_at`, **`updated_at`** | `status`: draft\|ready\|recording\|paused\|ended\|syncing\|synced. `sync_status`: pending\|in_progress\|completed\|failed. |
| `session_participants` | `id PK`, `session_id`, `athlete_id`, `organisation_id`, `device_assignment_id`, `device_id`, `added_by_user_id`, `added_at`, `status` | Athletes + devices in a session. |
| `session_athlete_metrics` | `id PK`, `session_id`, `athlete_id`, `organisation_id`, `distance_meters`, `max_speed_mps`, `sprint_count`, `duration_seconds`, `workload_index` (0–100), `load_balance_score` (0–100), `acceleration_magnitude_summary`, `impact_count`, `step_count_delta`, `data_quality_status`, `data_source`, `recorded_at`, `created_at`, **`updated_at`** | `data_source` ∈ `mobile_ble`\|`backend_import`\|`manual_entry`. **No HR/skin-temp — Phase 1 excludes them (AMFC-007/008).** |
| `session_summaries` | `id PK`, `session_id` (UNIQUE), `organisation_id`, `total_distance_meters`, `athlete_count`, `average_intensity` (0–100), `max_speed_mps`, `total_sprint_count`, `completed_at`, `data_quality_status`, `created_at`, **`updated_at`** | One row per session. |
| `session_targets` | `id PK`, `session_id`, `athlete_id`, `organisation_id`, `target_scope` (squad\|group\|individual), `target_group_label`, `target_distance_meters`, `target_sprint_count`, `target_max_speed_mps`, `target_workload_index`, `target_duration_minutes`, `session_objective`, `coach_notes`, `created_at`, **`updated_at`** |
| `workload_readiness` | `id PK`, `athlete_id`, `organisation_id`, `recorded_at`, `workload_score` (0–100), `load_balance_score` (0–100), `availability_score` (0–100), `energy_score` (0–100), `availability_status` (Optimal\|Adaptive\|Restricted), `acwr`, `created_at`, `updated_at` | Rolling load snapshot. |

#### Goals, benchmarks, notifications, sync, audit

| Table | Key columns | Notes |
| :--- | :--- | :--- |
| `goals` | `id PK`, `organisation_id`, `team_id`, `athlete_id`, `created_by_user_id`, `title`, `description`, `category`, `target_value`, `current_value`, `unit`, `status` (On Track\|At Risk\|Achieved\|Behind), `deadline` | `team_id` or `athlete_id` required. |
| `benchmarks` | `id PK`, `organisation_id`, `team_id`, `sport_id`, `position_label`, `metric_name`, `squad_average`, `percentile_90`, `unit`, `computed_at` | Sport-aware positional cohorts; `position_label` is free text. |
| `notifications` | `id PK`, `organisation_id`, `recipient_user_id`, `notification_type`, `title`, `body`, `read_at`, `related_entity_type`, `related_entity_id`, `created_at`, `updated_at` |
| `sync_records` | `id PK`, `organisation_id`, `user_id`, `athlete_id`, `device_id`, `session_id`, `source_type`, `entity_type`, `entity_id`, `sync_status`, `attempted_at`, `completed_at`, `error_message`, `payload_size_bytes` | Per-sync audit/status. Drives §4.2. |
| `audit_logs` | `id PK`, `organisation_id`, `user_id`, `target_user_id`, `action`, `action_category`, `table_name`, `record_id`, `old_values` (jsonb), `new_values` (jsonb), `created_at` |

### 3.3 Proposed telemetry storage table 🟡

The schema stores **metadata and aggregates only** — no high-density GPS/IMU point table today. To support pitch mapping and heatmaps, add:

```sql
-- Prerequisite: PostGIS is NOT installed today. Enable it first.
CREATE EXTENSION IF NOT EXISTS postgis;

-- Firmware records session points at ~1 Hz (NOT 50 Hz raw IMU — raw IMU is not
-- stored in Phase 1 per m004). This table holds the ~1 Hz session stream.
CREATE TABLE public.session_telemetry_points (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id uuid NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
    athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
    organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
    firmware_session_id text,
    timestamp timestamptz NOT NULL,

    location geography(Point, 4326) NULL,   -- GPS lon/lat
    speed_mps numeric NULL,
    accel_magnitude numeric NULL,           -- IMU-derived summary, not raw axes
    impact_count integer NULL,
    step_count_delta integer NULL,

    data_quality_status text DEFAULT 'pending',
    created_at timestamptz DEFAULT now()
);

ALTER TABLE public.session_telemetry_points ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_telemetry_session_athlete
  ON public.session_telemetry_points(session_id, athlete_id);
CREATE INDEX idx_telemetry_location
  ON public.session_telemetry_points USING GIST(location);
CREATE INDEX idx_telemetry_org_session
  ON public.session_telemetry_points(organisation_id, session_id);
```

> **Correction from prior doc:** the earlier proposal stored raw `accel_x/y/z`/`gyro_x/y/z` smallint axes, contradicting the m004 decision **not to store 50 Hz raw IMU** in Phase 1. This version stores ~1 Hz session points with IMU-*derived* summaries only. Raw 50 Hz stays in the Storage blob (§4.2) for later replay.

#### PostGIS heatmap query (once PostGIS is enabled)

```sql
SELECT
  width_bucket(ST_X(location::geometry), :min_lng, :max_lng, 100) AS grid_x,
  width_bucket(ST_Y(location::geometry), :min_lat, :max_lat, 100) AS grid_y,
  count(*) AS intensity
FROM public.session_telemetry_points
WHERE session_id = :session_id AND athlete_id = :athlete_id
GROUP BY grid_x, grid_y;
```

---

## 4. API Protocol Specification

**One gateway. Both apps call it. Nothing else.** The gateway is a single self-hosted Hono service; its route definitions are exported as the typed client (`hono/client`) that the Next.js and Expo apps import.

Three concerns:
1. **REST contract** (§4.1) — the full route table; all CRUD and analytics.
2. **Telemetry sync** (§4.2) — Storage blob + async parse, initiated through two gateway routes.
3. **Real-time broadcast** (§4.3) — the only path that bypasses the gateway (Supabase Realtime, hot path).

### 4.1 REST contract — full route table

All routes are prefixed with the gateway base URL (e.g. `https://api.ssp.<domain>`). Every request carries `Authorization: Bearer <supabase_jwt>`. Roles are the 5 in the `roles` table. "self" = the athlete/coach who owns the resource.

#### Profile (auth is client-side, not gatewayed)

> **Auth bypasses the gateway.** Clients authenticate **directly with Supabase Auth** (the web app uses `@supabase/ssr` for the cookie→JWT hand-off; the mobile app uses `@supabase/supabase-js`) and obtain the JWT. They then send that JWT as `Authorization: Bearer` to the gateway, which only **verifies** it (locally, with `jose` + `SUPABASE_JWT_SECRET`). The gateway does not issue, sign, or revoke tokens — it can't verify a token it issued. So there are **no** `/auth/sign-in` / `/auth/sign-up` / `/auth/oauth` / `/auth/sign-out` routes on the gateway; those stay between the client and Supabase Auth. The gateway's only identity route is `/me`.

| Method | Path | Request body / query | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/me` | — | `user + roles[] + primary_organisation_id` | any |
| PATCH | `/me` | `{ full_name?, avatar_url?, phone? }` | `user` | any |

#### Organisations & teams

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/organisations` | — | `organisation[]` | super_admin |
| GET | `/organisations/:id` | — | `organisation` | member |
| GET | `/teams` | `?organisation_id=` | `team[]` | member |
| GET | `/teams/:id` | — | `team` | member |
| GET | `/teams/:id/roster` | — | `team_membership[] + athletes` | coach / admin |
| POST | `/teams` | `{ organisation_id, sport_id, name }` | `team` | admin |
| PATCH | `/teams/:id` | `{ name? }` | `team` | admin |
| POST | `/teams/:id/members` | `{ athlete_id?\|coach_id?, role_in_team }` | `team_membership` | admin |

#### Athletes & coaches

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/athletes` | `?team_id=&organisation_id=` | `athlete[]` | coach / admin |
| GET | `/athletes/:id` | — | `athlete + sport_memberships` | coach / admin / self |
| POST | `/athletes` | `{ user_id, first_name, last_name, squad_number?, date_of_birth? }` | `athlete` | admin |
| PATCH | `/athletes/:id` | `{ first_name?, last_name?, squad_number? }` | `athlete` | admin / self |
| GET | `/coaches` | `?organisation_id=` | `coach[]` | admin |
| POST | `/coaches` | `{ user_id, first_name, last_name, phone?, email? }` | `coach` | admin |

#### Devices & pairing (mobile)

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/devices` | `?organisation_id=` | `device[]` | admin / coach |
| GET | `/devices/:id` | — | `device + assignments + pairing_state` | admin / coach |
| POST | `/devices` | `{ organisation_id, serial_number, hardware_model, ble_device_name, capability_mask? }` | `device` | admin |
| PATCH | `/devices/:id` | `{ firmware_version?, protocol_version?, status? }` | `device` | admin |
| POST | `/devices/:id/pair` | `{ app_instance_id, mobile_device_label, encryption_required }` | `pairing_state` | athlete / coach |
| POST | `/devices/:id/unpair` | — | `204` | admin / self |
| POST | `/devices/:id/assign` | `{ athlete_id }` | `device_assignment` | admin |
| DELETE | `/devices/:id/assign` | — | `204` | admin |

#### Sessions

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/sessions` | `?team_id=&limit=&offset=&status=` | `session[]` | coach / athlete |
| GET | `/sessions/:id` | — | `session + participants + summary` | coach / athlete |
| POST | `/sessions` | `{ title, team_id, sport_id, classification_id, planned_start_at, source_device_id? }` | `session` (status=ready, sync_status=pending) | coach / admin |
| PATCH | `/sessions/:id` | `{ title?, planned_start_at?, planned_end_at? }` | `session` | coach / admin |
| POST | `/sessions/:id/start` | `{ firmware_session_id, firmware_sport_code }` | `session` (status=recording) | coach / athlete |
| POST | `/sessions/:id/pause` | — | `session` (status=paused) | coach / athlete |
| POST | `/sessions/:id/stop` | `{ actual_end_at, data_point_count? }` | `session` (status=ended) | coach / athlete |
| DELETE | `/sessions/:id` | — | `204` | admin / coach (owner) |
| POST | `/sessions/:id/participants` | `{ athlete_id, device_assignment_id? }` | `session_participant` | coach / admin |
| DELETE | `/sessions/:id/participants/:athleteId` | — | `204` | coach / admin |

#### Metrics, summaries, targets, heatmap

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/sessions/:id/metrics` | — | `session_athlete_metrics[]` | coach / athlete |
| GET | `/sessions/:id/metrics/:athleteId` | — | `session_athlete_metrics` | coach / self |
| GET | `/sessions/:id/summary` | — | `session_summaries` | coach / athlete |
| GET | `/sessions/:id/heatmap` | `?athlete_id=&resolution=100` | `{ grid_x, grid_y, intensity }[]` | coach / athlete (Phase 3) |
| GET | `/sessions/:id/targets` | — | `session_targets[]` | coach |
| POST | `/sessions/:id/targets` | `{ athlete_id?, target_scope, target_distance_meters?, target_sprint_count?, target_workload_index?, coach_notes? }` | `session_targets` | coach |
| PATCH | `/sessions/:id/targets/:targetId` | `{ coach_notes?, …target fields }` | `session_targets` | coach |

#### Telemetry ingest (Phase 3)

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| POST | `/sessions/:id/ingest-url` | — | `{ url, path }` (Storage presigned) | athlete / coach |
| POST | `/sessions/:id/complete` | `{ size_bytes, point_count }` | `sync_records` (sync_status=in_progress) | athlete / coach |
| GET | `/sessions/:id/sync` | — | `sync_records[]` | coach / admin |

#### Workload, goals, benchmarks, notifications, analytics

| Method | Path | Request | Response | Roles |
| :--- | :--- | :--- | :--- | :--- |
| GET | `/athletes/:id/workload` | `?from=&to=` | `workload_readiness[]` | coach / self |
| GET | `/goals` | `?team_id=&athlete_id=` | `goal[]` | coach / admin / self |
| POST | `/goals` | `{ organisation_id, team_id?\|athlete_id, title, target_value, unit, deadline? }` | `goal` | coach / admin |
| PATCH | `/goals/:id` | `{ current_value?, status? }` | `goal` | coach / admin |
| GET | `/benchmarks` | `?sport_id=&team_id=&position_label=` | `benchmark[]` | coach / admin |
| GET | `/notifications` | `?unread=true` | `notification[]` | any |
| PATCH | `/notifications/:id/read` | — | `notification` | any |
| GET | `/teams/:id/analytics` | `?from=&to=` | `{ squad_avg_load, attendance, top_metrics }` | coach / admin |
| GET | `/athletes/:id/analytics` | `?from=&to=` | `{ trend: metrics[] }` | coach / self |

#### Gateway code shape (one resource = one file)

```typescript
// src/routes/sessions.ts
import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { auth, requireRoles } from '../middleware/auth';
import { db } from '../lib/supabase';

export const sessions = new Hono();
sessions.use('*', auth);                          // verifies Supabase JWT, loads user + roles

const createSession = z.object({
  title: z.string().min(3),
  team_id: z.string().uuid(),
  sport_id: z.string().uuid(),
  classification_id: z.string().uuid(),
  planned_start_at: z.string().datetime(),
  source_device_id: z.string().uuid().optional(),
});

sessions.post('/', zValidator('json', createSession), requireRoles('coach', 'organisation_admin'), async (c) => {
  const body = c.req.valid('json');
  const user = c.get('user');
  const { data, error } = await db.from('sessions').insert({
    created_by_user_id: user.id,
    organisation_id: user.primary_organisation_id,
    status: 'ready',
    sync_status: 'pending',
    ...body,
  }).select().single();
  if (error) return c.json({ error: error.message }, 500);
  return c.json(data, 201);
});

// src/app.ts — builds the Hono app (mounted by api/[[...route]].ts on Vercel)
import { Hono } from 'hono';
import { authRoutes } from './routes/auth';
import { sessions } from './routes/sessions';
import { teams } from './routes/teams';
// ...
export const app = new Hono()
  .route('/auth', authRoutes)
  .route('/sessions', sessions)
  .route('/teams', teams);
// type AppType = typeof app  ← export this; clients import it for hono/client
export type AppType = typeof app;
```

```typescript
// Client (Next.js or Expo) — typed end-to-end, no codegen
import { hc } from 'hono/client';
import type { AppType } from 'ssp-api';
export const api = hc<AppType>(process.env.EXPO_PUBLIC_API_URL!); // or NEXT_PUBLIC_API_URL

const res = await api.sessions.$post({ json: { title, team_id, sport_id, classification_id, planned_start_at } });
const session = await res.json(); // fully typed
```

> Adding/removing/editing a route = edit one file under `src/routes/`, mount it in `src/index.ts`. Both apps' types update on the next import. No PostgREST, no table access from clients.

### 4.2 Telemetry sync protocol (heavy data ingestion) 🟡

Initiated through two gateway routes from §4.1; the gateway uses the **service role** to mint the presigned URL and record the sync.

```mermaid
sequenceDiagram
    participant App as Expo Mobile App
    participant GW as SSP API Gateway (Hono)
    participant Storage as Supabase Storage
    participant DB as Postgres + RLS
    participant Worker as Parse Worker (pg_cron / Edge Cron)

    App->>GW: POST /sessions (initiate; status=ready, sync_status=pending)
    App->>GW: POST /sessions/:id/ingest-url
    GW-->>App: presigned Storage upload URL
    Note over App: serialize ~1 Hz points to MessagePack + gzip
    App->>Storage: PUT raw blob to presigned URL
    App->>GW: POST /sessions/:id/complete { size_bytes, point_count }
    GW->>DB: update sessions(sync_status='in_progress', data_point_count)
    GW->>DB: insert sync_records(sync_status='in_progress')
    Storage-->>Worker: object-created trigger
    Worker->>Storage: fetch blob
    Worker->>DB: upsert session_athlete_metrics + session_summaries
    Worker->>DB: insert session_telemetry_points (if PostGIS table exists)
    Worker->>DB: update sessions(sync_status='completed'); sync_records(completed)
```

**Prerequisites (build before this protocol):**
1. Storage bucket `session-telemetry` (🔴 0 buckets today) with RLS.
2. Parse worker — `pg_cron`/Edge Cron or Storage webhook → gateway cron route. 🔴 0 functions today.
3. `session_telemetry_points` table (§3.3).

### 4.3 Real-time live tracking protocol 🟡

The one path that bypasses the gateway (latency). Mobile broadcasts 1–2 Hz; the web dashboard subscribes. Clients connect to Supabase Realtime **directly with their JWT** — the gateway is not in the hot path, but the gateway is still what creates the session row the channel is keyed on.

**Channel:** `team:live:<team_id>` (Presence for online athletes).

**Packet (schema-aligned — no HR in Phase 1):**

```json
{
  "event": "telemetry",
  "type": "broadcast",
  "payload": {
    "athlete_id": "8afc05bb-…",
    "session_id": "…",
    "device_id": "…",
    "lat": -26.2041,
    "lng": 28.0473,
    "speed_mps": 6.8,
    "accel_magnitude": 2.4,
    "impact_count": 3,
    "step_count_delta": 12,
    "battery_pct": 87,
    "ts": 1721487600
  }
}
```

> **Correction:** prior packet included `heart_rate` (excluded in Phase 1 — AMFC-007/008; no HR column) and denormalized `name` (resolve client-side from `athletes`). Fields now mirror `session_athlete_metrics` / `devices`.

---

## 5. API Gateway Repository Structure

A standalone, self-hosted repo. One process, one entry point, one file per resource.

```
ssp-api/
├── api/
│   └── [[...route]].ts         # Vercel catch-all: handle(app) — the single gateway entry
├── src/
│   ├── app.ts                  # builds the Hono app, mounts all routes, exports AppType
│   ├── routes/
│   │   ├── users.ts            # /me (GET, PATCH) — identity; auth itself is client-side
│   │   ├── organisations.ts
│   │   ├── teams.ts
│   │   ├── athletes.ts
│   │   ├── coaches.ts
│   │   ├── devices.ts          # incl. /pair, /assign, /unpair
│   │   ├── sessions.ts         # CRUD + start/pause/stop + participants
│   │   ├── metrics.ts          # /sessions/:id/metrics, /summary, /heatmap, /targets
│   │   ├── ingest.ts           # /sessions/:id/ingest-url, /complete, /sync  (service role)
│   │   ├── internal.ts         # /internal/parse/:sessionId  (Vercel Cron target, CRON_SECRET gated)
│   │   ├── workload.ts
│   │   ├── goals.ts
│   │   ├── benchmarks.ts
│   │   ├── notifications.ts
│   │   └── analytics.ts
│   ├── middleware/
│   │   ├── auth.ts             # verify Supabase JWT, load user + roles into context
│   │   ├── requireRoles.ts     # role gate helper
│   │   └── error.ts            # uniform error envelope
│   ├── lib/
│   │   ├── supabase.ts         # service-role client + user-JWT client
│   │   └── storage.ts          # presigned URL minting
│   └── schemas/                # shared Zod schemas (imported by routes + published to clients)
│       ├── session.ts
│       ├── device.ts
│       └── ...
├── vercel.json                 # cron schedules for /internal/parse; edge runtime config
├── package.json                # hono, @hono/zod-validator, zod, @supabase/supabase-js, jose
├── tsconfig.json
└── README.md
```

**Vercel entry point (`api/[[...route]].ts`):**

```typescript
import { handle } from 'hono/vercel';
import { app } from '../src/app';
export const runtime = 'edge';            // or 'nodejs' if a dep needs Node APIs
export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
```

**Publishing the contract to clients:** export `AppType` from `src/app.ts` and ship it as a tiny package (`ssp-api`) — or have both apps import the type via a workspace/git dependency. `hono/client` + `AppType` is the entire client SDK; no generated code to maintain.

**Deployment (Vercel):**
- Import the GitHub repo into Vercel; build is automatic. No Dockerfile.
- Env vars (Vercel project settings): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `CRON_SECRET`.
- One base URL for both apps: `EXPO_PUBLIC_API_URL` / `NEXT_PUBLIC_API_URL` → the Vercel deployment URL (or a custom domain like `api.ssp.<domain>`).
- `vercel.json` registers the parse cron schedule hitting `/internal/parse/:sessionId` with the `CRON_SECRET` header.

---

## 6. Recommended implementation steps

Assuming migration drift is fixed first (reconcile `m008` + grant into the web repo, run `supabase gen types`).

### Phase 1 — Stand up the gateway + rewire clients

1. **Scaffold `ssp-api`** (Hono + `hono/vercel` + Zod, Vercel Edge runtime). Implement `middleware/auth.ts` (JWT verify via Supabase JWT secret, load `users` + `user_roles` into context) and `requireRoles`.
2. **Implement + mount the Phase-1 routes** from §4.1: auth, `/me`, organisations, teams, athletes, coaches, devices (+ pair/assign), sessions (+ lifecycle + participants), metrics, summary, workload, goals, benchmarks, notifications, analytics. Use `@supabase/supabase-js` with the service-role key; keep RLS on as a backstop.
3. **Publish `AppType`** and import it in both apps via `hono/client`.
4. **Web: replace `@supabase/ssr` data calls + mock data** with `api.*` calls. Keep `@supabase/ssr` only for the cookie/session hand-off that obtains the JWT, then pass that JWT as the gateway bearer token.
5. **Mobile: install `@supabase/supabase-js`** for auth only; replace `TODO(supabase)` in `src/app/auth.tsx`; all other data via `api.*`.
6. **Implement `hasTeamAccess` server-side in the gateway** (the web stub goes away — the gateway is authoritative).

### Phase 2 — Live tracking

7. **Supabase Realtime** broadcast in the Expo BLE service; subscriber in the Next.js coach dashboard. Channel `team:live:<team_id>`, packet per §4.3.
8. **Mobile session lifecycle** UI driving `/sessions/:id/start|pause|stop` against the GATT session characteristics.

### Phase 3 — Heavy telemetry ingest

9. **Enable PostGIS**; create the `session-telemetry` Storage bucket with RLS.
10. **Add `session_telemetry_points`** via migration `m009` (§3.3).
11. **Implement `routes/ingest.ts`** (`/ingest-url`, `/complete`) with the service role; write `sync_records`.
12. **Build the parse worker** (gateway cron route or `pg_cron`) to upsert `session_athlete_metrics` / `session_summaries` / `session_telemetry_points`; update `sync_records`.
13. **MessagePack-encode** the mobile upload once blobs exceed ~1 MB.

### Phase 4 — Analytics & automation

14. **Enable `pg_cron`** for rolling `workload_readiness` / `benchmarks` recomputation.
15. **Notifications** wired to Realtime + push for session-complete / goal-at-risk.
16. **Audit trail** — gateway writes `audit_logs` for admin mutations.

---

## 7. Shared type strategy

- **The contract is `AppType`** (`typeof app` from `ssp-api/src/index.ts`). Both apps consume it through `hono/client` — that is the entire type strategy for REST. No `supabase gen types` needed on the client side (the gateway is the only Supabase client).
- **Zod schemas** in `ssp-api/src/schemas/` are the single source of truth for request/response shapes; route handlers and `AppType` both derive from them.
- **Shared role enum:** `SspRole` (`'ssp_super_admin' | 'organisation_admin' | 'coach' | 'sub_coach' | 'athlete'`) lives in `ssp-api/src/schemas` and is imported by both apps and the gateway's `requireRoles`.

---

## 8. Open questions to confirm

1. **Migration drift** — assumed fixed (m008 + grant committed to the web repo). Confirm the live DB and repo match before Phase 1.
2. Was `m008_athlete_session_ingest_foundation` meant to create a Storage bucket / RPC? **None exist today** — either RLS-only or objects were dropped. Confirm intent before Phase 3.
3. Should raw 50 Hz IMU ever be persisted, or is the Storage blob its permanent home? (Current decision: blob only.)
4. Who can mint ingest presigned URLs — coaches, athletes, or a device-bound service credential?
5. Is `serial_number` on `devices` intended to be `UNIQUE`? (Prior doc asserted UNIQUE; verify before relying on it.)
6. **Gateway hosting target** — **Vercel** (Edge runtime via `hono/vercel`, no Dockerfile; parse worker runs as Vercel Cron). Resolved.