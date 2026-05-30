const express = require("express");

const {
  getTasks,
  createTask,
  updateTaskStatus,
  updateTask,
  deleteTask,
} = require("../controllers/tasks.controller");

const router = express.Router();

router.get("/", getTasks);
router.post("/", createTask);
router.patch("/:id/status", updateTaskStatus);
router.patch("/:id", updateTask);
router.delete("/:id", deleteTask);

module.exports = router;