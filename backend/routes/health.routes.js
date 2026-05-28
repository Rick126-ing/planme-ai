const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "PlanMe AI backend attivo",
  });
});

module.exports = router;