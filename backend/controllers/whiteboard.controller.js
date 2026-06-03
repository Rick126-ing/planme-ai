const { generateWhiteboardAnswer } = require("../services/openai.service");

async function solveWhiteboard(req, res) {
  try {
    const { input, mode, subject, imageData } = req.body;

    console.log("WHITEBOARD BODY CHECK:", {
      hasInput: typeof input === "string" && input.trim().length > 0,
      hasImageData: typeof imageData === "string",
      imageStart:
        typeof imageData === "string" ? imageData.slice(0, 30) : null,
    });

    const hasText = typeof input === "string" && input.trim().length > 0;

    const hasImage =
      typeof imageData === "string" &&
      imageData.startsWith("data:image/");

    if (!hasText && !hasImage) {
      return res.status(400).json({
        error: "Scrivi testo o disegna qualcosa nella lavagna",
      });
    }

    const result = await generateWhiteboardAnswer({
      input: input || "",
      mode: mode || "explain",
      subject: subject || "",
      imageData: hasImage ? imageData : null,
    });

    res.json({
      message: "Risposta generata correttamente",
      result,
    });
  } catch (error) {
    console.error("Errore solveWhiteboard:", error);

    res.status(500).json({
      error: "Errore durante l'elaborazione della lavagna IA",
      detail: error.message,
      status: error.status,
      code: error.code,
      type: error.type,
    });
  }
}

module.exports = {
  solveWhiteboard,
};