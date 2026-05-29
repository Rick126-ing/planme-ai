-- PlanMe AI - Add color_key to goals

ALTER TABLE goals
ADD COLUMN IF NOT EXISTS color_key VARCHAR(30);

-- Assegna un colore di default ai goal già esistenti senza colore
UPDATE goals
SET color_key = 'red'
WHERE color_key IS NULL;