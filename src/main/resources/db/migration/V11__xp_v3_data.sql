-- V11 (spec 001): the data XP v3 and the gear progression need. Schema v2 only.

-- peak_level: the highest level the hero ever reached; gear follows it, so a level-down never strips items.
-- Live heroes are grandfathered: their peak is their current level (decision 6 in #81).
ALTER TABLE hero_state ADD COLUMN peak_level INT;
UPDATE hero_state SET peak_level = level;
ALTER TABLE hero_state
    ALTER COLUMN peak_level SET NOT NULL,
    ADD CONSTRAINT hero_state_peak_level_check CHECK (peak_level >= level);

-- version: raised by every state write. Settling a day and paying an award both change level / xp, and only the
-- settle moved last_evaluated_on, so both compare-and-set on the version instead: neither can overwrite the other.
ALTER TABLE hero_state ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

-- Contribution kinds for the days the sync refreshes (today and yesterday). 0 on older days means "unknown".
ALTER TABLE daily_contributions
    ADD COLUMN commit_count       INT NOT NULL DEFAULT 0 CHECK (commit_count >= 0),
    ADD COLUMN pull_request_count INT NOT NULL DEFAULT 0 CHECK (pull_request_count >= 0),
    ADD COLUMN review_count       INT NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    ADD COLUMN issue_count        INT NOT NULL DEFAULT 0 CHECK (issue_count >= 0);

-- One-time XP awards: paid once per user and type, ever. The unique key is the guard; recurring bonuses (#86)
-- can reuse the table with period-keyed types.
CREATE TABLE xp_awards (
    id         BIGSERIAL    PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users (github_id) ON DELETE CASCADE,
    type       VARCHAR(64)  NOT NULL,
    xp         INT          NOT NULL CHECK (xp > 0),
    awarded_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
    UNIQUE (user_id, type)
);

-- hero_events: XP_BONUS, and a ref so several events of one type can share a day (two awards, or a boost's
-- LEVEL_UP next to the day's own). Every older type keeps ref = '' and is still stored once per day.
ALTER TABLE hero_events ADD COLUMN ref VARCHAR(64) NOT NULL DEFAULT '';
ALTER TABLE hero_events DROP CONSTRAINT hero_events_user_id_type_on_date_key;
ALTER TABLE hero_events ADD CONSTRAINT hero_events_user_id_type_on_date_ref_key UNIQUE (user_id, type, on_date, ref);
ALTER TABLE hero_events DROP CONSTRAINT hero_events_type_check;
ALTER TABLE hero_events ADD CONSTRAINT hero_events_type_check CHECK (type IN (  -- = hero/HeroEventType.java
    'LIFE_LOST', 'LIFE_GAINED', 'LEVEL_UP', 'LEVEL_DOWN',
    'FAINTED', 'RESTED', 'CLASS_CHANGED', 'XP_BONUS'));
