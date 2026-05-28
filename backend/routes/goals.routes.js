const express = require("express");

const {
  getGoals,
  createGoal,
  updateGoalStatus,
  deleteGoal,
} = require("../controllers/goals.controller");

const router = express.Router();

router.get("/", getGoals);
router.post("/", createGoal);
router.patch("/:id/status", updateGoalStatus);
router.delete("/:id", deleteGoal);

module.exports = router;