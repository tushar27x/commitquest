// Shared API types, written from docs/api/contract.md. Owned by the integration agent:
// change this file, the contract and the fixtures together, in one PR.
// `lib/api/fixtures.test.ts` checks every fixture against these types.

export const ARCHETYPES = [
  "PALADIN",
  "BARBARIAN",
  "WIZARD",
  "ARTIFICER",
  "CLERIC",
  "BARD",
  "MONK",
  "ROGUE",
] as const;
export type Archetype = (typeof ARCHETYPES)[number];

export const WEEKDAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

/** `YYYY-MM-DD` in the user's timezone. */
export type LocalDate = string;
/** ISO-8601 UTC timestamp. */
export type Instant = string;

export const MOODS = ["HAPPY", "OKAY", "WEAK", "HUNGRY", "SLEEPING", "LEVEL_UP", "FAINTED"] as const;
export type Mood = (typeof MOODS)[number];

/** The mood from lives alone: what the sprite shows under an overlay. */
export const BASE_MOODS = ["HAPPY", "OKAY", "WEAK"] as const;
export type BaseMood = (typeof BASE_MOODS)[number];

/** CAMPFIRE 1–4, VILLAGE 5–9, KEEP 10–14, CITADEL 15+. */
export const TIERS = ["CAMPFIRE", "VILLAGE", "KEEP", "CITADEL"] as const;
export type Tier = (typeof TIERS)[number];

export const WEEK_STATUSES = ["active", "missed", "pending", "rest", "today", "future"] as const;
export type WeekStatus = (typeof WEEK_STATUSES)[number];

export const HERO_EVENT_TYPES = [
  "LIFE_LOST",
  "LIFE_GAINED",
  "LEVEL_UP",
  "LEVEL_DOWN",
  "FAINTED",
  "RESTED",
  "CLASS_CHANGED",
  "XP_BONUS",
] as const;
export type HeroEventType = (typeof HERO_EVENT_TYPES)[number];

// Errors (contract.md, "Conventions → Errors")

/**
 * RFC 9457 `application/problem+json`. The backend always sends all five keys, with
 * `type: "about:blank"`, so tell errors apart by status and endpoint, never by text.
 * Optional here because a proxy or network failure may return no body at all.
 */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  /** The request path, without the query string. */
  instance?: string;
}

export interface FieldError {
  /** The snake_case JSON field name, e.g. `rest_days`. */
  field: string;
  message: string;
}

/** A 400 from Bean Validation, e.g. `PUT /api/user/preferences`. */
export interface ValidationProblem extends ProblemDetail {
  errors: FieldError[];
}

// GET /api/user/insights, POST /api/user/sync

export interface RepoCount {
  name: string;
  count: number;
}

export interface RepoDetail {
  name: string;
  readme: string;
  files: string[];
}

export interface CodeChurn {
  additions: number;
  deletions: number;
}

export interface UserStats {
  total_commits: number;
  total_prs: number;
  total_issues: number;
  ranked_repos: RepoCount[];
  /** AI input only: never display it. */
  repo_details: RepoDetail[];
  recent_commits: string[];
  code_churn: CodeChurn;
  top_languages: string[];
  total_stars: number;
  active_days_per_year: number;
  social_ratio: string;
  last_week_heatmap: number[];
  last_month_heatmap: number[];
  /** Covers only the 7-day week. The UI computes 28-day labels from `updated_at`. */
  heatmap_labels: string[];
}

export interface CharacterSheet {
  title: string;
  lore: string;
}

export interface Insights {
  user_name: string;
  archetype: Archetype;
  archetype_scores: Record<Archetype, number>;
  stats: UserStats;
  year_in_review: string;
  weekly_review: string;
  craft_review: string;
  repo_summaries: Record<string, string>;
  character_sheet: CharacterSheet | null;
  updated_at: Instant;
}

// GET /api/user/hero

export interface HeroToday {
  date: LocalDate;
  active: boolean;
  calendar_count: number;
  branch_commit_count: number;
  /** The next local midnight, for the countdown. */
  day_ends_at: Instant;
}

export interface HeroWeekDay {
  date: LocalDate;
  status: WeekStatus;
}

export interface HeroClass {
  chosen: Archetype | null;
  /** `chosen ?? scored`. */
  current: Archetype;
  scored: Archetype;
  qualified: Archetype[];
  /** Null when switching is allowed now. */
  can_switch_at: Instant | null;
}

export interface Hero {
  level: number;
  /** The highest level ever reached (`>= level`); gear follows it, so a level-down never strips items. */
  peak_level: number;
  /** Progress inside the current level. */
  xp: number;
  /** `15 + 12 × level`. */
  xp_for_next: number;
  lives: number;
  /** Always 3. */
  max_lives: number;
  streak: number;
  streak_for_next_life: number;
  mood: Mood;
  base_mood: BaseMood;
  tier: Tier;
  today: HeroToday;
  /** Monday to Sunday of the current local week. */
  week: HeroWeekDay[];
  timezone: string;
  /** At most 2. */
  rest_days: Weekday[];
  class: HeroClass;
  last_evaluated_on: LocalDate;
  /** GitHub rejected the stored token: the hero job skips this hero until the next login. */
  needs_reauth: boolean;
  /** The one-time XP awards already paid, in `ONE_TIME_AWARDS` order. Stays listed after the setting is turned off; recurring bonuses are never listed. */
  claimed_awards: OneTimeAward[];
}

/** The one-time XP awards (spec 001) and what each pays: 40, 20, 15, 10, 25, 25. */
export const ONE_TIME_AWARDS = ["ARENA_ON", "ALERTS_ON", "CLASS_CONFIRMED", "REST_DAYS_SET", "FIRST_MERGED_PR", "FIRST_REVIEW"] as const;
export type OneTimeAward = (typeof ONE_TIME_AWARDS)[number];

// GET /api/user/hero/events?days=30

export interface HeroEvent {
  type: HeroEventType;
  on_date: LocalDate;
  /** Shape per type in `HeroEventDetails`; read it defensively (older rows, future types). */
  details: Record<string, unknown>;
}

/** `details` per event type (contract.md, `GET /hero/events`). */
export interface HeroEventDetails {
  /** `lives` is what was left: 0 on the last heart, then LEVEL_DOWN or FAINTED the same day. */
  LIFE_LOST: { lives: number; reason: "NO_ACTIVITY" };
  LIFE_GAINED: { lives: number; streak: number };
  LEVEL_UP: { from: number; to: number };
  LEVEL_DOWN: { from: number; to: number };
  FAINTED: Record<string, never>;
  RESTED: Record<string, never>;
  /** `from`/`to` are `class.current` before and after; `from === to` when pinning the followed class (B6). */
  CLASS_CHANGED: { from: Archetype; to: Archetype; chosen: Archetype | null };
  /** XP paid on top of a day (spec 001, 002): `type` is a one-time award (`ARENA_ON`, `ALERTS_ON`, `CLASS_CONFIRMED`, `REST_DAYS_SET`, `FIRST_MERGED_PR`, `FIRST_REVIEW`) or a recurring bonus (`WEEKLY`, `MONTHLY`, `STREAK_7`, `STREAK_14`, `STREAK_30`, `STREAK_60`, `STREAK_100`). Not part of `xp_days`. */
  XP_BONUS: { type: string; xp: number };
}

export interface XpDay {
  on_date: LocalDate;
  /** The daily XP only; bonuses and awards are `XP_BONUS` events. */
  xp: number;
  streak: number;
  /** How `xp` was made up. Null for a day that gave nothing, a day seeded at first login and a day settled before spec 002. */
  parts: XpParts | null;
}

export interface XpParts {
  /** 10 for any contribution. */
  base: number;
  /** 0, 3, 6 or 10 by the day's contribution count. */
  depth: number;
  /** +3 per kind beyond the first, at most 9. */
  variety: number;
  /** +10 on a new user's first 7 active days, added after the cap. */
  welcome: number;
  /** The streak multiplier that applied, 1 to 2 (1.5 when the comeback was the one used). */
  multiplier: number;
  comeback: boolean;
  /** Equals `xp`. */
  total: number;
}

export interface HeroEvents {
  /** Newest last. */
  events: HeroEvent[];
  xp_days: XpDay[];
}

// PUT /api/user/hero/class

export interface ChangeClassRequest {
  /** Null (or a missing key) goes back to following the top score. Response: the updated `Hero`. */
  archetype: Archetype | null;
}

// GET/PUT /api/user/preferences

export interface Preferences {
  timezone: string;
  rest_days: Weekday[];
  alerts_enabled: boolean;
  public_profile: boolean;
  /** B10: the user's opt-in to read private repos for their own insights. Default false. Required on PUT. */
  include_private: boolean;
  /** B10: read-only, from the stored token's scopes. A PUT may send it back; the server ignores it. */
  private_access: PrivateAccess;
  /**
   * B11: read-only ISO instant (UTC). While it is in the future, a PUT that changes `include_private` is refused
   * (429, title `PRIVATE_LOCKED_TITLE`) and the switch is disabled. Null: never changed, or the lock has passed.
   * A PUT may send it back; the server ignores it.
   */
  private_locked_until: string | null;
}

/** B11: `title` of the 429 a PUT /preferences gets while `private_locked_until` is in the future. The status alone can't
 *  tell it from the rate limit of the `preferences` policy; this title does. Both carry `Retry-After`. */
export const PRIVATE_LOCKED_TITLE = "Private access locked";

/** `granted`: the stored token has the `repo` scope. `none`: it doesn't, or GitHub rejected it. */
export const PRIVATE_ACCESS = ["none", "granted"] as const;
export type PrivateAccess = (typeof PRIVATE_ACCESS)[number];

// GET /api/leaderboard?archetype=&page=&size= and GET /api/user/rank (Phase 13, B8)

/** Rows per page when `size` is left out, and the largest `size` accepted (more is a validation 400). */
export const LEADERBOARD_DEFAULT_SIZE = 20;
export const LEADERBOARD_MAX_SIZE = 50;

/** One hero on a class's board. Ties share a rank (1, 2, 2, 4) and are listed by GitHub id. */
export interface LeaderboardEntry {
  rank: number;
  login: string;
  avatar_url: string;
  level: number;
  /** Progress inside the level, as in `Hero.xp`. */
  xp: number;
  lives: number;
  tier: Tier;
  /** True only on the caller's own row. */
  is_you: boolean;
}

/** One page of a class's board, best first. `entries` is `[]` past the last page. */
export interface Leaderboard {
  archetype: Archetype;
  page: number;
  size: number;
  /** Heroes on the whole board; pages = `ceil(total / size)`. */
  total: number;
  entries: LeaderboardEntry[];
}

/** The caller's place on their current class's board. Only sent when they're on it. */
export interface Rank {
  /** The caller's current class (`Hero.class.current`). */
  archetype: Archetype;
  rank: number;
  total: number;
  /** `ceil(100 × rank / total)`, 1–100. The caller's page is `floor((rank − 1) / size)`. */
  top_percent: number;
}

/**
 * `GET /user/rank` answers 404 in two cases, told apart by `title` (the one exception to "never by title"):
 * this title means the caller has a hero but isn't ranked (a private profile, or GitHub access to renew);
 * any other 404 means no hero yet (NEW GAME).
 */
export const NOT_IN_ARENA_TITLE = "Not in the Arena";
