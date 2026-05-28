const express = require("express");
const pool = require("../config/db");

const router = express.Router();

router.get("/test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.json({
      status: "ok",
      message: "Database collegato correttamente",
      current_time: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("ERRORE DATABASE COMPLETO:", error);

    res.status(500).json({
      status: "error",
      message: "Errore collegamento database",
      error_message: error.message,
      error_code: error.code,
      error_detail: error.detail,
      error_stack: error.stack,
    });
  }
});

module.exports = router;