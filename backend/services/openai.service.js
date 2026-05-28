const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function extractJson(rawText) {
  if (!rawText) {
    throw new Error("Risposta OpenAI vuota");
  }

  let text = rawText.trim();

  if (text.startsWith("```")) {
    text = text
      .replace(/^```json/i, "")
      .replace(/^```/i, "")
      .replace(/```$/i, "")
      .trim();
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("Nessun JSON trovato nella risposta OpenAI");
  }

  return text.slice(firstBrace, lastBrace + 1);
}

async function generatePlannerJson({ message }) {
console.log("USE_OPENAI_PLANNER:", process.env.USE_OPENAI_PLANNER);
console.log("OPENAI_API_KEY presente:", Boolean(process.env.OPENAI_API_KEY));
console.log("OPENAI_API_KEY inizia con sk:", process.env.OPENAI_API_KEY?.startsWith("sk-"));
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY mancante nel file .env");
  }

  const prompt = `
Sei il motore planner di PlanMe AI.

Devi trasformare il messaggio dell'utente in un JSON valido per creare:
- un goal di studio
- una lista di task

Rispondi SOLO con JSON valido.
Non aggiungere testo fuori dal JSON.

Regole:
- category deve essere "study"
- status task deve essere "todo"
- source task deve essere "ai"
- type task può essere: study, review, simulation, sport, work, lesson, break, reminder, personal
- priority può essere: low, medium, high
- Se manca una data, usa "2026-06-20"
- Se manca il numero capitoli, usa 12
- Genera massimo 8 task
- Usa date in formato YYYY-MM-DD
- Usa orari in formato HH:MM

Schema richiesto:
{
  "goal": {
    "title": "Esame di ...",
    "description": "...",
    "category": "study",
    "deadline": "YYYY-MM-DD",
    "total_units": 12
  },
  "tasks": [
    {
      "title": "Studiare capitolo 1",
      "description": "...",
      "task_date": "YYYY-MM-DD",
      "start_time": "09:00",
      "end_time": "10:30",
      "type": "study",
      "priority": "high",
      "status": "todo",
      "source": "ai"
    }
  ],
  "assistant_message": "Messaggio breve e utile per l'utente."
}

Messaggio utente:
${message}
`;

  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: prompt,
  });

  const rawText = response.output_text;
const jsonText = extractJson(rawText);

return JSON.parse(jsonText);
}

module.exports = {
  generatePlannerJson,
};