const express = require("express");

const {
  getWhiteboards,
  createWhiteboard,
  updateWhiteboard,
  deleteWhiteboard,
} = require("../controllers/whiteboards.controller");

const router = express.Router();

router.get("/", getWhiteboards);
router.post("/", createWhiteboard);
router.patch("/:id", updateWhiteboard);
router.delete("/:id", deleteWhiteboard);

module.exports = router;