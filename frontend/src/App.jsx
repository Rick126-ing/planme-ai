import { useEffect, useRef, useState } from "react";
import "./App.css";
 
const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `http://${window.location.hostname}:3000/api`;
const TEST_USER_ID = "11111111-1111-1111-1111-111111111111";
const WHITEBOARDS_STORAGE_KEY = "planme-whiteboards";
const WHITEBOARD_HISTORY_LIMIT = 30;
const WHITEBOARD_CANVAS_WIDTH = 3000;
const WHITEBOARD_CANVAS_HEIGHT = 2200;
const WHITEBOARD_MIN_ZOOM = 0.35;
const WHITEBOARD_MAX_ZOOM = 2.5;
 
function formatDate(value) {
  if (!value) return "--";
  return new Date(value).toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
 
function formatTime(value) {
  if (!value) return "--";
  return value.slice(0, 5);
}
 
function getLocalDateString(value = new Date()) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
 
function formatLongDate(value) {
  return new Date(value).toLocaleDateString("it-IT", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
 
function addDaysToDateString(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}
 
function getWeekDays(dateString) {
  const selected = new Date(`${dateString}T12:00:00`);
  const day = selected.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(selected);
  monday.setDate(selected.getDate() + mondayOffset);
 
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return {
      dateString: getLocalDateString(date),
      dayName: date.toLocaleDateString("it-IT", { weekday: "short" }),
      dayNumber: date.toLocaleDateString("it-IT", { day: "2-digit" }),
    };
  });
}
 
/* Priority and status labels */
const PRIORITY_LABEL = { high: "Alta", medium: "Media", low: "Bassa" };
const STATUS_LABEL = {
  todo: "Da fare",
  completed: "Completata",
  skipped: "Saltata",
  rescheduled: "Ripianificata",
};
 
function App() {
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [message, setMessage] = useState("");
  const [plannerResponse, setPlannerResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState("all");
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [activeSection, setActiveSection] = useState("dashboard");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
const [editingTask, setEditingTask] = useState(null);
const [goalModalOpen, setGoalModalOpen] = useState(false);
const [editingGoal, setEditingGoal] = useState(null);
const [whiteboardContent, setWhiteboardContent] = useState("");
const [whiteboardSubject, setWhiteboardSubject] = useState("");
const [whiteboardGoalId, setWhiteboardGoalId] = useState("");
const [whiteboardLoading, setWhiteboardLoading] = useState(false);
const [whiteboardChatMessages, setWhiteboardChatMessages] = useState([]);
const [whiteboardChatInput, setWhiteboardChatInput] = useState("");
const [whiteboardChatLoading, setWhiteboardChatLoading] = useState(false);
const [whiteboards, setWhiteboards] = useState([]);
const [activeWhiteboardId, setActiveWhiteboardId] = useState("");

const whiteboardCanvasRef = useRef(null);
const whiteboardPreviewCanvasRef = useRef(null);
const whiteboardChatEndRef = useRef(null);
const hasWhiteboardDrawingRef = useRef(false);
const whiteboardHistoryRef = useRef({});
const whiteboardHistoryIndexRef = useRef({});
const restoringWhiteboardHistoryRef = useRef(false);

const [canUndoWhiteboard, setCanUndoWhiteboard] = useState(false);
const [canRedoWhiteboard, setCanRedoWhiteboard] = useState(false);
const whiteboardViewportRef = useRef(null);
const whiteboardPanStartRef = useRef(null);
const [whiteboardTool, setWhiteboardTool] = useState("text");
const [lastCanvasTool, setLastCanvasTool] = useState("pen");
const [isDrawing, setIsDrawing] = useState(false);
const [penColor, setPenColor] = useState("#E8EAFF");
const [penSize, setPenSize] = useState(4);
const [hasWhiteboardDrawing, setHasWhiteboardDrawing] = useState(false);
const [whiteboardZoom, setWhiteboardZoom] = useState(1);
const [whiteboardPan, setWhiteboardPan] = useState({ x: 0, y: 0 });
const [isPanning, setIsPanning] = useState(false);
const [goalForm, setGoalForm] = useState({
  title: "",
  description: "",
  category: "study",
  deadline: getLocalDateString(),
  status: "active",
  total_units: 0,
  completed_units: 0,
  color_key: "neutral",
});
const [taskForm, setTaskForm] = useState({
  title: "",
  description: "",
  task_date: getLocalDateString(),
  start_time: "09:00",
  end_time: "10:30",
  type: "personal",
  priority: "medium",
  goal_id: "",
});
 
  async function loadData() {
    try {
      const [tasksRes, goalsRes] = await Promise.all([
        fetch(`${API_BASE}/tasks`),
        fetch(`${API_BASE}/goals`),
      ]);
      const tasksData = await tasksRes.json();
      const goalsData = await goalsRes.json();
      setTasks(tasksData.tasks || []);
      setGoals(goalsData.goals || []);
    } catch (error) {
      console.error("Errore caricamento dati:", error);
    }
  }

  async function runWhiteboardAI(mode) {
  const canvas = whiteboardCanvasRef.current;

  if (canvas && canvas.dataset.ready !== "true") {
    setupWhiteboardCanvas();
  }

  const imageData =
    canvas && hasWhiteboardDrawingRef.current
      ? canvas.toDataURL("image/png")
      : null;

  console.log("Lavagna payload:", {
    hasText: Boolean(whiteboardContent.trim()),
    hasWhiteboardDrawing,
    hasWhiteboardDrawingRef: hasWhiteboardDrawingRef.current,
    hasImage: Boolean(imageData),
  });

  if (!whiteboardContent.trim() && !imageData) {
    alert("Scrivi o disegna prima qualcosa nella lavagna.");
    return;
  }

  const selectedGoal = goals.find((goal) => goal.id === whiteboardGoalId);

  const subject =
    whiteboardSubject.trim() ||
    selectedGoal?.title ||
    "Materia non specificata";

  try {
    setWhiteboardLoading(true);

    const res = await fetch(`${API_BASE}/whiteboard/solve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: whiteboardContent,
        subject,
        mode,
        imageData,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Errore Lavagna IA:", data);
      alert(
        data.error ||
          data.detail ||
          "Errore durante l'elaborazione della Lavagna IA."
      );
      return;
    }

    const modeTitle = {
      solve: "Soluzione IA",
      correct: "Correzione IA",
      explain: "Spiegazione IA",
    };

    const aiBlock = `


────────────────────────────────
${modeTitle[mode] || "Intervento IA"}
Materia/contesto: ${subject}
Origine: ${imageData ? "lavagna a penna + testo" : "testo"}
────────────────────────────────

${data.result}
`;

    if (imageData) {
      drawAiAnswerOnCanvas({
        title: modeTitle[mode] || "Intervento IA",
        subject,
        text: data.result,
      });

      setWhiteboardTool("pen");
    } else {
  const nextContent = `${whiteboardContent}${aiBlock}`;

  setWhiteboardTool("text");
  setWhiteboardContent(nextContent);

  setTimeout(() => {
    saveCurrentWhiteboard(nextContent);
    recordWhiteboardHistory(nextContent);
  }, 50);
}
  } catch (error) {
    console.error("Errore Lavagna IA:", error);
    alert("Errore collegamento con il backend.");
  } finally {
    setWhiteboardLoading(false);
  }
}

function normalizeWhiteboardAiAnswer(rawAnswer) {
  let text = String(rawAnswer || "");

  text = text
    .replace(/\\\[/g, "")
    .replace(/\\\]/g, "")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 / $2")
    .replace(/^\s*-{3,}\s*$/gm, "")
    .replace(/^\s*\|.*\|\s*$/gm, "")
    .replace(/^\s*Sezione principale\s*$/gmi, "Concetti chiave")
    .replace(/^\s*Riassumendo\s*$/gmi, "Mini schema finale")
    .replace(/^\s*Se vuoi,.*$/gmi, "")
    .replace(/^\s*Posso anche.*$/gmi, "")
    .replace(/^\s*Fammi sapere.*$/gmi, "")
    .replace(/\n\s*\n+/g, "\n");

  const rawLines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const mergedLines = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];

    // Caso:
    // •
    // testo
    if (/^[-*•]\s*$/.test(line)) {
      const nextLine = rawLines[i + 1];

      if (nextLine) {
        mergedLines.push(`- ${nextLine}`);
        i += 1;
      }

      continue;
    }

    // Caso:
    // 1
    // testo
    // Lo trasformiamo in bullet, non in elenco numerato.
    if (/^\d+$/.test(line)) {
      const nextLine = rawLines[i + 1];

      if (nextLine) {
        mergedLines.push(`- ${nextLine}`);
        i += 1;
      }

      continue;
    }

    mergedLines.push(line);
  }

  const finalLines = [];

  mergedLines.forEach((line, index) => {
    let cleanLine = line.trim();

    if (!cleanLine) return;

    const lower = cleanLine.toLowerCase();

    if (index === 0 && !cleanLine.startsWith("#")) {
      finalLines.push(`# ${cleanLine}`);
      return;
    }

    if (
      [
        "concetti chiave",
        "valori / casi importanti",
        "valori importanti",
        "casi importanti",
        "quando serve ricordarlo",
        "mini schema finale",
        "sintesi finale",
        "schema finale",
        "in pratica",
        "da ricordare",
      ].includes(lower)
    ) {
      finalLines.push("");
      finalLines.push(`## ${cleanLine}`);
      return;
    }

    if (/^•\s+/.test(cleanLine)) {
      cleanLine = cleanLine.replace(/^•\s+/, "- ");
    }

    if (/^\d+\.\s+/.test(cleanLine)) {
      cleanLine = cleanLine.replace(/^\d+\.\s+/, "- ");
    }

    const keyValueMatch = cleanLine.match(/^([^:]{2,80}):\s*(.+)$/);

    if (
      keyValueMatch &&
      !cleanLine.startsWith("-") &&
      !cleanLine.includes("=")
    ) {
      finalLines.push(
        `- **${keyValueMatch[1].trim()}:** ${keyValueMatch[2].trim()}`
      );
      return;
    }

    if (/^[-*•–—]\s*([^:*]{2,80}):\s*(.+)$/.test(cleanLine)) {
  cleanLine = cleanLine.replace(
    /^[-*•–—]\s*([^:*]{2,80}):\s*(.+)$/,
    "- **$1:** $2"
  );
}

    cleanLine = cleanLine
      .replace(/:\s{2,}/g, ": ")
      .replace(/\s{2,}/g, " ");

    if (
      cleanLine.includes("=") &&
      cleanLine.endsWith(":")
    ) {
      cleanLine = cleanLine.slice(0, -1);
    }

    finalLines.push(cleanLine);
  });

  return finalLines.join("\n");
}

async function sendWhiteboardChatMessage(event) {
  event?.preventDefault();

  const text = whiteboardChatInput.trim();

  if (!text || whiteboardChatLoading) return;

  const userMessage = {
    id: crypto.randomUUID(),
    role: "user",
    content: text,
    createdAt: new Date().toISOString(),
  };

  const messagesWithUser = [
    ...whiteboardChatMessages,
    userMessage,
  ];

  setWhiteboardChatMessages(messagesWithUser);
  setWhiteboardChatInput("");
  setWhiteboardChatLoading(true);

  const userContent = stringifyWhiteboardChatMessages(
    messagesWithUser
  );

  setWhiteboardContent(userContent);
  saveCurrentWhiteboard(userContent);

  try {
    const prompt = buildWhiteboardChatPrompt(
      messagesWithUser,
      whiteboardSubject
    );

    const res = await fetch(`${API_BASE}/whiteboard/solve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        input: prompt,
        mode: "explain",
        subject: whiteboardSubject,
        imageData: null,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error ||
          data.detail ||
          "Errore durante la risposta AI"
      );
    }

    const rawAiAnswer =
  data.answer ||
  data.result ||
  data.message ||
  "Risposta AI non disponibile.";

const aiMessage = {
  id: crypto.randomUUID(),
  role: "assistant",
  content: normalizeWhiteboardAiAnswer(rawAiAnswer),
  createdAt: new Date().toISOString(),
};

    const messagesWithAi = [
      ...messagesWithUser,
      aiMessage,
    ];

    setWhiteboardChatMessages(messagesWithAi);

    const aiContent = stringifyWhiteboardChatMessages(
      messagesWithAi
    );

    setWhiteboardContent(aiContent);
    saveCurrentWhiteboard(aiContent);
  } catch (error) {
    console.error("Errore chat lavagna:", error);

    const errorMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content:
        "Si è verificato un errore durante la risposta AI. Riprova tra poco.",
      createdAt: new Date().toISOString(),
    };

    const messagesWithError = [
      ...messagesWithUser,
      errorMessage,
    ];

    setWhiteboardChatMessages(messagesWithError);

    const errorContent = stringifyWhiteboardChatMessages(
      messagesWithError
    );

    setWhiteboardContent(errorContent);
    saveCurrentWhiteboard(errorContent);
  } finally {
    setWhiteboardChatLoading(false);
  }
}

function resetWhiteboardChat() {
  if (whiteboardChatLoading) return;

  const hasMessages = whiteboardChatMessages.length > 0;

  if (hasMessages) {
    const confirmed = window.confirm(
      "Vuoi iniziare una nuova chat? La conversazione attuale verrà cancellata da questa lavagna."
    );

    if (!confirmed) return;
  }

  const emptyChatContent = stringifyWhiteboardChatMessages([]);

  setWhiteboardChatMessages([]);
  setWhiteboardChatInput("");
  setWhiteboardContent(emptyChatContent);

  saveCurrentWhiteboard(emptyChatContent);
}

function createEmptyWhiteboard(title = "Nuova lavagna") {
  return {
    id: crypto.randomUUID(),
    title,
    goalId: "",
    subject: "",
    content: "",
    drawingData: null,
    zoom: 1,
    pan: { x: 0, y: 0 },
    updatedAt: new Date().toISOString(),
  };
}

function mapDatabaseWhiteboard(row) {
  return {
    id: row.id,
    title: row.title || "Nuova lavagna",
    goalId: row.goal_id || "",
    subject: row.subject || "",
    content: row.content || "",
    drawingData: row.drawing_data || null,
    zoom: Number(row.zoom) || 1,
    pan: {
      x: Number(row.pan_x) || 0,
      y: Number(row.pan_y) || 0,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createWhiteboardPayload(whiteboard) {
  return {
    user_id: TEST_USER_ID,
    goal_id: whiteboard.goalId || null,
    title: whiteboard.title || "Nuova lavagna",
    subject: whiteboard.subject || "",
    content: whiteboard.content || "",
    drawing_data: whiteboard.drawingData || null,
    zoom: Number(whiteboard.zoom) || 1,
    pan_x: Number(whiteboard.pan?.x) || 0,
    pan_y: Number(whiteboard.pan?.y) || 0,
  };
}

function parseWhiteboardChatContent(content) {
  if (!content) return [];

  try {
    const parsed = JSON.parse(content);

    if (
      parsed?.type === "whiteboard-chat-v1" &&
      Array.isArray(parsed.messages)
    ) {
      return parsed.messages;
    }
  } catch (error) {
    // Vecchio contenuto testuale: lo importiamo come primo messaggio.
  }

  return [
    {
      id: crypto.randomUUID(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    },
  ];
}

function stringifyWhiteboardChatMessages(messages) {
  return JSON.stringify({
    type: "whiteboard-chat-v1",
    messages,
  });
}

function buildWhiteboardChatPrompt(messages, subject) {
  const recentMessages = messages.slice(-10);

  const conversation = recentMessages
    .map((message) => {
      const speaker =
        message.role === "user" ? "Studente" : "PlanMe AI";

      return `${speaker}: ${message.content}`;
    })
    .join("\n\n");

  const lastUserMessage =
    [...messages]
      .reverse()
      .find((message) => message.role === "user")
      ?.content || "";

  return `
Sei PlanMe AI, un tutor di studio tecnico, preciso e visivamente ordinato.

Materia o contesto:
${subject || "Non specificato"}

Conversazione recente:
${conversation}

Ultima richiesta dello studente:
${lastUserMessage}

OBIETTIVO:
Rispondi all'ultima richiesta dello studente seguendo il filo della conversazione.
Se lo studente dice "approfondisci", "spiegalo meglio", "fammi esempi", "con esempi grafici", "continua", devi partire dall'argomento già discusso e svilupparlo, senza ricominciare da zero.

STILE:
- Usa un tono tecnico ma comprensibile.
- Non fare risposte generiche.
- Non ripetere inutilmente tutta la spiegazione precedente.
- Se la domanda è semplice, rispondi in modo sintetico.
- Se la domanda è complessa, puoi usare più sezioni.
- Usa titoli chiari con ##.
- Usa punti elenco con "- **Nome:** testo".
- Non usare il simbolo "•".
- Non usare tabelle Markdown.
- Non usare linee separatrici tipo "---".
- Non usare formule LaTeX.
- Scrivi formule in testo semplice, per esempio: **ΔU = Q - L**.
- Non chiudere con frasi tipo "Se vuoi posso..." o "Fammi sapere...".

QUANDO LA DOMANDA È COMPLESSA:
Puoi organizzare la risposta così, ma solo se serve:

# Titolo breve con massimo 1 emoji

## Idea centrale
- **Concetto chiave:** spiegazione.

## Spiegazione passo passo
- **Passo 1:** spiegazione.
- **Passo 2:** spiegazione.
- **Passo 3:** spiegazione.

## Esempio guidato
- **Situazione:** descrizione concreta.
- **Cosa succede:** spiegazione.
- **Risultato:** conclusione.

## Schema grafico testuale
Usa piccoli schemi testuali, per esempio:
Sistema riceve calore → energia interna aumenta → può compiere lavoro

Oppure grafici descritti così:
Asse X: Volume
Asse Y: Pressione
Area sotto la curva: lavoro

## Errori da evitare
- **Errore comune:** correzione.

## Sintesi finale
- **Da ricordare:** concetto finale.

IMPORTANTE:
La risposta deve essere bella da leggere nella chat di PlanMe AI, utile per studiare e adatta a una demo pubblica.
`.trim();
}

async function createWhiteboardInDatabase(whiteboard) {
  const res = await fetch(`${API_BASE}/whiteboards`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(
      createWhiteboardPayload(whiteboard)
    ),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data.error ||
        data.detail ||
        "Errore durante la creazione della lavagna"
    );
  }

  return mapDatabaseWhiteboard(data.whiteboard);
}

async function updateWhiteboardInDatabase(whiteboard) {
  const res = await fetch(
    `${API_BASE}/whiteboards/${whiteboard.id}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        createWhiteboardPayload(whiteboard)
      ),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data.error ||
        data.detail ||
        "Errore durante il salvataggio della lavagna"
    );
  }

  return mapDatabaseWhiteboard(data.whiteboard);
}

async function deleteWhiteboardFromDatabase(id) {
  const res = await fetch(
    `${API_BASE}/whiteboards/${id}?user_id=${encodeURIComponent(
      TEST_USER_ID
    )}`,
    {
      method: "DELETE",
    }
  );

  const data = await res.json();

  if (!res.ok && res.status !== 404) {
    throw new Error(
      data.error ||
        data.detail ||
        "Errore durante l'eliminazione della lavagna"
    );
  }

  return data;
}

async function loadWhiteboards() {
  try {
    const res = await fetch(
      `${API_BASE}/whiteboards?user_id=${encodeURIComponent(
        TEST_USER_ID
      )}`
    );

    const data = await res.json();

    if (!res.ok) {
      throw new Error(
        data.error ||
          data.detail ||
          "Errore caricamento lavagne"
      );
    }

    const databaseWhiteboards = (
      data.whiteboards || []
    ).map(mapDatabaseWhiteboard);

    if (databaseWhiteboards.length > 0) {
      persistWhiteboards(databaseWhiteboards);

      const firstWhiteboard = databaseWhiteboards[0];

      setActiveWhiteboardId(firstWhiteboard.id);

      setTimeout(() => {
        applyWhiteboardState(firstWhiteboard);
      }, 80);

      return;
    }

    // Database vuoto: prova a migrare le lavagne locali.
    const savedLocal = localStorage.getItem(
      WHITEBOARDS_STORAGE_KEY
    );

    let localWhiteboards = [];

    if (savedLocal) {
      try {
        const parsed = JSON.parse(savedLocal);

        if (Array.isArray(parsed)) {
          localWhiteboards = parsed;
        }
      } catch (error) {
        console.error(
          "Errore lettura lavagne locali:",
          error
        );
      }
    }

    if (localWhiteboards.length === 0) {
      localWhiteboards = [
        createEmptyWhiteboard("Lavagna 1"),
      ];
    }

    const migratedWhiteboards = [];

    for (const localWhiteboard of localWhiteboards) {
      try {
        const created =
          await createWhiteboardInDatabase(
            localWhiteboard
          );

        migratedWhiteboards.push(created);
      } catch (error) {
        console.error(
          "Errore migrazione lavagna:",
          localWhiteboard.title,
          error
        );
      }
    }

    if (migratedWhiteboards.length === 0) {
      throw new Error(
        "Non è stato possibile creare alcuna lavagna"
      );
    }

    persistWhiteboards(migratedWhiteboards);

    const firstWhiteboard = migratedWhiteboards[0];

    setActiveWhiteboardId(firstWhiteboard.id);

    setTimeout(() => {
      applyWhiteboardState(firstWhiteboard);
    }, 80);
  } catch (error) {
    console.error(
      "Errore caricamento lavagne dal database:",
      error
    );

    // Fallback locale se il backend non è raggiungibile.
    loadWhiteboardsFromStorage();
  }
}

function loadWhiteboardsFromStorage() {
  const saved = localStorage.getItem(WHITEBOARDS_STORAGE_KEY);

  if (!saved) {
    const firstWhiteboard = createEmptyWhiteboard("Lavagna 1");

    localStorage.setItem(
      WHITEBOARDS_STORAGE_KEY,
      JSON.stringify([firstWhiteboard])
    );

    setWhiteboards([firstWhiteboard]);
    setActiveWhiteboardId(firstWhiteboard.id);
    applyWhiteboardState(firstWhiteboard);
    return;
  }

  try {
    const parsed = JSON.parse(saved);

    const list =
      Array.isArray(parsed) && parsed.length > 0
        ? parsed
        : [createEmptyWhiteboard("Lavagna 1")];

    setWhiteboards(list);

    const first = list[0];
    setActiveWhiteboardId(first.id);
    applyWhiteboardState(first);
  } catch (error) {
    console.error("Errore caricamento lavagne:", error);

    const firstWhiteboard = createEmptyWhiteboard("Lavagna 1");

    setWhiteboards([firstWhiteboard]);
    setActiveWhiteboardId(firstWhiteboard.id);
    applyWhiteboardState(firstWhiteboard);
  }
}

function persistWhiteboards(nextWhiteboards) {
  setWhiteboards(nextWhiteboards);
  localStorage.setItem(
    WHITEBOARDS_STORAGE_KEY,
    JSON.stringify(nextWhiteboards)
  );
}

function applyWhiteboardState(whiteboard) {
  initializeWhiteboardHistory?.(whiteboard);

  setWhiteboardContent(whiteboard.content || "");
  setWhiteboardSubject(whiteboard.subject || "");
  setWhiteboardGoalId(whiteboard.goalId || "");

  setWhiteboardChatMessages(
    parseWhiteboardChatContent(whiteboard.content || "")
  );

  setWhiteboardChatInput("");

  const restoredZoom = whiteboard.zoom || 1;
  const restoredPan = whiteboard.pan || { x: 0, y: 0 };

  setWhiteboardZoom(restoredZoom);
  setWhiteboardPan(restoredPan);

  hasWhiteboardDrawingRef.current = false;
  setHasWhiteboardDrawing(false);

  if (!whiteboard.drawingData) {
    return;
  }

  if (whiteboardTool === "text") {
    return;
  }

  setTimeout(() => {
    restoreWhiteboardDrawing(whiteboard.drawingData);
  }, 120);
}

function restoreWhiteboardDrawing(drawingData) {
  const canvas = whiteboardCanvasRef.current;

  if (!canvas || !drawingData) return;

  canvas.dataset.ready = "false";
  setupWhiteboardCanvas();

  const ctx = canvas.getContext("2d");
  const image = new Image();

  image.onload = () => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height
    );
    ctx.restore();

    hasWhiteboardDrawingRef.current = true;
    setHasWhiteboardDrawing(true);
  };

  image.onerror = () => {
    console.error("Errore nel caricamento del disegno salvato.");
  };

  image.src = drawingData;
}

function saveCurrentWhiteboard(
  nextContent = whiteboardContent
) {
  if (!activeWhiteboardId) return null;

  const canvas = whiteboardCanvasRef.current;

  const currentWhiteboard = whiteboards.find(
  (whiteboard) => whiteboard.id === activeWhiteboardId
);

let drawingData = currentWhiteboard?.drawingData || null;

if (canvas) {
  drawingData = hasWhiteboardDrawingRef.current
    ? canvas.toDataURL("image/png")
    : null;
}

  let updatedWhiteboard = null;

  const nextWhiteboards = whiteboards.map(
    (whiteboard) => {
      if (whiteboard.id !== activeWhiteboardId) {
        return whiteboard;
      }

      updatedWhiteboard = {
        ...whiteboard,
        content: nextContent,
        subject: whiteboardSubject,
        goalId: whiteboardGoalId,
        drawingData,
        zoom: whiteboardZoom,
        pan: whiteboardPan,
        updatedAt: new Date().toISOString(),
      };

      return updatedWhiteboard;
    }
  );

  persistWhiteboards(nextWhiteboards);

  if (updatedWhiteboard) {
    updateWhiteboardInDatabase(
      updatedWhiteboard
    ).catch((error) => {
      console.error(
        "Errore sincronizzazione lavagna:",
        error
      );
    });
  }

  return updatedWhiteboard;
}

function updateWhiteboardHistoryButtons(
  whiteboardId = activeWhiteboardId
) {
  if (!whiteboardId) {
    setCanUndoWhiteboard(false);
    setCanRedoWhiteboard(false);
    return;
  }

  const history =
    whiteboardHistoryRef.current[whiteboardId] || [];

  const index =
    whiteboardHistoryIndexRef.current[whiteboardId] ?? -1;

  setCanUndoWhiteboard(index > 0);
  setCanRedoWhiteboard(
    index >= 0 && index < history.length - 1
  );
}

function getWhiteboardSnapshot(
  nextContent = whiteboardContent
) {
  const canvas = whiteboardCanvasRef.current;

  const drawingData =
    canvas && hasWhiteboardDrawingRef.current
      ? canvas.toDataURL("image/png")
      : null;

  return {
    content: nextContent,
    drawingData,
  };
}

function initializeWhiteboardHistory(whiteboard) {
  if (!whiteboard?.id) return;

  if (!whiteboardHistoryRef.current[whiteboard.id]) {
    whiteboardHistoryRef.current[whiteboard.id] = [
      {
        content: whiteboard.content || "",
        drawingData: whiteboard.drawingData || null,
      },
    ];

    whiteboardHistoryIndexRef.current[whiteboard.id] = 0;
  }

  updateWhiteboardHistoryButtons(whiteboard.id);
}

function recordWhiteboardHistory(
  nextContent = whiteboardContent
) {
  if (restoringWhiteboardHistoryRef.current) return;
  if (!activeWhiteboardId) return;

  const snapshot = getWhiteboardSnapshot(nextContent);

  const currentHistory =
    whiteboardHistoryRef.current[activeWhiteboardId] || [];

  const currentIndex =
    whiteboardHistoryIndexRef.current[activeWhiteboardId] ?? -1;

  const previousSnapshot = currentHistory[currentIndex];

  const isSameSnapshot =
    previousSnapshot &&
    previousSnapshot.content === snapshot.content &&
    previousSnapshot.drawingData === snapshot.drawingData;

  if (isSameSnapshot) return;

  let nextHistory = currentHistory.slice(
    0,
    currentIndex + 1
  );

  nextHistory.push(snapshot);

  if (nextHistory.length > WHITEBOARD_HISTORY_LIMIT) {
    nextHistory = nextHistory.slice(
      nextHistory.length - WHITEBOARD_HISTORY_LIMIT
    );
  }

  whiteboardHistoryRef.current[activeWhiteboardId] =
    nextHistory;

  whiteboardHistoryIndexRef.current[activeWhiteboardId] =
    nextHistory.length - 1;

  updateWhiteboardHistoryButtons();
}

function clearCanvasPixels(canvas) {
  const ctx = canvas.getContext("2d");

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function restoreWhiteboardSnapshot(snapshot) {
  if (!snapshot || !activeWhiteboardId) return;

  restoringWhiteboardHistoryRef.current = true;

  setWhiteboardContent(snapshot.content || "");

  const restoreCanvas = () => {
    const canvas = whiteboardCanvasRef.current;

    if (!canvas) {
      restoringWhiteboardHistoryRef.current = false;
      return;
    }

    setupWhiteboardCanvas();
    clearCanvasPixels(canvas);

    const completeRestore = (hasDrawing) => {
      hasWhiteboardDrawingRef.current = hasDrawing;
      setHasWhiteboardDrawing(hasDrawing);

      const nextWhiteboards = whiteboards.map(
        (whiteboard) =>
          whiteboard.id === activeWhiteboardId
            ? {
                ...whiteboard,
                content: snapshot.content || "",
                drawingData: snapshot.drawingData || null,
                updatedAt: new Date().toISOString(),
              }
            : whiteboard
      );

      persistWhiteboards(nextWhiteboards);

      restoringWhiteboardHistoryRef.current = false;
      updateWhiteboardHistoryButtons();
    };

    if (!snapshot.drawingData) {
      completeRestore(false);
      return;
    }

    const image = new Image();

    image.onload = () => {
      const ctx = canvas.getContext("2d");

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );
      ctx.restore();

      completeRestore(true);
    };

    image.onerror = () => {
      console.error(
        "Impossibile ripristinare lo stato della lavagna."
      );

      completeRestore(false);
    };

    image.src = snapshot.drawingData;
  };

  if (whiteboardTool === "text") {
    setWhiteboardTool("pen");
    setTimeout(restoreCanvas, 80);
  } else {
    restoreCanvas();
  }
}

function undoWhiteboard() {
  if (!activeWhiteboardId) return;

  const history =
    whiteboardHistoryRef.current[activeWhiteboardId] || [];

  const currentIndex =
    whiteboardHistoryIndexRef.current[activeWhiteboardId] ?? -1;

  if (currentIndex <= 0) return;

  const nextIndex = currentIndex - 1;

  whiteboardHistoryIndexRef.current[activeWhiteboardId] =
    nextIndex;

  restoreWhiteboardSnapshot(history[nextIndex]);
}

function redoWhiteboard() {
  if (!activeWhiteboardId) return;

  const history =
    whiteboardHistoryRef.current[activeWhiteboardId] || [];

  const currentIndex =
    whiteboardHistoryIndexRef.current[activeWhiteboardId] ?? -1;

  if (
    currentIndex < 0 ||
    currentIndex >= history.length - 1
  ) {
    return;
  }

  const nextIndex = currentIndex + 1;

  whiteboardHistoryIndexRef.current[activeWhiteboardId] =
    nextIndex;

  restoreWhiteboardSnapshot(history[nextIndex]);
}

function switchWhiteboard(id) {
  saveCurrentWhiteboard();

  const selected = whiteboards.find((whiteboard) => whiteboard.id === id);

  if (!selected) return;

  setActiveWhiteboardId(id);

  setTimeout(() => {
    applyWhiteboardState(selected);
  }, 60);
}

async function createNewWhiteboard() {
  saveCurrentWhiteboard();

  const title = window.prompt(
    "Nome nuova lavagna:",
    "Nuova lavagna"
  );

  if (!title?.trim()) return;

  const localWhiteboard = createEmptyWhiteboard(
    title.trim()
  );

  try {
    const newWhiteboard =
      await createWhiteboardInDatabase(
        localWhiteboard
      );

    const nextWhiteboards = [
      newWhiteboard,
      ...whiteboards,
    ];

    persistWhiteboards(nextWhiteboards);
    setActiveWhiteboardId(newWhiteboard.id);

    setTimeout(() => {
      applyWhiteboardState(newWhiteboard);
    }, 80);
  } catch (error) {
    console.error(
      "Errore creazione lavagna:",
      error
    );

    alert(
      "Non è stato possibile creare la lavagna."
    );
  }
}

async function renameCurrentWhiteboard() {
  const current = whiteboards.find(
    (whiteboard) =>
      whiteboard.id === activeWhiteboardId
  );

  if (!current) return;

  const title = window.prompt(
    "Nuovo nome lavagna:",
    current.title
  );

  if (!title?.trim()) return;

  const updatedWhiteboard = {
    ...current,
    title: title.trim(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await updateWhiteboardInDatabase(
      updatedWhiteboard
    );

    const nextWhiteboards = whiteboards.map(
      (whiteboard) =>
        whiteboard.id === activeWhiteboardId
          ? updatedWhiteboard
          : whiteboard
    );

    persistWhiteboards(nextWhiteboards);
  } catch (error) {
    console.error(
      "Errore rinomina lavagna:",
      error
    );

    alert(
      "Non è stato possibile rinominare la lavagna."
    );
  }
}

async function deleteCurrentWhiteboard() {
  if (whiteboards.length <= 1) {
    alert("Deve rimanere almeno una lavagna.");
    return;
  }

  const confirmed = window.confirm(
    "Vuoi eliminare questa lavagna? Il contenuto verrà perso."
  );

  if (!confirmed) return;

  try {
    await deleteWhiteboardFromDatabase(
      activeWhiteboardId
    );

    const nextWhiteboards = whiteboards.filter(
      (whiteboard) =>
        whiteboard.id !== activeWhiteboardId
    );

    const nextActive = nextWhiteboards[0];

    persistWhiteboards(nextWhiteboards);
    setActiveWhiteboardId(nextActive.id);

    setTimeout(() => {
      applyWhiteboardState(nextActive);
    }, 80);
  } catch (error) {
    console.error(
      "Errore eliminazione lavagna:",
      error
    );

    alert(
      "Non è stato possibile eliminare la lavagna."
    );
  }
}

function setupWhiteboardCanvas() {
  const canvas = whiteboardCanvasRef.current;

  if (!canvas) return;

  if (canvas.dataset.ready === "true") return;

  const dpr = window.devicePixelRatio || 1;

  canvas.width = WHITEBOARD_CANVAS_WIDTH * dpr;
  canvas.height = WHITEBOARD_CANVAS_HEIGHT * dpr;

  canvas.style.width = `${WHITEBOARD_CANVAS_WIDTH}px`;
  canvas.style.height = `${WHITEBOARD_CANVAS_HEIGHT}px`;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  canvas.dataset.ready = "true";
}

function getCanvasPoint(event) {
  const canvas = whiteboardCanvasRef.current;
  const rect = canvas.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) / whiteboardZoom,
    y: (event.clientY - rect.top) / whiteboardZoom,
  };
}

function clampWhiteboardPan(pan, zoom = whiteboardZoom) {
  const viewport = whiteboardViewportRef.current;

  if (!viewport) return pan;

  const viewportWidth = viewport.clientWidth;
  const viewportHeight = viewport.clientHeight;

  const scaledCanvasWidth = WHITEBOARD_CANVAS_WIDTH * zoom;
  const scaledCanvasHeight = WHITEBOARD_CANVAS_HEIGHT * zoom;

  let x;
  let y;

  if (scaledCanvasWidth <= viewportWidth) {
    // Se la lavagna è più piccola della finestra, la blocca al centro.
    x = (viewportWidth - scaledCanvasWidth) / 2;
  } else {
    const minX = viewportWidth - scaledCanvasWidth;
    const maxX = 0;

    x = Math.min(maxX, Math.max(minX, pan.x));
  }

  if (scaledCanvasHeight <= viewportHeight) {
    y = (viewportHeight - scaledCanvasHeight) / 2;
  } else {
    const minY = viewportHeight - scaledCanvasHeight;
    const maxY = 0;

    y = Math.min(maxY, Math.max(minY, pan.y));
  }

  return { x, y };
}

function startWhiteboardPan(event) {
  if (whiteboardTool !== "move") return;

  event.preventDefault();

  whiteboardPanStartRef.current = {
    clientX: event.clientX,
    clientY: event.clientY,
    panX: whiteboardPan.x,
    panY: whiteboardPan.y,
  };

  setIsPanning(true);
}

function moveWhiteboardPan(event) {
  if (!isPanning || !whiteboardPanStartRef.current) return;

  event.preventDefault();

  const start = whiteboardPanStartRef.current;

  const proposedPan = {
    x: start.panX + event.clientX - start.clientX,
    y: start.panY + event.clientY - start.clientY,
  };

  setWhiteboardPan(
    clampWhiteboardPan(proposedPan, whiteboardZoom)
  );
}

function stopWhiteboardPan() {
  if (!isPanning) return;

  setIsPanning(false);
  whiteboardPanStartRef.current = null;
  saveCurrentWhiteboard();
}

function zoomWhiteboard(delta) {
  const viewport = whiteboardViewportRef.current;

  const currentZoom = whiteboardZoom;

  const nextZoom = Math.min(
    WHITEBOARD_MAX_ZOOM,
    Math.max(
      WHITEBOARD_MIN_ZOOM,
      Number((currentZoom + delta).toFixed(2))
    )
  );

  if (!viewport) {
    setWhiteboardZoom(nextZoom);
    return;
  }

  // Mantiene fermo il centro della zona visibile durante lo zoom.
  const centerX = viewport.clientWidth / 2;
  const centerY = viewport.clientHeight / 2;

  const canvasPointX =
    (centerX - whiteboardPan.x) / currentZoom;

  const canvasPointY =
    (centerY - whiteboardPan.y) / currentZoom;

  const proposedPan = {
    x: centerX - canvasPointX * nextZoom,
    y: centerY - canvasPointY * nextZoom,
  };

  const boundedPan = clampWhiteboardPan(
    proposedPan,
    nextZoom
  );

  setWhiteboardZoom(nextZoom);
  setWhiteboardPan(boundedPan);
}

function resetWhiteboardView() {
  const viewport = whiteboardViewportRef.current;
  const nextZoom = 1;

  if (!viewport) {
    setWhiteboardZoom(nextZoom);
    setWhiteboardPan({ x: 0, y: 0 });
    return;
  }

  const centeredPan = {
    x:
      (viewport.clientWidth -
        WHITEBOARD_CANVAS_WIDTH * nextZoom) /
      2,

    y:
      (viewport.clientHeight -
        WHITEBOARD_CANVAS_HEIGHT * nextZoom) /
      2,
  };

  setWhiteboardZoom(nextZoom);
  setWhiteboardPan(
    clampWhiteboardPan(centeredPan, nextZoom)
  );
}

function startDrawing(event) {
  if (whiteboardTool !== "pen" && whiteboardTool !== "eraser") return;

  event.preventDefault();

  const canvas = whiteboardCanvasRef.current;
  const ctx = canvas.getContext("2d");
  const point = getCanvasPoint(event);

  ctx.beginPath();
  ctx.moveTo(point.x, point.y);

  setIsDrawing(true);
  hasWhiteboardDrawingRef.current = true;
setHasWhiteboardDrawing(true);
}

function selectCanvasTool(tool) {
  setWhiteboardTool(tool);
  setLastCanvasTool(tool);

  setTimeout(() => {
    setupWhiteboardCanvas();

    const currentWhiteboard = whiteboards.find(
      (whiteboard) => whiteboard.id === activeWhiteboardId
    );

    if (currentWhiteboard?.drawingData) {
      restoreWhiteboardDrawing(currentWhiteboard.drawingData);
    }
  }, 100);
}

function drawOnWhiteboard(event) {
  if (!isDrawing) return;
  if (whiteboardTool !== "pen" && whiteboardTool !== "eraser") return;

  event.preventDefault();

  const canvas = whiteboardCanvasRef.current;
  const ctx = canvas.getContext("2d");
  const point = getCanvasPoint(event);

  if (whiteboardTool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = penSize * 3;
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = penColor;
    ctx.lineWidth = penSize;
  }

  ctx.lineTo(point.x, point.y);
  ctx.stroke();
  hasWhiteboardDrawingRef.current = true;
setHasWhiteboardDrawing(true);
}

function stopDrawing() {
  if (!isDrawing) return;

  const canvas = whiteboardCanvasRef.current;
  const ctx = canvas.getContext("2d");

  ctx.closePath();
  ctx.globalCompositeOperation = "source-over";
  setIsDrawing(false);
  
  saveCurrentWhiteboard();
recordWhiteboardHistory();
}

function clearWhiteboardDrawing() {
  const confirmed = window.confirm("Vuoi cancellare il disegno dalla lavagna?");

  if (!confirmed) return;

  const canvas = whiteboardCanvasRef.current;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  hasWhiteboardDrawingRef.current = false;
setHasWhiteboardDrawing(false);
  canvas.dataset.ready = "false";
  setTimeout(setupWhiteboardCanvas, 80);
  saveCurrentWhiteboard();
recordWhiteboardHistory();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let currentLine = "";

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);

    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function drawAiAnswerOnCanvas({ title, subject, text }) {
  const canvas = whiteboardCanvasRef.current;

  if (!canvas) return;

  setupWhiteboardCanvas();

  const ctx = canvas.getContext("2d");
  const viewport = whiteboardViewportRef.current;

const visibleX = viewport ? -whiteboardPan.x / whiteboardZoom : 0;
const visibleY = viewport ? -whiteboardPan.y / whiteboardZoom : 0;
const visibleWidth = viewport
  ? viewport.clientWidth / whiteboardZoom
  : canvas.clientWidth;
const visibleHeight = viewport
  ? viewport.clientHeight / whiteboardZoom
  : canvas.clientHeight;

const padding = 22;
const panelX = visibleX + 24;
const panelY = visibleY + Math.round(visibleHeight * 0.52);
const panelWidth = Math.min(900, visibleWidth - 48);
const panelHeight = Math.min(480, visibleHeight * 0.42);

  ctx.save();

  ctx.globalCompositeOperation = "source-over";

  // Riquadro risposta IA
  ctx.fillStyle = "rgba(12, 16, 32, 0.92)";
  ctx.strokeStyle = "rgba(232, 234, 255, 0.22)";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelWidth, panelHeight, 18);
  ctx.fill();
  ctx.stroke();

  // Titolo
  ctx.fillStyle = "#E8EAFF";
  ctx.font = "700 18px Figtree, Arial, sans-serif";
  ctx.fillText(title, panelX + padding, panelY + 36);

  // Materia
  ctx.fillStyle = "rgba(232, 234, 255, 0.68)";
  ctx.font = "600 13px Figtree, Arial, sans-serif";
  ctx.fillText(`Materia/contesto: ${subject}`, panelX + padding, panelY + 58);

  // Testo risposta
  ctx.fillStyle = "#F4F6FF";
  ctx.font = "500 15px Figtree, Arial, sans-serif";

  const maxTextWidth = panelWidth - padding * 2;
  const lines = wrapCanvasText(ctx, text, maxTextWidth);

  let y = panelY + 90;
  const lineHeight = 24;
  const maxY = panelY + panelHeight - 24;

  for (const line of lines) {
    if (y > maxY) {
      ctx.fillStyle = "rgba(232, 234, 255, 0.7)";
      ctx.fillText("... risposta troppo lunga, continua in modalità testo.", panelX + padding, maxY);
      break;
    }

    ctx.fillText(line, panelX + padding, y);
    y += lineHeight;
  }
    hasWhiteboardDrawingRef.current = true;
setHasWhiteboardDrawing(true);

ctx.restore();

setTimeout(() => {
  saveCurrentWhiteboard();
  recordWhiteboardHistory();
}, 50);
}
 
  async function generatePlan() {
    if (!message.trim()) return;
    try {
      setLoading(true);
      setPlannerResponse("");
      const res = await fetch(`${API_BASE}/planner/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: TEST_USER_ID, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlannerResponse(data.error || "Errore generazione piano");
        return;
      }
      setPlannerResponse(data.assistant_message || data.message);
      setMessage("");
      await loadData();
    } catch (error) {
      console.error("Errore planner:", error);
      setPlannerResponse("Errore collegamento con il backend.");
    } finally {
      setLoading(false);
    }
  }
 
  async function reschedulePlan() {
    try {
      setLoading(true);
      setPlannerResponse("");
      const res = await fetch(`${API_BASE}/planner/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: TEST_USER_ID }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPlannerResponse(data.error || "Errore ripianificazione");
        return;
      }
      setPlannerResponse(data.message || "Piano ripianificato.");
      await loadData();
    } catch (error) {
      console.error("Errore ripianificazione:", error);
      setPlannerResponse("Errore collegamento con il backend.");
    } finally {
      setLoading(false);
    }
  }
 
  async function updateTaskStatus(id, status) {
    try {
      await fetch(`${API_BASE}/tasks/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await loadData();
    } catch (error) {
      console.error("Errore aggiornamento task:", error);
    }
  }
 
  async function deleteTask(id) {
    try {
      await fetch(`${API_BASE}/tasks/${id}`, { method: "DELETE" });
      await loadData();
    } catch (error) {
      console.error("Errore eliminazione task:", error);
    }
  }

  function openNewTaskModal() {
  setEditingTask(null);
  setTaskForm({
    title: "",
    description: "",
    task_date: selectedDate,
    start_time: "09:00",
    end_time: "10:30",
    type: "personal",
    priority: "medium",
    goal_id: selectedGoalId === "all" ? "" : selectedGoalId,
  });
  setTaskModalOpen(true);
}

function openEditTaskModal(task) {
  setEditingTask(task);
  setTaskForm({
    title: task.title || "",
    description: task.description || "",
    task_date: getLocalDateString(task.task_date),
    start_time: formatTime(task.start_time),
    end_time: formatTime(task.end_time),
    type: task.type || "personal",
    priority: task.priority || "medium",
    goal_id: task.goal_id || "",
  });
  setTaskModalOpen(true);
}

function closeTaskModal() {
  setTaskModalOpen(false);
  setEditingTask(null);
}

function updateTaskForm(field, value) {
  setTaskForm((current) => ({
    ...current,
    [field]: value,
  }));
}

async function saveTaskForm(event) {
  event.preventDefault();

  if (!taskForm.title.trim()) {
    alert("Inserisci un titolo per l'attività.");
    return;
  }

  try {
    const payload = {
      ...taskForm,
      goal_id: taskForm.goal_id || null,
    };

    const url = editingTask
      ? `${API_BASE}/tasks/${editingTask.id}`
      : `${API_BASE}/tasks`;

    const method = editingTask ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        user_id: TEST_USER_ID,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Errore durante il salvataggio dell'attività.");
      return;
    }

    closeTaskModal();
    await loadData();
  } catch (error) {
    console.error("Errore salvataggio task:", error);
    alert("Errore collegamento con il backend.");
  }
}

function openNewGoalModal() {
  setEditingGoal(null);
  setGoalForm({
    title: "",
    description: "",
    category: "study",
    deadline: getLocalDateString(),
    status: "active",
    total_units: 0,
    completed_units: 0,
    color_key: "neutral",
  });
  setGoalModalOpen(true);
}

function openEditGoalModal(goal) {
  setEditingGoal(goal);
  setGoalForm({
    title: goal.title || "",
    description: goal.description || "",
    category: goal.category || "study",
    deadline: goal.deadline ? getLocalDateString(goal.deadline) : getLocalDateString(),
    status: goal.status || "active",
    total_units: goal.total_units || 0,
    completed_units: goal.completed_units || 0,
    color_key: goal.color_key || "neutral",
  });
  setGoalModalOpen(true);
}

function closeGoalModal() {
  setGoalModalOpen(false);
  setEditingGoal(null);
}

function updateGoalForm(field, value) {
  setGoalForm((current) => ({
    ...current,
    [field]: value,
  }));
}

async function saveGoalForm(event) {
  event.preventDefault();

  if (!goalForm.title.trim()) {
    alert("Inserisci un titolo per l'obiettivo.");
    return;
  }

  try {
    const payload = {
      ...goalForm,
      total_units: Number(goalForm.total_units) || 0,
      completed_units: Number(goalForm.completed_units) || 0,
    };

    const url = editingGoal
      ? `${API_BASE}/goals/${editingGoal.id}`
      : `${API_BASE}/goals`;

    const method = editingGoal ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...payload,
        user_id: TEST_USER_ID,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Errore durante il salvataggio dell'obiettivo.");
      return;
    }

    closeGoalModal();
    await loadData();
  } catch (error) {
    console.error("Errore salvataggio goal:", error);
    alert("Errore collegamento con il backend.");
  }
}
 
  async function deleteGoal(id) {
  const confirmed = window.confirm(
    "Vuoi eliminare questo obiettivo? Verranno eliminate anche tutte le attività collegate."
  );

  if (!confirmed) return;

  try {
    const res = await fetch(`${API_BASE}/goals/${id}`, {
      method: "DELETE",
    });

    if (!res.ok && res.status !== 404) {
      const data = await res.json();
      console.error("Errore eliminazione goal:", data);
      alert(data.error || "Errore durante l'eliminazione dell'obiettivo.");
      return;
    }

    await loadData();
  } catch (error) {
    console.error("Errore eliminazione goal:", error);
    alert("Errore collegamento con il backend.");
  }
}
 
  function changeSelectedDate(days) {
    setSelectedDate((currentDate) => addDaysToDateString(currentDate, days));
  }
 
  function goToToday() {
    setSelectedDate(getLocalDateString());
  }
 
  useEffect(() => {
  if (activeSection !== "whiteboard") return;

  const timer = setTimeout(() => {
    setupWhiteboardCanvas();
    loadWhiteboards();
  }, 80);

  window.addEventListener(
    "resize",
    setupWhiteboardCanvas
  );

  return () => {
    clearTimeout(timer);
    window.removeEventListener(
      "resize",
      setupWhiteboardCanvas
    );
  };
}, [activeSection]);

useEffect(() => {
  if (activeSection !== "whiteboard") return;
  if (!activeWhiteboardId) return;

  const timer = setTimeout(() => {
    saveCurrentWhiteboard();
  }, 900);

  return () => {
    clearTimeout(timer);
  };
}, [
  whiteboardContent,
  whiteboardSubject,
  whiteboardGoalId,
  whiteboardZoom,
  whiteboardPan.x,
  whiteboardPan.y,
  activeWhiteboardId,
]);

useEffect(() => {
  if (activeSection !== "whiteboard") return;

  const boundedPan = clampWhiteboardPan(
    whiteboardPan,
    whiteboardZoom
  );

  const xChanged =
    Math.abs(boundedPan.x - whiteboardPan.x) > 0.5;

  const yChanged =
    Math.abs(boundedPan.y - whiteboardPan.y) > 0.5;

  if (xChanged || yChanged) {
    setWhiteboardPan(boundedPan);
  }
}, [
  activeSection,
  whiteboardZoom,
  whiteboardPan.x,
  whiteboardPan.y,
]);

useEffect(() => {
  if (activeSection !== "whiteboard") return;
  if (whiteboardTool === "text") return;
  if (!activeWhiteboardId) return;

  const currentWhiteboard = whiteboards.find(
    (whiteboard) => whiteboard.id === activeWhiteboardId
  );

  if (!currentWhiteboard) return;

  const timer = setTimeout(() => {
    setupWhiteboardCanvas();

    if (currentWhiteboard.drawingData) {
      restoreWhiteboardDrawing(currentWhiteboard.drawingData);
    }
  }, 120);

  return () => {
    clearTimeout(timer);
  };
}, [
  activeSection,
  whiteboardTool,
  activeWhiteboardId,
]);

useEffect(() => {
  if (activeSection !== "whiteboard") return;
  if (whiteboardTool !== "text") return;

  const timer = setTimeout(() => {
    whiteboardChatEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, 100);

  return () => {
    clearTimeout(timer);
  };
}, [
  activeSection,
  whiteboardTool,
  whiteboardChatMessages.length,
  whiteboardChatLoading,
]);
 
  const filteredTasks =
    selectedGoalId === "all"
      ? tasks
      : tasks.filter((task) => task.goal_id === selectedGoalId);
 
  const completedTasks = filteredTasks.filter((t) => t.status === "completed").length;
  const todoTasks = filteredTasks.filter((t) => t.status === "todo").length;
 
  const selectedDateTasks = filteredTasks.filter(
    (task) => getLocalDateString(task.task_date) === selectedDate
  );
 
  const weekDays = getWeekDays(selectedDate);

  const selectedDateCompletedTasks = selectedDateTasks.filter(
  (task) => task.status === "completed"
).length;

const selectedDateTodoTasks = selectedDateTasks.filter(
  (task) => task.status === "todo"
).length;

const nextDailyTask = selectedDateTasks.find(
  (task) => task.status !== "completed" && task.status !== "skipped"
);

const activeGoals = goals.filter((goal) => goal.status === "active");
 
  function getTasksCountForDate(dateString) {
    return filteredTasks.filter(
      (task) => getLocalDateString(task.task_date) === dateString
    ).length;
  }

  function getGoalById(goalId) {
  return goals.find((goal) => goal.id === goalId);
}

function getTaskColorKey(task) {
  const goal = getGoalById(task.goal_id);
  return goal?.color_key || "neutral";
}
  const menuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "⌘",
  },
  {
    id: "calendar",
    label: "Calendario",
    icon: "◷",
  },
  {
    id: "goals",
    label: "Obiettivi",
    icon: "◎",
  },
  {
    id: "planner",
    label: "Planner IA",
    icon: "✦",
  },
  {
    id: "features",
    label: "Funzionalità",
    icon: "▣",
  },
  {
    id: "settings",
    label: "Impostazioni",
    icon: "⚙",
  },
];

const showDashboard = activeSection === "dashboard";

const showCalendar =
  activeSection === "dashboard" || activeSection === "calendar";

const showStats =
  activeSection === "dashboard";

const showPlanner = activeSection === "planner";

const showPlannerContext =
  activeSection === "planner";

const showGoals =
  activeSection === "dashboard" || activeSection === "goals";

const showTasks =
  activeSection === "calendar";

const showDailyActivities =
  activeSection === "dashboard";

const showFeatures =
  activeSection === "features";

const showWhiteboard =
  activeSection === "whiteboard";

const showLessonTest =
  activeSection === "lesson-test";

const showStudyProgram =
  activeSection === "study-program";

const showMaterials =
  activeSection === "materials";

const showSettings =
  activeSection === "settings";

  function cleanWhiteboardChatText(content) {
  let text = String(content || "");

  text = text
    .replace(/\\\[/g, "")
    .replace(/\\\]/g, "")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "$1 / $2")
    .replace(/^\s*-{3,}\s*$/gm, "")
    .replace(/^\s*\|.*\|\s*$/gm, "")
    .replace(/^\s*Se vuoi,.*$/gmi, "")
    .replace(/^\s*Posso anche.*$/gmi, "")
    .replace(/^\s*Fammi sapere.*$/gmi, "")
    .replace(/^\s*Riassumendo\s*$/gmi, "Mini schema finale");

  const rawLines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

  const cleanedLines = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];

    // Caso brutto:
    // •
    // Enzima presente...
    if (/^[-*•]\s*$/.test(line)) {
      const nextLine = rawLines[i + 1];

      if (nextLine) {
        cleanedLines.push(`- ${nextLine}`);
        i += 1;
      }

      continue;
    }

    // Caso brutto:
    // 1
    // In caso di...
    if (/^\d+$/.test(line)) {
      const nextLine = rawLines[i + 1];

      if (nextLine) {
        cleanedLines.push(`${line}. ${nextLine}`);
        i += 1;
      }

      continue;
    }

    // Uniforma bullet con pallino
    if (/^•\s+/.test(line)) {
      cleanedLines.push(line.replace(/^•\s+/, "- "));
      continue;
    }

    // Elimina residui LaTeX
    if (
      line === "\\[" ||
      line === "\\]" ||
      line === "$$"
    ) {
      continue;
    }

    cleanedLines.push(line);
  }

  return cleanedLines;
}

function renderInlineChatText(text) {
  const parts = String(text).split(/(\*\*.*?\*\*|`.*?`)/g);

  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index}>
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="whiteboard-chat-inline-code"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return part;
  });
}

function renderWhiteboardChatContent(content) {
  const normalized = normalizeWhiteboardAiAnswer(content);

  const lines = String(normalized || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    let cleanLine = line.trim();

    if (!cleanLine) return null;

    if (/^Sezione principale$/i.test(cleanLine)) {
      cleanLine = "## Concetti chiave";
    }

    if (/^#{1,6}\s+/.test(cleanLine)) {
      const titleText = cleanLine
        .replace(/^#{1,6}\s+/, "")
        .replace(/^Sezione principale$/i, "Concetti chiave");

      return (
        <h4 key={index} className="whiteboard-chat-title">
          {renderInlineChatText(titleText)}
        </h4>
      );
    }

    const simpleSectionTitles = [
      "concetti chiave",
      "quando serve ricordarlo",
      "mini schema finale",
      "sintesi finale",
      "schema finale",
      "valori importanti",
      "valori / casi importanti",
      "da ricordare",
      "in pratica",
    ];

    if (simpleSectionTitles.includes(cleanLine.toLowerCase())) {
      return (
        <h4 key={index} className="whiteboard-chat-title">
          {cleanLine}
        </h4>
      );
    }

    // Trasforma "1. testo" in una card numerata
    const numberMatch = cleanLine.match(/^(\d+)\.\s+(.+)$/);

    if (numberMatch) {
      return (
        <div key={index} className="whiteboard-chat-number-card">
          <span className="whiteboard-chat-section-number">
            {numberMatch[1]}
          </span>

          <p>{renderInlineChatText(numberMatch[2])}</p>
        </div>
      );
    }

    // Prima i bullet
if (/^[-•–—]\s+/.test(cleanLine) || /^\*\s+/.test(cleanLine)) {
  cleanLine = cleanLine
    .replace(/^[-•–—]\s+/, "")
    .replace(/^\*\s+/, "")
    .trim();

  return (
    <p key={index} className="whiteboard-chat-bullet">
      {renderInlineChatText(cleanLine)}
    </p>
  );
}

// Poi le formule
if (
  cleanLine.includes("=") &&
  cleanLine.length < 180
) {
  return (
    <div key={index} className="whiteboard-chat-formula">
      {renderInlineChatText(cleanLine.replace(/:$/, ""))}
    </div>
  );
}

    // Card tipo ALT: testo
    const keyValueMatch = cleanLine.match(/^([^:]{2,80}):\s*(.+)$/);

    if (keyValueMatch) {
      return (
        <div key={index} className="whiteboard-chat-key-card">
          <strong>{keyValueMatch[1].trim()}</strong>
          <span>
            {renderInlineChatText(keyValueMatch[2].trim())}
          </span>
        </div>
      );
    }

    return (
      <p key={index} className="whiteboard-chat-paragraph">
        {renderInlineChatText(cleanLine)}
      </p>
    );
  });
}

  return (
    <div className="app-shell">
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark">P</div>

        <div>
          <strong>PlanMe AI</strong>
          <span>Study planner</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={
              activeSection === item.id
                ? "sidebar-link active"
                : "sidebar-link"
            }
            onClick={() => setActiveSection(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <span>Modalità MVP</span>
        <strong>Locale</strong>
      </div>
    </aside>

    <div className="app">

      {/* ── Hero ── */}
      <header className="hero">
        <div>
          <p className="eyebrow">PlanMe AI</p>
          <h1>Organizza studio, esami<br />e routine con l'IA</h1>
          <p className="subtitle">
            Dashboard collegata al backend Express e al database PostgreSQL.
            Il tuo piano di studio, intelligente e sempre aggiornato.
          </p>
        </div>
      </header>
 
      <main
  className={
    activeSection === "calendar"
      ? "layout calendar-page-layout"
      : activeSection === "planner"
      ? "layout planner-page-layout"
      : "layout"
  }
>
  {showCalendar && (
    <section className="card today-card">
      <div className="calendar-header">
        <button
          className="calendar-nav"
          onClick={() => changeSelectedDate(-1)}
          aria-label="Giorno precedente"
        >
          ‹
        </button>

        <div className="calendar-title">
          <p>Calendario</p>
          <h2>{formatLongDate(`${selectedDate}T12:00:00`)}</h2>
        </div>

        <button
          className="calendar-nav"
          onClick={() => changeSelectedDate(1)}
          aria-label="Giorno successivo"
        >
          ›
        </button>
      </div>

      <div className="calendar-actions">
  <button className="secondary" onClick={goToToday}>
    Oggi
  </button>

  <button onClick={openNewTaskModal}>
    + Aggiungi attività
  </button>

  <span>{selectedDateTasks.length} attività</span>
</div>

      <div className="week-strip">
        {weekDays.map((day) => {
          const taskCount = getTasksCountForDate(day.dateString);

          return (
            <button
              key={day.dateString}
              className={
                day.dateString === selectedDate
                  ? "week-day active"
                  : "week-day"
              }
              onClick={() => setSelectedDate(day.dateString)}
            >
              <span>{day.dayName}</span>
              <strong>{day.dayNumber}</strong>
              {taskCount > 0 ? <em>{taskCount}</em> : <i />}
            </button>
          );
        })}
      </div>

      <div className="day-timeline">
        {selectedDateTasks.length === 0 && (
          <div className="empty-day">
            <h3>Nessuna attività prevista</h3>
            <p>
              Nessuna attività per questo giorno. Genera un piano con la chat
              oppure naviga nei giorni successivi.
            </p>
          </div>
        )}

        {selectedDateTasks.map((task) => (
          <article
            className={`timeline-item goal-color-${getTaskColorKey(task)}`}
            key={task.id}
          >
            <div className="timeline-time">
              <strong>{formatTime(task.start_time)}</strong>
              <span>{formatTime(task.end_time)}</span>
            </div>

            <div className="timeline-content">
              <div className="task-top">
                <h3>{task.title}</h3>

                <span className={`priority ${task.priority}`}>
                  {PRIORITY_LABEL[task.priority] ?? task.priority}
                </span>
              </div>

              <p>{task.description}</p>

              <div className="timeline-meta">
                <span>{task.type}</span>
                <span className={`status ${task.status}`}>
                  {STATUS_LABEL[task.status] ?? task.status}
                </span>
              </div>

              <div className="timeline-actions">
                {task.status !== "completed" && (
                  <button
                    className="secondary"
                    onClick={() => updateTaskStatus(task.id, "completed")}
                  >
                    ✓ Completa
                  </button>
                )}

                {task.status !== "completed" && task.status !== "skipped" && (
                  <button
                    className="warning"
                    onClick={() => updateTaskStatus(task.id, "skipped")}
                  >
                    → Salta
                  </button>
                )}
                <button
  className="secondary"
  onClick={() => openEditTaskModal(task)}
>
  Modifica
</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )}

  {showStats && (
    <section className="card stats-card">
      <h2>Riepilogo</h2>

      <div className="stats-grid">
        <div className="stat">
          <span>{goals.length}</span>
          <p>Obiettivi</p>
        </div>

        <div className="stat">
          <span>{filteredTasks.length}</span>
          <p>Task totali</p>
        </div>

        <div className="stat">
          <span>{completedTasks}</span>
          <p>Completate</p>
        </div>

        <div className="stat">
          <span>{todoTasks}</span>
          <p>Da fare</p>
        </div>
      </div>
    </section>
  )}

  {showDailyActivities && (
  <section className="card daily-activities-card">
    <div className="section-header">
      <div>
        <h2>Attività giornaliere</h2>
        <p className="section-text">
          Sintesi del giorno selezionato nel calendario.
        </p>
      </div>
    </div>

    <div className="daily-summary-grid">
      <div className="daily-summary-box">
        <span>{selectedDateTasks.length}</span>
        <p>Previste</p>
      </div>

      <div className="daily-summary-box">
        <span>{selectedDateCompletedTasks}</span>
        <p>Completate</p>
      </div>

      <div className="daily-summary-box">
        <span>{selectedDateTodoTasks}</span>
        <p>Da fare</p>
      </div>
    </div>

    <div className="next-daily-task">
      <p>Prossima attività</p>

      {nextDailyTask ? (
        <article className={`next-task-box goal-color-${getTaskColorKey(nextDailyTask)}`}>
          <div>
            <strong>{formatTime(nextDailyTask.start_time)}</strong>
            <span>{formatTime(nextDailyTask.end_time)}</span>
          </div>

          <div>
            <h3>{nextDailyTask.title}</h3>
            <p>{nextDailyTask.type}</p>
          </div>
        </article>
      ) : (
        <div className="daily-empty compact">
          <strong>Nessuna attività imminente</strong>
          <span>Per questo giorno non ci sono attività da svolgere.</span>
        </div>
      )}
    </div>
  </section>
)}

  {showPlanner && (
    <section className="card planner-card">
      <h2>Chat Planner</h2>

      <p className="section-text">
        Scrivi cosa devi organizzare. L'IA crea obiettivi e attività
        salvandoli nel database.
      </p>

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Es. Ho un esame di fisiologia il 10 luglio e devo studiare 18 capitoli."
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generatePlan();
        }}
      />

      <button onClick={generatePlan} disabled={loading}>
        {loading ? "⏳ Generando piano…" : "✦ Genera piano"}
      </button>

      <button
        className="secondary planner-secondary"
        onClick={reschedulePlan}
        disabled={loading}
      >
        ↺ Ripianifica saltate
      </button>

      {plannerResponse && (
        <div className="planner-response">{plannerResponse}</div>
      )}
    </section>
  )}

  {showPlannerContext && (
  <aside className="card planner-context-card">
    <div className="section-header">
      <div>
        <h2>Contesto planner</h2>
        <p className="section-text">
          Dati utili per generare un piano più preciso.
        </p>
      </div>
    </div>

    <div className="planner-context-grid">
      <div className="planner-context-stat">
        <span>{goals.length}</span>
        <p>Obiettivi</p>
      </div>

      <div className="planner-context-stat">
        <span>{todoTasks}</span>
        <p>Task da fare</p>
      </div>

      <div className="planner-context-stat">
        <span>{completedTasks}</span>
        <p>Completate</p>
      </div>

      <div className="planner-context-stat">
        <span>{formatDate(selectedDate)}</span>
        <p>Giorno selezionato</p>
      </div>
    </div>

    <div className="prompt-suggestions">
      <h3>Suggerimenti prompt</h3>

      <button
        className="prompt-chip"
        onClick={() =>
          setMessage(
            "Ho un esame di fisiologia il 10 luglio e devo studiare 18 capitoli. Posso studiare 2 ore al giorno e voglio lasciare libera la domenica."
          )
        }
      >
        Piano per un esame
      </button>

      <button
        className="prompt-chip"
        onClick={() =>
          setMessage(
            "Ripianifica le attività saltate e distribuiscile nei prossimi giorni senza sovraccaricare la giornata."
          )
        }
      >
        Ripianifica arretrati
      </button>

      <button
        className="prompt-chip"
        onClick={() =>
          setMessage(
            "Crea una routine settimanale con studio, allenamento e pause, mantenendo il weekend più leggero."
          )
        }
      >
        Routine settimanale
      </button>
    </div>

    <div className="planner-actions-panel">
      <h3>Azioni rapide</h3>

      <button onClick={generatePlan} disabled={loading || !message.trim()}>
        ✦ Genera piano
      </button>

      <button
        className="secondary"
        onClick={reschedulePlan}
        disabled={loading}
      >
        ↺ Ripianifica saltate
      </button>
    </div>
  </aside>
)}

  {showGoals && (
  <section className="card goals-card">
  <div className="section-header">
    <div>
      <h2>{activeSection === "dashboard" ? "Obiettivi attivi" : "Obiettivi"}</h2>
      <p className="section-text">
        Gestisci manualmente gli obiettivi e monitora l'avanzamento.
      </p>
    </div>

    <button onClick={openNewGoalModal}>
      + Nuovo obiettivo
    </button>
  </div>

    <div className="list">
      {(activeSection === "dashboard" ? activeGoals : goals).length === 0 && (
        <p style={{ color: "var(--text-3)", fontSize: 14 }}>
          Nessun obiettivo trovato.
        </p>
      )}

      {(activeSection === "dashboard" ? activeGoals : goals).map((goal) => (
        <article
          className={`goal-item goal-color-${goal.color_key || "neutral"}`}
          key={goal.id}
        >
          <div className="goal-content">
            <div className="task-top">
              <h3>{goal.title}</h3>
              <span className="goal-category">{goal.category}</span>
            </div>

            <p>{goal.description}</p>

            <div className="goal-meta">
              <span>📅 Scadenza: {formatDate(goal.deadline)}</span>
              <span>
                📖 {goal.completed_units || 0} / {goal.total_units || 0} capitoli
              </span>
            </div>
          </div>

          <div className="goal-actions">
  <div className="badge">
    {STATUS_LABEL[goal.status] ?? goal.status}
  </div>

  <button
    className="secondary"
    onClick={() => openEditGoalModal(goal)}
  >
    Modifica
  </button>

  <button
    className="danger"
    onClick={() => deleteGoal(goal.id)}
  >
    Elimina
  </button>
</div>
        </article>
      ))}
    </div>
  </section>
)}

  {showTasks && (
    <section className="card tasks-card">
      <div className="section-header">
        <div>
          <h2>Attività</h2>
          <p className="section-text">
            Filtra per obiettivo o visualizza tutto il piano.
          </p>
        </div>

        <select
          value={selectedGoalId}
          onChange={(e) => setSelectedGoalId(e.target.value)}
          className="goal-filter"
        >
          <option value="all">Tutti gli obiettivi</option>
          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
      </div>

      <div className="list">
        {filteredTasks.length === 0 && (
          <p style={{ color: "var(--text-3)", fontSize: 14 }}>
            Nessuna attività trovata.
          </p>
        )}

        {filteredTasks.map((task) => (
          <article
            className={`task-item goal-color-${getTaskColorKey(task)}`}
            key={task.id}
          >
            <div>
              <div className="task-top">
                <h3>{task.title}</h3>

                <span className={`priority ${task.priority}`}>
                  {PRIORITY_LABEL[task.priority] ?? task.priority}
                </span>
              </div>

              <p>{task.description}</p>

              <small>
                {formatDate(task.task_date)} · {formatTime(task.start_time)}–
                {formatTime(task.end_time)} · {task.type}
              </small>
            </div>

            <div className="task-actions">
              <span className={`status ${task.status}`}>
                {STATUS_LABEL[task.status] ?? task.status}
              </span>

              {task.status !== "completed" && (
                <button
                  className="secondary"
                  onClick={() => updateTaskStatus(task.id, "completed")}
                >
                  ✓ Completa
                </button>
              )}

              {task.status !== "completed" && task.status !== "skipped" && (
                <button
                  className="warning"
                  onClick={() => updateTaskStatus(task.id, "skipped")}
                >
                  → Salta
                </button>
              )}

              <button
  className="secondary"
  onClick={() => openEditTaskModal(task)}
>
  Modifica
</button>

              <button
                className="danger"
                onClick={() => deleteTask(task.id)}
              >
                Elimina
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )}

  {showFeatures && (
  <section className="card features-card">
    <div className="section-header">
      <div>
        <h2>Funzionalità</h2>
        <p className="section-text">
          Accedi agli strumenti principali di PlanMe AI per studiare, creare lezioni,
          generare test e organizzare materiali.
        </p>
      </div>
    </div>

    <div className="features-grid">
      <article className="feature-item">
        <div className="feature-icon">✍</div>

        <div>
          <h3>Lavagna IA</h3>
          <p>
            Risolvi esercizi, correggi risposte e ricevi spiegazioni passo passo.
          </p>

          <button
            className="secondary"
            onClick={() => setActiveSection("whiteboard")}
          >
            Apri
          </button>
        </div>
      </article>

      <article className="feature-item">
        <div className="feature-icon">▤</div>

        <div>
          <h3>Lezione + Test IA</h3>
          <p>
            Genera lezioni, quiz e simulazioni partendo da un argomento o da materiale caricato.
          </p>

          <button
            className="secondary"
            onClick={() => setActiveSection("lesson-test")}
          >
            Apri
          </button>
        </div>
      </article>

      <article className="feature-item">
        <div className="feature-icon">◫</div>

        <div>
          <h3>Programma di studio</h3>
          <p>
            Scrivi o carica il programma dell’esame per creare piani più precisi.
          </p>

          <button
            className="secondary"
            onClick={() => setActiveSection("study-program")}
          >
            Apri
          </button>
        </div>
      </article>

      <article className="feature-item">
        <div className="feature-icon">◎</div>

        <div>
          <h3>Materiali</h3>
          <p>
            Organizza appunti, PDF, testi e risorse collegabili agli obiettivi.
          </p>

          <button
            className="secondary"
            onClick={() => setActiveSection("materials")}
          >
            Apri
          </button>
        </div>
      </article>
    </div>
  </section>
)}

{showWhiteboard && (
  <section className="card feature-detail-card whiteboard-card">
    <button
      className="secondary back-button"
      onClick={() => setActiveSection("features")}
    >
      ← Torna alle funzionalità
    </button>

    <div className="feature-detail-header">
      <div className="feature-icon large">✍</div>

      <div>
        <h2>Lavagna IA</h2>
        <p>
          Scrivi esercizi, risposte o appunti direttamente nella lavagna.
          L’IA interviene nella stessa area aggiungendo soluzione, correzione o spiegazione.
        </p>
      </div>
    </div>

    <div className="whiteboard-manager">
  <label>
    Lavagna
    <select
      value={activeWhiteboardId}
      onChange={(e) => switchWhiteboard(e.target.value)}
    >
      {whiteboards.map((whiteboard) => (
        <option key={whiteboard.id} value={whiteboard.id}>
          {whiteboard.title}
        </option>
      ))}
    </select>
  </label>

  <div className="whiteboard-manager-actions">
    <button type="button" onClick={createNewWhiteboard}>
      + Nuova lavagna
    </button>

    <button type="button" className="secondary" onClick={renameCurrentWhiteboard}>
      Rinomina
    </button>

    <button type="button" className="danger" onClick={deleteCurrentWhiteboard}>
      Elimina
    </button>
  </div>
</div>

    <div className="whiteboard-toolbar">
      <label>
        Obiettivo associato
        <select
          value={whiteboardGoalId}
          onChange={(e) => {
            const goalId = e.target.value;
            const goal = goals.find((item) => item.id === goalId);

            setWhiteboardGoalId(goalId);

            if (goal && !whiteboardSubject.trim()) {
              setWhiteboardSubject(goal.title);
            }
          }}
        >
          <option value="">Nessun obiettivo</option>

          {goals.map((goal) => (
            <option key={goal.id} value={goal.id}>
              {goal.title}
            </option>
          ))}
        </select>
      </label>

      <label>
        Materia / contesto
        <input
          value={whiteboardSubject}
          onChange={(e) => setWhiteboardSubject(e.target.value)}
          placeholder="Es. Fisica, Patologia, Matematica..."
        />
      </label>
    </div>

    <div className="whiteboard-tools">
  <div className="tool-switch">
  <div className="zoom-controls">
  <button type="button" className="secondary" onClick={() => zoomWhiteboard(-0.15)}>
    −
  </button>

  <span>{Math.round(whiteboardZoom * 100)}%</span>

  <button type="button" className="secondary" onClick={() => zoomWhiteboard(0.15)}>
    +
  </button>

  <button type="button" className="secondary" onClick={resetWhiteboardView}>
    Centra
  </button>
</div>
  <button
    type="button"
    className={whiteboardTool === "text" ? "tool-button active" : "tool-button"}
    onClick={() => setWhiteboardTool("text")}
  >
    Chat AI
  </button>

<button
  type="button"
  className={
    whiteboardTool !== "text"
      ? "tool-button active"
      : "tool-button"
  }
  onClick={() => {
    selectCanvasTool(lastCanvasTool || "pen");
  }}
>
  Lavagna
</button>

</div>
  <div className="whiteboard-history-controls">
  <button
    type="button"
    className="secondary"
    onClick={undoWhiteboard}
    disabled={!canUndoWhiteboard}
    title="Annulla ultima modifica"
  >
    ↶ Annulla
  </button>

  <button
    type="button"
    className="secondary"
    onClick={redoWhiteboard}
    disabled={!canRedoWhiteboard}
    title="Ripristina modifica"
  >
    ↷ Ripristina
  </button>
</div>
</div>

<div className="whiteboard-surface-wrap">
  {whiteboardTool === "text" ? (
    <section className="whiteboard-chat-mode">
      <div className="whiteboard-chat-header">
  <div>
    <h3>Chat AI</h3>
    <p>
      Scrivi una domanda, chiedi una spiegazione o fatti aiutare
      a costruire uno schema.
    </p>
  </div>

  <button
    type="button"
    className="secondary whiteboard-chat-new-button"
    onClick={resetWhiteboardChat}
    disabled={whiteboardChatLoading}
  >
    Nuova chat
  </button>
</div>

      <div className="whiteboard-chat-messages">
        {whiteboardChatMessages.length === 0 ? (
          <div className="whiteboard-chat-empty">
            <h4>Inizia una conversazione</h4>
            <p>
              Puoi chiedere all'AI di spiegarti un argomento,
              correggere un ragionamento o preparare uno schema.
            </p>
          </div>
        ) : (
          whiteboardChatMessages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user"
                  ? "whiteboard-chat-message user"
                  : "whiteboard-chat-message assistant"
              }
            >
              <div className="whiteboard-chat-role">
                {message.role === "user" ? "Tu" : "PlanMe AI"}
              </div>

              <div className="whiteboard-chat-bubble">
  {renderWhiteboardChatContent(message.content)}
</div>
            </div>
          ))
        )}

        {whiteboardChatLoading && (
          <div className="whiteboard-chat-message assistant">
            <div className="whiteboard-chat-role">
              PlanMe AI
            </div>

            <div className="whiteboard-chat-bubble loading">
              Sto ragionando...
            </div>
          </div>
        )}
        <div ref={whiteboardChatEndRef} className="whiteboard-chat-end" />
      </div>

      <form
        className="whiteboard-chat-form"
        onSubmit={sendWhiteboardChatMessage}
      >
        <textarea
          value={whiteboardChatInput}
          onChange={(event) =>
            setWhiteboardChatInput(event.target.value)
          }
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey
            ) {
              event.preventDefault();
              sendWhiteboardChatMessage(event);
            }
          }}
          placeholder="Scrivi alla tua AI..."
          rows={3}
        />

        <button
          type="submit"
          disabled={
            whiteboardChatLoading ||
            !whiteboardChatInput.trim()
          }
        >
          {whiteboardChatLoading ? "Invio..." : "Invia"}
        </button>
      </form>
    </section>
  ) : (
    <div
      className="whiteboard-canvas-viewport"
      ref={whiteboardViewportRef}
    >
      <div className="whiteboard-floating-tools">
  <div className="whiteboard-floating-tool-row">
    <button
      type="button"
      className={
        whiteboardTool === "pen"
          ? "floating-tool active"
          : "floating-tool"
      }
      onClick={() => selectCanvasTool("pen")}
    >
      ✏️ Penna
    </button>

    <button
      type="button"
      className={
        whiteboardTool === "eraser"
          ? "floating-tool active"
          : "floating-tool"
      }
      onClick={() => selectCanvasTool("eraser")}
    >
      🧽 Gomma
    </button>

    <button
      type="button"
      className={
        whiteboardTool === "move"
          ? "floating-tool active"
          : "floating-tool"
      }
      onClick={() => selectCanvasTool("move")}
    >
      ✋ Muovi
    </button>
  </div>

  {whiteboardTool !== "move" && (
    <div className="whiteboard-floating-settings">
      {whiteboardTool === "pen" && (
        <label className="floating-setting color-setting">
          <span>Colore</span>

          <input
            type="color"
            value={penColor}
            onChange={(event) =>
              setPenColor(event.target.value)
            }
          />
        </label>
      )}

      <label className="floating-setting size-setting">
        <span>
          {whiteboardTool === "eraser"
            ? "Dimensione gomma"
            : "Spessore penna"}
        </span>

        <input
          type="range"
          min="1"
          max="18"
          value={penSize}
          onChange={(event) =>
            setPenSize(Number(event.target.value))
          }
        />

        <strong>{penSize}</strong>
      </label>
    </div>
  )}
</div>
      <div
        className="whiteboard-canvas-stage"
        style={{
  width: WHITEBOARD_CANVAS_WIDTH,
  height: WHITEBOARD_CANVAS_HEIGHT,
  transform: `translate(${whiteboardPan.x}px, ${whiteboardPan.y}px) scale(${whiteboardZoom})`,
  "--grid-line": `${1 / Math.max(whiteboardZoom, 0.35)}px`,
  "--grid-major-line": `${1.7 / Math.max(whiteboardZoom, 0.35)}px`,
}}
>
        <canvas
          ref={whiteboardCanvasRef}
          className={
            whiteboardTool === "eraser"
              ? "whiteboard-canvas eraser-mode"
              : whiteboardTool === "move"
              ? "whiteboard-canvas move-mode"
              : "whiteboard-canvas"
          }
          onPointerDown={(event) => {
            if (whiteboardTool === "move") {
              startWhiteboardPan(event);
            } else {
              startDrawing(event);
            }
          }}
          onPointerMove={(event) => {
            if (whiteboardTool === "move") {
              moveWhiteboardPan(event);
            } else {
              drawOnWhiteboard(event);
            }
          }}
          onPointerUp={(event) => {
            if (whiteboardTool === "move") {
              stopWhiteboardPan(event);
            } else {
              stopDrawing(event);
            }
          }}
          onPointerLeave={(event) => {
            if (whiteboardTool === "move") {
              stopWhiteboardPan(event);
            } else {
              stopDrawing(event);
            }
          }}
        />

        <canvas
          ref={whiteboardPreviewCanvasRef}
          className="whiteboard-preview-canvas"
          aria-hidden="true"
        />
      </div>
    </div>
  )}
</div>

{whiteboardTool !== "text" && (
  <p className="whiteboard-note">
    {whiteboardTool === "pen"
      ? "Modalità lavagna: usa la penna per scrivere o disegnare."
      : whiteboardTool === "eraser"
      ? "Modalità lavagna: usa la gomma per cancellare i tratti."
      : "Modalità lavagna: trascina per spostarti nella superficie."}
  </p>
)}
    <div className="whiteboard-command-bar">
      <button
        type="button"
        onClick={() => runWhiteboardAI("solve")}
        disabled={whiteboardLoading}
      >
        {whiteboardLoading ? "Elaboro..." : "Risolvi"}
      </button>

      <button
        type="button"
        className="secondary"
        onClick={() => runWhiteboardAI("correct")}
        disabled={whiteboardLoading}
      >
        Correggi
      </button>

      <button
        type="button"
        className="secondary"
        onClick={() => runWhiteboardAI("explain")}
        disabled={whiteboardLoading}
      >
        Spiega
      </button>

      <button
        type="button"
        className="warning"
        onClick={() => {
          const confirmed = window.confirm(
            "Vuoi pulire tutta la lavagna?"
          );

          if (confirmed) {
  setWhiteboardContent("");
  setHasWhiteboardDrawing(false);
  hasWhiteboardDrawingRef.current = false;

  const canvas = whiteboardCanvasRef.current;

  if (canvas) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.dataset.ready = "false";
    setTimeout(setupWhiteboardCanvas, 80);
  }
}
        }}
      >
        Pulisci lavagna
      </button>
    </div>
  </section>
)}
{showLessonTest && (
  <section className="card feature-detail-card">
    <button
      className="secondary back-button"
      onClick={() => setActiveSection("features")}
    >
      ← Torna alle funzionalità
    </button>

    <div className="feature-detail-header">
      <div className="feature-icon large">▤</div>

      <div>
        <h2>Lezione + Test IA</h2>
        <p>
          Area dedicata alla generazione di lezioni, quiz, domande di verifica
          e simulazioni d’esame.
        </p>
      </div>
    </div>

    <div className="placeholder-panel">
      <h3>Modulo Lezione + Test IA</h3>
      <p>
        Qui verrà integrata la possibilità di inserire un argomento o un materiale
        e generare automaticamente una lezione strutturata con test finale.
      </p>
    </div>
  </section>
)}

{showStudyProgram && (
  <section className="card feature-detail-card">
    <button
      className="secondary back-button"
      onClick={() => setActiveSection("features")}
    >
      ← Torna alle funzionalità
    </button>

    <div className="feature-detail-header">
      <div className="feature-icon large">◫</div>

      <div>
        <h2>Programma di studio</h2>
        <p>
          Area dedicata alla gestione del programma d’esame e degli argomenti da studiare.
        </p>
      </div>
    </div>

    <div className="placeholder-panel">
      <h3>Modulo Programma di studio</h3>
      <p>
        Qui verrà integrata la possibilità di scrivere o caricare il programma
        e collegarlo agli obiettivi e alla pianificazione.
      </p>
    </div>
  </section>
)}

{showMaterials && (
  <section className="card feature-detail-card">
    <button
      className="secondary back-button"
      onClick={() => setActiveSection("features")}
    >
      ← Torna alle funzionalità
    </button>

    <div className="feature-detail-header">
      <div className="feature-icon large">◎</div>

      <div>
        <h2>Materiali</h2>
        <p>
          Area dedicata alla gestione di appunti, PDF, testi e risorse collegate agli obiettivi.
        </p>
      </div>
    </div>

    <div className="placeholder-panel">
      <h3>Modulo Materiali</h3>
      <p>
        Qui verrà integrato l’archivio dei materiali di studio, con collegamento
        alle materie, agli obiettivi e alle attività.
      </p>
    </div>
  </section>
)}

  {showSettings && (
    <section className="card settings-card">
      <div className="section-header">
        <div>
          <h2>Impostazioni</h2>
          <p className="section-text">
            Configurazioni utente e preferenze dell'app. Sezione provvisoria MVP.
          </p>
        </div>
      </div>

      <div className="settings-list">
        <div className="settings-row">
          <span>Utente test</span>
          <strong>{TEST_USER_ID}</strong>
        </div>

        <div className="settings-row">
          <span>Backend API</span>
          <strong>{API_BASE}</strong>
        </div>

        <div className="settings-row">
          <span>Planner IA</span>
          <strong>Attivo lato backend</strong>
        </div>
      </div>
    </section>
  )}
      </main>
      {taskModalOpen && (
  <div className="modal-backdrop">
    <div className="task-modal">
      <div className="modal-header">
        <div>
          <h2>{editingTask ? "Modifica attività" : "Nuova attività"}</h2>
          <p>
            {editingTask
              ? "Aggiorna i dettagli dell'attività selezionata."
              : "Aggiungi una nuova attività al calendario."}
          </p>
        </div>

        <button className="secondary modal-close" onClick={closeTaskModal}>
        </button>
      </div>

      <form className="task-form" onSubmit={saveTaskForm}>
        <label>
          Titolo
          <input
            value={taskForm.title}
            onChange={(e) => updateTaskForm("title", e.target.value)}
            placeholder="Es. Studiare capitolo 1"
          />
        </label>

        <label>
          Descrizione
          <textarea
            value={taskForm.description}
            onChange={(e) => updateTaskForm("description", e.target.value)}
            placeholder="Note o dettagli dell'attività"
          />
        </label>

        <div className="form-grid">
          <label>
            Data
            <input
              type="date"
              value={taskForm.task_date}
              onChange={(e) => updateTaskForm("task_date", e.target.value)}
            />
          </label>

          <label>
            Inizio
            <input
              type="time"
              value={taskForm.start_time}
              onChange={(e) => updateTaskForm("start_time", e.target.value)}
            />
          </label>

          <label>
            Fine
            <input
              type="time"
              value={taskForm.end_time}
              onChange={(e) => updateTaskForm("end_time", e.target.value)}
            />
          </label>
        </div>

        <div className="form-grid">
          <label>
            Tipo
            <select
              value={taskForm.type}
              onChange={(e) => updateTaskForm("type", e.target.value)}
            >
              <option value="study">Studio</option>
              <option value="review">Ripasso</option>
              <option value="simulation">Simulazione</option>
              <option value="sport">Sport</option>
              <option value="work">Lavoro</option>
              <option value="lesson">Lezione</option>
              <option value="break">Pausa</option>
              <option value="reminder">Promemoria</option>
              <option value="personal">Personale</option>
            </select>
          </label>

          <label>
            Priorità
            <select
              value={taskForm.priority}
              onChange={(e) => updateTaskForm("priority", e.target.value)}
            >
              <option value="low">Bassa</option>
              <option value="medium">Media</option>
              <option value="high">Alta</option>
            </select>
          </label>

          <label>
            Obiettivo
            <select
              value={taskForm.goal_id}
              onChange={(e) => updateTaskForm("goal_id", e.target.value)}
            >
              <option value="">Nessun obiettivo</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={closeTaskModal}>
            Annulla
          </button>

          <button type="submit">
            {editingTask ? "Salva modifiche" : "Crea attività"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
{goalModalOpen && (
  <div className="modal-backdrop">
    <div className="task-modal">
      <div className="modal-header">
        <div>
          <h2>{editingGoal ? "Modifica obiettivo" : "Nuovo obiettivo"}</h2>
          <p>
            {editingGoal
              ? "Aggiorna i dettagli dell'obiettivo selezionato."
              : "Crea manualmente un nuovo obiettivo o materia."}
          </p>
        </div>

        <button className="secondary modal-close" onClick={closeGoalModal}>
          ×
        </button>
      </div>

      <form className="task-form" onSubmit={saveGoalForm}>
        <label>
          Titolo
          <input
            value={goalForm.title}
            onChange={(e) => updateGoalForm("title", e.target.value)}
            placeholder="Es. Esame di Fisiologia"
          />
        </label>

        <label>
          Descrizione
          <textarea
            value={goalForm.description}
            onChange={(e) => updateGoalForm("description", e.target.value)}
            placeholder="Descrizione o note sull'obiettivo"
          />
        </label>

        <div className="form-grid">
          <label>
            Categoria
            <select
              value={goalForm.category}
              onChange={(e) => updateGoalForm("category", e.target.value)}
            >
              <option value="study">Studio</option>
              <option value="work">Lavoro</option>
              <option value="sport">Sport</option>
              <option value="personal">Personale</option>
            </select>
          </label>

          <label>
            Scadenza
            <input
              type="date"
              value={goalForm.deadline}
              onChange={(e) => updateGoalForm("deadline", e.target.value)}
            />
          </label>

          <label>
            Stato
            <select
              value={goalForm.status}
              onChange={(e) => updateGoalForm("status", e.target.value)}
            >
              <option value="active">Attivo</option>
              <option value="completed">Completato</option>
              <option value="paused">In pausa</option>
              <option value="archived">Archiviato</option>
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            Unità totali
            <input
              type="number"
              min="0"
              value={goalForm.total_units}
              onChange={(e) => updateGoalForm("total_units", e.target.value)}
            />
          </label>

          <label>
            Unità completate
            <input
              type="number"
              min="0"
              value={goalForm.completed_units}
              onChange={(e) => updateGoalForm("completed_units", e.target.value)}
            />
          </label>

          <label>
            Colore
            <select
              value={goalForm.color_key}
              onChange={(e) => updateGoalForm("color_key", e.target.value)}
            >
              <option value="neutral">Neutro</option>
              <option value="red">Rosso</option>
              <option value="yellow">Giallo</option>
              <option value="green">Verde</option>
              <option value="blue">Blu</option>
              <option value="purple">Viola</option>
              <option value="cyan">Azzurro</option>
              <option value="orange">Arancione</option>
              <option value="pink">Rosa</option>
            </select>
          </label>
        </div>

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={closeGoalModal}>
            Annulla
          </button>

          <button type="submit">
            {editingGoal ? "Salva modifiche" : "Crea obiettivo"}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
    </div>
  </div>
);
}

export default App;