-- V12 (spec 002): the state the XP v3 rules need, the new level cost and the rescale of live XP. Schema v2 only.

-- Counters of HeroState.Progress. Existing heroes get no welcome bonus (it is for new users only).
ALTER TABLE hero_state
    ADD COLUMN welcome_left   INT  NOT NULL DEFAULT 0 CHECK (welcome_left >= 0),
    ADD COLUMN comeback_left  INT  NOT NULL DEFAULT 0 CHECK (comeback_left >= 0),
    ADD COLUMN missed_run     INT  NOT NULL DEFAULT 0 CHECK (missed_run >= 0),
    ADD COLUMN week_start     DATE,
    ADD COLUMN week_active    INT  NOT NULL DEFAULT 0 CHECK (week_active >= 0),
    ADD COLUMN month_start    DATE,
    ADD COLUMN month_active   INT  NOT NULL DEFAULT 0 CHECK (month_active >= 0);

-- The per-day XP breakdown (base, depth, variety, welcome, multiplier, comeback). Stored, not exposed yet.
ALTER TABLE hero_days ADD COLUMN parts JSONB;

-- The old CHECK (xp < 50 * level) is looser than the new rule, so it goes before the rescale and the new one after.
ALTER TABLE hero_state DROP CONSTRAINT hero_state_check;

-- Level n -> n+1 now costs 15 + 12n instead of 50n. A hero keeps their level and the same fraction of it.
-- Integer division rounds down, so xp stays below the new cost. Not reversible (at most 1 XP is lost per hero).
UPDATE hero_state
SET xp = (xp::bigint * (15 + 12 * level) / (50 * level))::int;

-- Weekly and monthly counters, rebuilt from the days already settled in the week and month of last_evaluated_on.
-- date_trunc('week') starts on Monday, like the rules.
UPDATE hero_state s
SET week_start   = date_trunc('week', s.last_evaluated_on)::date,
    month_start  = date_trunc('month', s.last_evaluated_on)::date,
    week_active  = (SELECT count(*) FROM hero_days d
                    WHERE d.user_id = s.user_id AND d.xp_gained > 0
                      AND d.on_date >= date_trunc('week', s.last_evaluated_on)::date
                      AND d.on_date <= s.last_evaluated_on),
    month_active = (SELECT count(*) FROM hero_days d
                    WHERE d.user_id = s.user_id AND d.xp_gained > 0
                      AND d.on_date >= date_trunc('month', s.last_evaluated_on)::date
                      AND d.on_date <= s.last_evaluated_on);

ALTER TABLE hero_state ADD CONSTRAINT hero_state_xp_check CHECK (xp >= 0 AND xp < 15 + 12 * level);  -- = HeroRules.xpForNext
