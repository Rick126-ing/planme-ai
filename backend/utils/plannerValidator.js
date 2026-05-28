const ALLOWED_TYPES = [
  "study",
  "review",
  "simulation",
  "sport",
  "work",
  "lesson",
  "break",
  "reminder",
  "personal",
];

const ALLOWED_PRIORITIES = ["low", "medium", "high"];

function isValidDate(value) {
  if (!value || typeof value !== "string") return false;

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

  if (!dateRegex.test(value)) return false;

  const date = new Date(value);
  return !Number.isNaN(date.getTime());
}

function isValidTime(value) {
  if (!value || typeof value !== "string") return false;

  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

  return timeRegex.test(value);
}

function normalizeGoal(goal, fallbackMessage) {
  const safeGoal = goal && typeof goal === "object" ? goal : {};

  return {
    title:
      typeof safeGoal.title === "string" && safeGoal.title.trim()
        ? safeGoal.title.trim()
        : "Obiettivo generato da IA",

    description:
      typeof safeGoal.description === "string" && safeGoal.description.trim()
        ? safeGoal.description.trim()
        : fallbackMessage,

    category: "study",

    deadline: isValidDate(safeGoal.deadline)
      ? safeGoal.deadline
      : "2026-06-20",

    total_units:
      Number.isInteger(Number(safeGoal.total_units)) &&
      Number(safeGoal.total_units) > 0
        ? Number(safeGoal.total_units)
        : 12,
  };
}

function normalizeTask(task, index) {
  const safeTask = task && typeof task === "object" ? task : {};

  const type = ALLOWED_TYPES.includes(safeTask.type)
    ? safeTask.type
    : "study";

  const priority = ALLOWED_PRIORITIES.includes(safeTask.priority)
    ? safeTask.priority
    : "medium";

  let startTime = isValidTime(safeTask.start_time)
    ? safeTask.start_time
    : "09:00";

  let endTime = isValidTime(safeTask.end_time)
    ? safeTask.end_time
    : "10:30";

  if (endTime <= startTime) {
    startTime = "09:00";
    endTime = "10:30";
  }

  return {
    title:
      typeof safeTask.title === "string" && safeTask.title.trim()
        ? safeTask.title.trim()
        : `Attività ${index + 1}`,

    description:
      typeof safeTask.description === "string"
        ? safeTask.description.trim()
        : "",

    task_date: isValidDate(safeTask.task_date)
      ? safeTask.task_date
      : "2026-06-20",

    start_time: startTime,
    end_time: endTime,

    type,
    priority,
    status: "todo",
    source: "ai",
  };
}

function normalizePlannerData(plannerData, fallbackMessage) {
  const safeData =
    plannerData && typeof plannerData === "object" ? plannerData : {};

  const goal = normalizeGoal(safeData.goal, fallbackMessage);

  const rawTasks = Array.isArray(safeData.tasks) ? safeData.tasks : [];

  const tasks = rawTasks
    .slice(0, 8)
    .map((task, index) => normalizeTask(task, index));

  const finalTasks =
    tasks.length > 0
      ? tasks
      : [
          {
            title: "Sessione di studio iniziale",
            description: "Prima attività generata automaticamente.",
            task_date: goal.deadline,
            start_time: "09:00",
            end_time: "10:30",
            type: "study",
            priority: "medium",
            status: "todo",
            source: "ai",
          },
        ];

  return {
    goal,
    tasks: finalTasks,
    assistant_message:
      typeof safeData.assistant_message === "string" &&
      safeData.assistant_message.trim()
        ? safeData.assistant_message.trim()
        : `Ho creato un piano per "${goal.title}" con ${finalTasks.length} attività.`,
  };
}

module.exports = {
  normalizePlannerData,
};