-- PlanMe AI - Seed data
-- Dati finti per test iniziali

-- =========================
-- USER TEST
-- =========================

INSERT INTO users (
    id,
    name,
    email,
    password_hash
) VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Studente Test',
    'test@planme.ai',
    'password_hash_demo'
)
ON CONFLICT (email) DO NOTHING;

-- =========================
-- USER PREFERENCES TEST
-- =========================

INSERT INTO user_preferences (
    user_id,
    preferred_study_time,
    max_study_hours_per_day,
    preferred_session_duration,
    free_days,
    busy_days,
    notes
) VALUES (
    '11111111-1111-1111-1111-111111111111',
    'mattina',
    4,
    90,
    ARRAY['domenica'],
    ARRAY['sabato'],
    'Preferisce studiare la mattina e lasciare libera la domenica.'
);

-- =========================
-- GOAL TEST
-- =========================

INSERT INTO goals (
    id,
    user_id,
    title,
    description,
    category,
    deadline,
    status,
    total_units,
    completed_units
) VALUES (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'Esame di Patologia',
    'Preparazione esame universitario con 12 capitoli da studiare.',
    'study',
    '2026-06-20',
    'active',
    12,
    0
);

-- =========================
-- TASKS TEST
-- =========================

INSERT INTO tasks (
    user_id,
    goal_id,
    title,
    description,
    task_date,
    start_time,
    end_time,
    type,
    priority,
    status,
    source
) VALUES
(
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'Studiare capitolo 1',
    'Prima sessione di studio per patologia.',
    '2026-05-27',
    '09:00',
    '10:30',
    'study',
    'high',
    'todo',
    'ai'
),
(
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'Studiare capitolo 2',
    'Seconda sessione di studio per patologia.',
    '2026-05-27',
    '10:45',
    '12:15',
    'study',
    'high',
    'todo',
    'ai'
),
(
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222',
    'Palestra',
    'Allenamento programmato.',
    '2026-05-27',
    '18:00',
    '19:30',
    'sport',
    'medium',
    'todo',
    'manual'
);

-- =========================
-- ROUTINE TEST
-- =========================

INSERT INTO routines (
    user_id,
    title,
    description,
    type,
    recurrence_rule,
    start_time,
    end_time,
    is_active
) VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Palestra',
    'Allenamento settimanale',
    'sport',
    'FREQ=WEEKLY;BYDAY=MO,WE,FR',
    '18:00',
    '19:30',
    TRUE
);

-- =========================
-- AI MESSAGE TEST
-- =========================

INSERT INTO ai_messages (
    user_id,
    role,
    content
) VALUES
(
    '11111111-1111-1111-1111-111111111111',
    'user',
    'Ho un esame di patologia il 20 giugno e devo studiare 12 capitoli.'
),
(
    '11111111-1111-1111-1111-111111111111',
    'assistant',
    'Ho creato un piano di studio iniziale distribuendo i capitoli nei giorni disponibili.'
);