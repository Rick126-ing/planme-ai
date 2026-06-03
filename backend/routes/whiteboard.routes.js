const express = require("express");

const {
  solveWhiteboard,
} = require("../controllers/whiteboard.controller");

const router = express.Router();

router.post("/solve", solveWhiteboard);

module.exports = router;