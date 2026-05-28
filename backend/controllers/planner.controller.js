const {
  generateAiPlan,
  generateMockPlan,
  rescheduleSkippedTasks,
} = require("../services/planner.service");

async function generatePlan(req, res) {
  try {
    const { user_id, message } = req.body;

    if (!user_id || !message) {
      return res.status(400).json({
        error: "user_id e message sono obbligatori",
      });
    }

    const useAi = process.env.OPENAI_API_KEY && process.env.USE_OPENAI_PLANNER === "true";

const result = useAi
  ? await generateAiPlan({ user_id, message })
  : await generateMockPlan({ user_id, message });

    res.status(201).json(result);
  } catch (error) {
    console.error("Errore generatePlan:", error);

    res.status(500).json({
      error: "Errore durante la generazione del piano",
      detail: error.message,
    });
  }
}

async function reschedulePlan(req, res) {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({
        error: "user_id è obbligatorio",
      });
    }

    const result = await rescheduleSkippedTasks({
      user_id,
    });

    res.json(result);
  } catch (error) {
    console.error("Errore reschedulePlan:", error);

    res.status(500).json({
      error: "Errore durante la ripianificazione",
      detail: error.message,
    });
  }
}

module.exports = {
  generatePlan,
  reschedulePlan,
};