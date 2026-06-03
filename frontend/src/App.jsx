import { useEffect, useRef, useState } from "react";
import "./App.css";
 
const API_BASE = "http://localhost:3000/api";
const TEST_USER_ID = "11111111-1111-1111-1111-111111111111";
const WHITEBOARD_STORAGE_KEY = "planme-whiteboard-state";
 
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

const whiteboardCanvasRef = useRef(null);
const hasWhiteboardDrawingRef = useRef(false);
const [whiteboardTool, setWhiteboardTool] = useState("text");
const [isDrawing, setIsDrawing] = useState(false);
const [penColor, setPenColor] = useState("#E8EAFF");
const [penSize, setPenSize] = useState(4);
const [hasWhiteboardDrawing, setHasWhiteboardDrawing] = useState(false);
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
      setWhiteboardTool("text");
      setWhiteboardContent((current) => `${current}${aiBlock}`);
    }
  } catch (error) {
    console.error("Errore Lavagna IA:", error);
    alert("Errore collegamento con il backend.");
  } finally {
    setWhiteboardLoading(false);
  }
}

function setupWhiteboardCanvas() {
  const canvas = whiteboardCanvasRef.current;

  if (!canvas) return;

  // Se il canvas è già inizializzato, non lo tocchiamo.
  // Così non cancelliamo i disegni passando da Penna a Gomma.
  if (canvas.dataset.ready === "true") return;

  const rect = canvas.getBoundingClientRect();

  if (!rect.width || !rect.height) return;

  const dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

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
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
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
  
  saveWhiteboardState();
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
  saveWhiteboardState();
}

function saveWhiteboardState(nextContent = whiteboardContent) {
  const canvas = whiteboardCanvasRef.current;

  const drawingData =
    canvas && hasWhiteboardDrawingRef.current
      ? canvas.toDataURL("image/png")
      : null;

  const state = {
    content: nextContent,
    subject: whiteboardSubject,
    goalId: whiteboardGoalId,
    drawingData,
  };

  localStorage.setItem(WHITEBOARD_STORAGE_KEY, JSON.stringify(state));
}

function restoreWhiteboardState() {
  const saved = localStorage.getItem(WHITEBOARD_STORAGE_KEY);

  if (!saved) return;

  try {
    const state = JSON.parse(saved);

    setWhiteboardContent(state.content || "");
    setWhiteboardSubject(state.subject || "");
    setWhiteboardGoalId(state.goalId || "");

    if (!state.drawingData) return;

    const canvas = whiteboardCanvasRef.current;

    if (!canvas) return;

    setupWhiteboardCanvas();

    const ctx = canvas.getContext("2d");
    const image = new Image();

    image.onload = () => {
      ctx.drawImage(
        image,
        0,
        0,
        canvas.clientWidth,
        canvas.clientHeight
      );

      hasWhiteboardDrawingRef.current = true;
      setHasWhiteboardDrawing(true);
    };

    image.src = state.drawingData;
  } catch (error) {
    console.error("Errore ripristino lavagna:", error);
  }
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
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const padding = 22;
  const panelX = 18;
  const panelY = Math.round(height * 0.54);
  const panelWidth = width - 36;
  const panelHeight = height - panelY - 18;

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
  saveWhiteboardState();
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
    loadData();
  }, []);

  useEffect(() => {
  if (activeSection !== "whiteboard") return;

  const timer = setTimeout(() => {
    setupWhiteboardCanvas();
    restoreWhiteboardState();
  }, 80);

  window.addEventListener("resize", setupWhiteboardCanvas);

  return () => {
    clearTimeout(timer);
    window.removeEventListener("resize", setupWhiteboardCanvas);
  };
}, [activeSection]);

useEffect(() => {
  if (activeSection !== "whiteboard") return;

  saveWhiteboardState();
}, [whiteboardContent, whiteboardSubject, whiteboardGoalId]);
 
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
  <button
    type="button"
    className={whiteboardTool === "text" ? "tool-button active" : "tool-button"}
    onClick={() => setWhiteboardTool("text")}
  >
    Testo
  </button>

  <button
  type="button"
  className={whiteboardTool === "pen" ? "tool-button active" : "tool-button"}
  onClick={() => {
    setWhiteboardTool("pen");
    setTimeout(setupWhiteboardCanvas, 80);
  }}
>
  Penna
</button>

  <button
    type="button"
    className={whiteboardTool === "eraser" ? "tool-button active" : "tool-button"}
    onClick={() => setWhiteboardTool("eraser")}
  >
    Gomma
  </button>
</div>

  {(whiteboardTool === "pen" || whiteboardTool === "eraser") && (
  <div className="pen-controls">
      {whiteboardTool === "pen" && (
  <label>
    Colore
    <input
      type="color"
      value={penColor}
      onChange={(e) => setPenColor(e.target.value)}
    />
  </label>
)}

      <label>
  {whiteboardTool === "eraser" ? "Dimensione gomma" : "Spessore"}
  <input
    type="range"
    min="1"
    max="16"
    value={penSize}
    onChange={(e) => setPenSize(Number(e.target.value))}
  />
</label>

      <button
        type="button"
        className="warning"
        onClick={clearWhiteboardDrawing}
      >
        Cancella disegno
      </button>
    </div>
  )}
</div>

<div className="whiteboard-surface-wrap">
  {whiteboardTool === "text" ? (
    <textarea
      className="whiteboard-surface"
      value={whiteboardContent}
      onChange={(e) => setWhiteboardContent(e.target.value)}
      placeholder={`Scrivi qui il testo, l'esercizio o il tuo svolgimento...

Esempio:
Esercizio:
Calcola ...

Mio svolgimento:
...

Poi clicca Risolvi, Correggi o Spiega.`}
    />
  ) : (
    <canvas
      ref={whiteboardCanvasRef}
      className="whiteboard-canvas"
      onPointerDown={startDrawing}
      onPointerMove={drawOnWhiteboard}
      onPointerUp={stopDrawing}
      onPointerLeave={stopDrawing}
    />
  )}
</div>

{whiteboardTool !== "text" && (
  <p className="whiteboard-note">
    {whiteboardTool === "pen"
      ? "Modalità penna attiva: puoi scrivere o disegnare a mano. Ora l’IA può leggere anche il contenuto disegnato nella lavagna."
      : "Modalità gomma attiva: passa sopra ai tratti disegnati per cancellarli."}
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
  localStorage.removeItem(WHITEBOARD_STORAGE_KEY);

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