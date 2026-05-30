const express = require("express");

const {
  getGoals,
  createGoal,
  updateGoalStatus,
  updateGoal,
  deleteGoal,
} = require("../controllers/goals.controller");

const router = express.Router();

router.get("/", getGoals);
router.post("/", createGoal);
router.patch("/:id/status", updateGoalStatus);
router.patch("/:id", updateGoal);
router.delete("/:id", deleteGoal);

module.exports = router;