const pool = require("../config/db");

async function getTasks(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        id,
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
        source,
        created_at,
        updated_at
      FROM tasks
      ORDER BY task_date ASC, start_time ASC
    `);

    res.json({
      count: result.rows.length,
      tasks: result.rows,
    });
  } catch (error) {
    console.error("Errore getTasks:", error);

    res.status(500).json({
      error: "Errore durante il recupero delle task",
      detail: error.message,
    });
  }
}

async function createTask(req, res) {
  try {
    const {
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
      source,
    } = req.body;

    if (!user_id || !title || !task_date) {
      return res.status(400).json({
        error: "user_id, title e task_date sono obbligatori",
      });
    }

    const result = await pool.query(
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
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
      `,
      [
        user_id,
        goal_id || null,
        title,
        description || "",
        task_date,
        start_time || null,
        end_time || null,
        type || "personal",
        priority || "medium",
        status || "todo",
        source || "manual",
      ]
    );

    res.status(201).json({
      message: "Task creata correttamente",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Errore createTask:", error);

    res.status(500).json({
      error: "Errore durante la creazione della task",
      detail: error.message,
    });
  }
}

async function updateTaskStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "todo",
      "in_progress",
      "completed",
      "skipped",
      "rescheduled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Stato non valido",
        allowedStatuses,
      });
    }

    const currentTaskResult = await pool.query(
      `
      SELECT *
      FROM tasks
      WHERE id = $1
      `,
      [id]
    );

    if (currentTaskResult.rows.length === 0) {
      return res.status(404).json({
        error: "Task non trovata",
      });
    }

    const currentTask = currentTaskResult.rows[0];

    const result = await pool.query(
      `
      UPDATE tasks
      SET status = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      [status, id]
    );

    const updatedTask = result.rows[0];

    const isStudyTask =
      updatedTask.goal_id &&
      ["study", "review", "simulation"].includes(updatedTask.type);

    const becameCompleted =
      currentTask.status !== "completed" && status === "completed";

    const becameNotCompleted =
      currentTask.status === "completed" && status !== "completed";

    if (isStudyTask && becameCompleted) {
      await pool.query(
        `
        UPDATE goals
        SET completed_units = LEAST(completed_units + 1, total_units),
            updated_at = NOW()
        WHERE id = $1
        `,
        [updatedTask.goal_id]
      );
    }

    if (isStudyTask && becameNotCompleted) {
      await pool.query(
        `
        UPDATE goals
        SET completed_units = GREATEST(completed_units - 1, 0),
            updated_at = NOW()
        WHERE id = $1
        `,
        [updatedTask.goal_id]
      );
    }

    res.json({
      message: "Stato task aggiornato",
      task: updatedTask,
    });
  } catch (error) {
    console.error("Errore updateTaskStatus:", error);

    res.status(500).json({
      error: "Errore durante l'aggiornamento dello stato task",
      detail: error.message,
    });
  }
}

async function deleteTask(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM tasks
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Task non trovata",
      });
    }

    res.json({
      message: "Task eliminata correttamente",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Errore deleteTask:", error);

    res.status(500).json({
      error: "Errore durante l'eliminazione della task",
      detail: error.message,
    });
  }
}

async function updateTask(req, res) {
  try {
    const { id } = req.params;

    const {
      goal_id,
      title,
      description,
      task_date,
      start_time,
      end_time,
      type,
      priority,
    } = req.body;

    if (!title || !task_date) {
      return res.status(400).json({
        error: "title e task_date sono obbligatori",
      });
    }

    const allowedTypes = [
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

    const allowedPriorities = ["low", "medium", "high"];

    const safeType = allowedTypes.includes(type) ? type : "personal";
    const safePriority = allowedPriorities.includes(priority)
      ? priority
      : "medium";

    const result = await pool.query(
      `
      UPDATE tasks
      SET
        goal_id = $1,
        title = $2,
        description = $3,
        task_date = $4,
        start_time = $5,
        end_time = $6,
        type = $7,
        priority = $8,
        updated_at = NOW()
      WHERE id = $9
      RETURNING *
      `,
      [
        goal_id || null,
        title,
        description || "",
        task_date,
        start_time || null,
        end_time || null,
        safeType,
        safePriority,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Task non trovata",
      });
    }

    res.json({
      message: "Task aggiornata correttamente",
      task: result.rows[0],
    });
  } catch (error) {
    console.error("Errore updateTask:", error);

    res.status(500).json({
      error: "Errore durante l'aggiornamento della task",
      detail: error.message,
    });
  }
}

module.exports = {
  getTasks,
  createTask,
  updateTaskStatus,
  updateTask,
  deleteTask,
};