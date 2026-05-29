const pool = require("../config/db");
const { generatePlannerJson } = require("./openai.service");
const { normalizePlannerData } = require("../utils/plannerValidator");
const { getNextGoalColor } = require("../utils/goalColors");

const MONTHS = {
  gennaio: "01",
  febbraio: "02",
  marzo: "03",
  aprile: "04",
  maggio: "05",
  giugno: "06",
  luglio: "07",
  agosto: "08",
  settembre: "09",
  ottobre: "10",
  novembre: "11",
  dicembre: "12",
};

function capitalizeWords(text) {
  return text
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function extractExamName(message) {
  const lower = message.toLowerCase();

  const patterns = [
    /esame di ([a-zàèéìòù\s]+?)(?: il | entro | per |$)/i,
    /preparare ([a-zàèéìòù\s]+?)(?: il | entro | per |$)/i,
  ];

  for (const pattern of patterns) {
    const match = lower.match(pattern);

    if (match && match[1]) {
      return `Esame di ${capitalizeWords(match[1].trim())}`;
    }
  }

  return "Esame generato da IA";
}

function extractTotalUnits(message) {
  const match = message.match(/(\d+)\s*(capitoli|argomenti|lezioni)/i);

  if (!match) return 12;

  return Number(match[1]);
}

function extractDeadline(message) {
  const lower = message.toLowerCase();

  const match = lower.match(/(?:il|entro|per)\s+(\d{1,2})\s+([a-zàèéìòù]+)/i);

  if (!match) return "2026-06-20";

  const day = match[1].padStart(2, "0");
  const monthName = match[2];
  const month = MONTHS[monthName];

  if (!month) return "2026-06-20";

  return `2026-${month}-${day}`;
}

function addDays(baseDate, days) {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDateForDb(date) {
  return date.toISOString().slice(0, 10);
}

async function generateAiPlan({ user_id, message }) {
  const rawPlannerData = await generatePlannerJson({ message });
const plannerData = normalizePlannerData(rawPlannerData, message);

const goalData = plannerData.goal;
const tasksData = plannerData.tasks;

  const colorKey = await getNextGoalColor(pool, user_id);

  const goalResult = await pool.query(
    `
    INSERT INTO goals (
  user_id,
  title,
  description,
  category,
  deadline,
  status,
  total_units,
  completed_units,
  color_key
)
VALUES ($1, $2, $3, $4, $5, 'active', $6, 0, $7)
RETURNING *
    `,
    [
  user_id,
  goalData.title,
  goalData.description || message,
  goalData.category || "study",
  goalData.deadline || null,
  goalData.total_units || tasksData.length,
  colorKey,
]
  );

  const goal = goalResult.rows[0];
  const createdTasks = [];

  for (const task of tasksData) {
    const taskResult = await pool.query(
      `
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
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'todo', 'ai')
      RETURNING *
      `,
      [
        user_id,
        goal.id,
        task.title,
        task.description || "",
        task.task_date,
        task.start_time || null,
        task.end_time || null,
        task.type || "study",
        task.priority || "medium",
      ]
    );

    createdTasks.push(taskResult.rows[0]);
  }

  const assistantMessage =
  plannerData.assistant_message ||
  `Ho creato un piano per "${goal.title}" con ${createdTasks.length} attività.`;
  
  await pool.query(
    `
    INSERT INTO ai_messages (
      user_id,
      role,
      content
    )
    VALUES
    ($1, 'user', $2),
    ($1, 'assistant', $3)
    `,
    [user_id, message, assistantMessage]
  );

  return {
    message: "Piano generato correttamente con IA",
    assistant_message: assistantMessage,
    goal,
    tasks: createdTasks,
  };
}

async function generateMockPlan({ user_id, message }) {
  const title = extractExamName(message);
  const totalUnits = extractTotalUnits(message);
  const deadline = extractDeadline(message);

  const colorKey = await getNextGoalColor(pool, user_id);

  const goalResult = await pool.query(
    `
    INSERT INTO goals (
  user_id,
  title,
  description,
  category,
  deadline,
  status,
  total_units,
  completed_units,
  color_key
)
VALUES ($1, $2, $3, $4, $5, 'active', $6, 0, $7)
RETURNING *
    `,
    [user_id, title, message, "study", deadline, totalUnits, colorKey]
  );

  const goal = goalResult.rows[0];

  const today = new Date();
  const startDate = addDays(today, 1);

  const maxTasks = Math.min(totalUnits, 6);
  const tasksToCreate = [];

  for (let i = 1; i <= maxTasks; i++) {
    tasksToCreate.push({
      title: `Studiare capitolo ${i}`,
      description: `Sessione di studio per il capitolo ${i}.`,
      task_date: addDays(startDate, i - 1),
      start_time: "09:00",
      end_time: "10:30",
      type: "study",
      priority: i <= 2 ? "high" : "medium",
    });
  }

  tasksToCreate.push({
    title: `Ripasso capitoli 1-${maxTasks}`,
    description: "Sessione di ripasso intermedio.",
    task_date: addDays(startDate, maxTasks),
    start_time: "18:00",
    end_time: "19:00",
    type: "review",
    priority: "medium",
  });

  const createdTasks = [];

  for (const task of tasksToCreate) {
    const taskResult = await pool.query(
      `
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
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'todo', 'ai')
      RETURNING *
      `,
      [
        user_id,
        goal.id,
        task.title,
        task.description,
        task.task_date,
        task.start_time,
        task.end_time,
        task.type,
        task.priority,
      ]
    );

    createdTasks.push(taskResult.rows[0]);
  }

  const assistantMessage = `Ho creato un piano per "${title}" con ${totalUnits} capitoli entro il ${deadline}. Per ora ho generato le prime ${createdTasks.length} attività.`;

  await pool.query(
    `
    INSERT INTO ai_messages (
      user_id,
      role,
      content
    )
    VALUES
    ($1, 'user', $2),
    ($1, 'assistant', $3)
    `,
    [user_id, message, assistantMessage]
  );

  return {
    message: "Piano generato correttamente",
    assistant_message: assistantMessage,
    goal,
    tasks: createdTasks,
  };
}

async function rescheduleSkippedTasks({ user_id }) {
  const skippedResult = await pool.query(
    `
    SELECT *
    FROM tasks
    WHERE user_id = $1
      AND status = 'skipped'
    ORDER BY task_date ASC, start_time ASC
    `,
    [user_id]
  );

  const skippedTasks = skippedResult.rows;

  if (skippedTasks.length === 0) {
    return {
      message: "Non ci sono task saltate da ripianificare",
      rescheduled_tasks: [],
    };
  }

  const rescheduledTasks = [];

  for (let i = 0; i < skippedTasks.length; i++) {
    const task = skippedTasks[i];

    const newDate = new Date();
    newDate.setDate(newDate.getDate() + i + 1);

    const result = await pool.query(
      `
      UPDATE tasks
      SET
        task_date = $1,
        start_time = $2,
        end_time = $3,
        status = 'rescheduled',
        updated_at = NOW()
      WHERE id = $4
      RETURNING *
      `,
      [formatDateForDb(newDate), "09:00", "10:30", task.id]
    );

    rescheduledTasks.push(result.rows[0]);
  }

  const assistantMessage =
    skippedTasks.length === 1
      ? "Ho ripianificato 1 attività saltata."
      : `Ho ripianificato ${skippedTasks.length} attività saltate.`;

  await pool.query(
    `
    INSERT INTO ai_messages (
      user_id,
      role,
      content
    )
    VALUES ($1, 'assistant', $2)
    `,
    [user_id, assistantMessage]
  );

  return {
    message: assistantMessage,
    rescheduled_tasks: rescheduledTasks,
  };
}

module.exports = {
  generateAiPlan,
  generateMockPlan,
  rescheduleSkippedTasks,
};