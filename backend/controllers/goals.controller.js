const pool = require("../config/db");
const { getNextGoalColor } = require("../utils/goalColors");

async function getGoals(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        id,
        user_id,
        title,
        description,
        category,
        deadline,
        status,
        total_units,
        completed_units,
color_key,
created_at,
updated_at
      FROM goals
      ORDER BY created_at DESC
    `);

    res.json({
      count: result.rows.length,
      goals: result.rows,
    });
  } catch (error) {
    console.error("Errore getGoals:", error);

    res.status(500).json({
      error: "Errore durante il recupero dei goals",
      detail: error.message,
    });
  }
}

async function createGoal(req, res) {
  try {
    const {
      user_id,
      title,
      description,
      category,
      deadline,
      total_units,
    } = req.body;

    if (!user_id || !title) {
      return res.status(400).json({
        error: "user_id e title sono obbligatori",
      });
    }

    const colorKey = await getNextGoalColor(pool, user_id);

    const result = await pool.query(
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
  title,
  description || "",
  category || "study",
  deadline || null,
  total_units || 0,
  colorKey,
]
    );

    res.status(201).json({
      message: "Goal creato correttamente",
      goal: result.rows[0],
    });
  } catch (error) {
    console.error("Errore createGoal:", error);

    res.status(500).json({
      error: "Errore durante la creazione del goal",
      detail: error.message,
    });
  }
}

async function updateGoalStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ["active", "completed", "paused", "archived"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Stato goal non valido",
        allowedStatuses,
      });
    }

    const result = await pool.query(
      `
      UPDATE goals
      SET status = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Goal non trovato",
      });
    }

    res.json({
      message: "Stato goal aggiornato",
      goal: result.rows[0],
    });
  } catch (error) {
    console.error("Errore updateGoalStatus:", error);

    res.status(500).json({
      error: "Errore durante l'aggiornamento dello stato goal",
      detail: error.message,
    });
  }
}

async function deleteGoal(req, res) {
  try {
    const { id } = req.params;

    await pool.query("BEGIN");

    const deletedTasksResult = await pool.query(
      `
      DELETE FROM tasks
      WHERE goal_id = $1
      RETURNING *
      `,
      [id]
    );

    const deletedGoalResult = await pool.query(
      `
      DELETE FROM goals
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    if (deletedGoalResult.rows.length === 0) {
      await pool.query("ROLLBACK");

      return res.status(404).json({
        error: "Goal non trovato",
      });
    }

    await pool.query("COMMIT");

    res.json({
      message: "Goal e attività collegate eliminati correttamente",
      goal: deletedGoalResult.rows[0],
      deleted_tasks_count: deletedTasksResult.rows.length,
    });
  } catch (error) {
    await pool.query("ROLLBACK");

    console.error("Errore deleteGoal:", error);

    res.status(500).json({
      error: "Errore durante l'eliminazione del goal",
      detail: error.message,
    });
  }
}
async function updateGoal(req, res) {
  try {
    const { id } = req.params;

    const {
      title,
      description,
      category,
      deadline,
      status,
      total_units,
      completed_units,
      color_key,
    } = req.body;

    if (!title) {
      return res.status(400).json({
        error: "title è obbligatorio",
      });
    }

    const allowedStatuses = ["active", "completed", "paused", "archived"];
    const safeStatus = allowedStatuses.includes(status) ? status : "active";

    const result = await pool.query(
      `
      UPDATE goals
      SET
        title = $1,
        description = $2,
        category = $3,
        deadline = $4,
        status = $5,
        total_units = $6,
        completed_units = $7,
        color_key = $8,
        updated_at = NOW()
      WHERE id = $9
      RETURNING *
      `,
      [
        title,
        description || "",
        category || "study",
        deadline || null,
        safeStatus,
        Number(total_units) || 0,
        Number(completed_units) || 0,
        color_key || "neutral",
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Goal non trovato",
      });
    }

    res.json({
      message: "Goal aggiornato correttamente",
      goal: result.rows[0],
    });
  } catch (error) {
    console.error("Errore updateGoal:", error);

    res.status(500).json({
      error: "Errore durante l'aggiornamento del goal",
      detail: error.message,
    });
  }
}

module.exports = {
  getGoals,
  createGoal,
  updateGoalStatus,
  updateGoal,
  deleteGoal,
};