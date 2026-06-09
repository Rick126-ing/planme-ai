const pool = require("../config/db");

async function getWhiteboards(req, res) {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        error: "user_id è obbligatorio",
      });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        user_id,
        goal_id,
        title,
        subject,
        content,
        drawing_data,
        zoom,
        pan_x,
        pan_y,
        created_at,
        updated_at
      FROM whiteboards
      WHERE user_id = $1
      ORDER BY updated_at DESC
      `,
      [user_id]
    );

    return res.json({
      count: result.rows.length,
      whiteboards: result.rows,
    });
  } catch (error) {
    console.error("Errore getWhiteboards:", error);

    return res.status(500).json({
      error: "Errore durante il caricamento delle lavagne",
      detail: error.message,
    });
  }
}

async function createWhiteboard(req, res) {
  try {
    const {
      user_id,
      goal_id,
      title,
      subject,
      content,
      drawing_data,
      zoom,
      pan_x,
      pan_y,
    } = req.body;

    if (!user_id) {
      return res.status(400).json({
        error: "user_id è obbligatorio",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO whiteboards (
        user_id,
        goal_id,
        title,
        subject,
        content,
        drawing_data,
        zoom,
        pan_x,
        pan_y
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
      `,
      [
        user_id,
        goal_id || null,
        title?.trim() || "Nuova lavagna",
        subject?.trim() || "",
        content || "",
        drawing_data || null,
        Number(zoom) || 1,
        Number(pan_x) || 0,
        Number(pan_y) || 0,
      ]
    );

    return res.status(201).json({
      message: "Lavagna creata correttamente",
      whiteboard: result.rows[0],
    });
  } catch (error) {
    console.error("Errore createWhiteboard:", error);

    return res.status(500).json({
      error: "Errore durante la creazione della lavagna",
      detail: error.message,
    });
  }
}

async function updateWhiteboard(req, res) {
  try {
    const { id } = req.params;

    const {
      user_id,
      goal_id,
      title,
      subject,
      content,
      drawing_data,
      zoom,
      pan_x,
      pan_y,
    } = req.body;

    if (!user_id) {
      return res.status(400).json({
        error: "user_id è obbligatorio",
      });
    }

    if (!title?.trim()) {
      return res.status(400).json({
        error: "title è obbligatorio",
      });
    }

    const result = await pool.query(
      `
      UPDATE whiteboards
      SET
        goal_id = $1,
        title = $2,
        subject = $3,
        content = $4,
        drawing_data = $5,
        zoom = $6,
        pan_x = $7,
        pan_y = $8,
        updated_at = NOW()
      WHERE id = $9
        AND user_id = $10
      RETURNING *
      `,
      [
        goal_id || null,
        title.trim(),
        subject?.trim() || "",
        content || "",
        drawing_data || null,
        Number(zoom) || 1,
        Number(pan_x) || 0,
        Number(pan_y) || 0,
        id,
        user_id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Lavagna non trovata",
      });
    }

    return res.json({
      message: "Lavagna aggiornata correttamente",
      whiteboard: result.rows[0],
    });
  } catch (error) {
    console.error("Errore updateWhiteboard:", error);

    return res.status(500).json({
      error: "Errore durante l'aggiornamento della lavagna",
      detail: error.message,
    });
  }
}

async function deleteWhiteboard(req, res) {
  try {
    const { id } = req.params;
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        error: "user_id è obbligatorio",
      });
    }

    const result = await pool.query(
      `
      DELETE FROM whiteboards
      WHERE id = $1
        AND user_id = $2
      RETURNING *
      `,
      [id, user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Lavagna non trovata",
      });
    }

    return res.json({
      message: "Lavagna eliminata correttamente",
      whiteboard: result.rows[0],
    });
  } catch (error) {
    console.error("Errore deleteWhiteboard:", error);

    return res.status(500).json({
      error: "Errore durante l'eliminazione della lavagna",
      detail: error.message,
    });
  }
}

module.exports = {
  getWhiteboards,
  createWhiteboard,
  updateWhiteboard,
  deleteWhiteboard,
};