const express = require("express");
const cors = require("cors");

const healthRoutes = require("./routes/health.routes");
const tasksRoutes = require("./routes/tasks.routes");
const goalsRoutes = require("./routes/goals.routes");
const dbRoutes = require("./routes/db.routes");
const plannerRoutes = require("./routes/planner.routes");
const whiteboardRoutes = require("./routes/whiteboard.routes");
const whiteboardsRoutes = require("./routes/whiteboards.routes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "20mb" }));

app.use("/api/health", healthRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/goals", goalsRoutes);
app.use("/api/db", dbRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api/whiteboard", whiteboardRoutes);
app.use("/api/whiteboards", whiteboardsRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint non trovato",
  });
});

module.exports = app;