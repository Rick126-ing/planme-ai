const express = require("express");

const {
  generatePlan,
  reschedulePlan,
} = require("../controllers/planner.controller");

const router = express.Router();

router.post("/generate", generatePlan);
router.post("/reschedule", reschedulePlan);

module.exports = router;