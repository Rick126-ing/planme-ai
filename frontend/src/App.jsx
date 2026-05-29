import { useEffect, useState } from "react";
import "./App.css";
 
const API_BASE = "http://localhost:3000/api";
const TEST_USER_ID = "11111111-1111-1111-1111-111111111111";
 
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
 
  async function deleteGoal(id) {
    try {
      const res = await fetch(`${API_BASE}/goals/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) {
        const data = await res.json();
        console.error("Errore eliminazione goal:", data);
      }
      await loadData();
    } catch (error) {
      console.error("Errore eliminazione goal:", error);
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
 
  return (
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
 
      <main className="layout">
 
        {/* ── Calendario ── */}
        <section className="card today-card">
          <div className="calendar-header">
            <button className="calendar-nav" onClick={() => changeSelectedDate(-1)} aria-label="Giorno precedente">
              ‹
            </button>
            <div className="calendar-title">
              <p>Calendario</p>
              <h2>{formatLongDate(`${selectedDate}T12:00:00`)}</h2>
            </div>
            <button className="calendar-nav" onClick={() => changeSelectedDate(1)} aria-label="Giorno successivo">
              ›
            </button>
          </div>
 
          <div className="calendar-actions">
            <button className="secondary" onClick={goToToday}>Oggi</button>
            <span>{selectedDateTasks.length} attività</span>
          </div>
 
          <div className="week-strip">
            {weekDays.map((day) => {
              const taskCount = getTasksCountForDate(day.dateString);
              return (
                <button
                  key={day.dateString}
                  className={day.dateString === selectedDate ? "week-day active" : "week-day"}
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
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
 
        {/* ── Riepilogo ── */}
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
 
        {/* ── Chat Planner ── */}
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
 
        {/* ── Obiettivi ── */}
        <section className="card goals-card">
          <h2>Obiettivi</h2>
 
          <div className="list">
            {goals.length === 0 && (
              <p style={{ color: "var(--text-3)", fontSize: 14 }}>
                Nessun obiettivo trovato.
              </p>
            )}
 
            {goals.map((goal) => (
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
                  <div className="badge">{STATUS_LABEL[goal.status] ?? goal.status}</div>
                  <button className="danger" onClick={() => deleteGoal(goal.id)}>
                    Elimina
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
 
        {/* ── Attività ── */}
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
                    {formatDate(task.task_date)} · {formatTime(task.start_time)}–{formatTime(task.end_time)} · {task.type}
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
 
                  <button className="danger" onClick={() => deleteTask(task.id)}>
                    Elimina
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
 
      </main>
    </div>
  );
}
 
export default App;
 