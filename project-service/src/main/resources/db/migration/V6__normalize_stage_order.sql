WITH ranked_stages AS (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY stage_order, created_at, id) AS normalized_order
    FROM stages
)
UPDATE stages
SET stage_order = ranked_stages.normalized_order::INTEGER
FROM ranked_stages
WHERE stages.id = ranked_stages.id;

ALTER TABLE stages
    ADD CONSTRAINT chk_stages_positive_order CHECK (stage_order > 0);
