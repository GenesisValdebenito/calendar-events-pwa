const STORAGE_KEY = "agenda_fechas_eventos_v1";

let events = [];
let currentView = "month"; // "month" | "week"
let isExpanded = false;
let anchorDate = new Date();
let selectedDateStr = toISODate(new Date());

// Elementos del DOM
const currentPeriodLabel = document.getElementById("currentPeriodLabel");
const todayBtn = document.getElementById("todayBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const toggleExpandBtn = document.getElementById("toggleExpandBtn");

const calendarCard = document.getElementById("calendarCard");
const monthViewEl = document.getElementById("monthView");
const monthGridEl = document.getElementById("monthGrid");
const weekViewEl = document.getElementById("weekView");

const eventForm = document.getElementById("eventForm");
const eventTitleInput = document.getElementById("eventTitle");
const eventDateInput = document.getElementById("eventDate");
const eventTimeInput = document.getElementById("eventTime");
const eventNoteInput = document.getElementById("eventNote");

const selectedDateTitle = document.getElementById("selectedDateTitle");
const eventCountBadge = document.getElementById("eventCountBadge");
const eventsListEl = document.getElementById("eventsList");
const toastEl = document.getElementById("toast");

function toISODate(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseISODate(isoStr) {
  const [y, m, d] = isoStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

function loadEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    events = raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("Error cargando eventos:", err);
    events = [];
  }
}

function getEventsForDate(dateStr) {
  return events
    .filter((ev) => ev.date === dateStr)
    .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
}

function getMondayOfWeek(dateObj) {
  const copy = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const day = copy.getDay(); // 0 = domingo, 1 = lunes...
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

function renderPeriodLabel() {
  if (currentView === "month") {
    currentPeriodLabel.textContent = anchorDate.toLocaleDateString("es-CL", {
      month: "long",
      year: "numeric"
    });
  } else {
    const monday = getMondayOfWeek(anchorDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const fmt = { day: "numeric", month: "short" };
    currentPeriodLabel.textContent = `Semana: ${monday.toLocaleDateString("es-CL", fmt)} – ${sunday.toLocaleDateString("es-CL", fmt)}`;
  }
}

function renderMonthView() {
  monthGridEl.innerHTML = "";
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7; // lunes = 0
  const gridStart = new Date(year, month, 1 - startOffset);
  const todayStr = toISODate(new Date());

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(gridStart);
    cellDate.setDate(gridStart.getDate() + i);
    const iso = toISODate(cellDate);
    const dayEvents = getEventsForDate(iso);

    const cell = document.createElement("div");
    cell.className = "day-cell";
    if (cellDate.getMonth() !== month) cell.classList.add("other-month");
    if (iso === todayStr) cell.classList.add("today");
    if (iso === selectedDateStr) cell.classList.add("selected");

    const top = document.createElement("div");
    top.className = "day-number";
    top.textContent = cellDate.getDate();
    cell.appendChild(top);

    if (isExpanded && dayEvents.length > 0) {
      const preview = document.createElement("div");
      preview.className = "day-preview";
      preview.textContent = dayEvents[0].title;
      cell.appendChild(preview);
    } else if (dayEvents.length > 0) {
      const dots = document.createElement("div");
      dots.className = "day-dots";
      dayEvents.slice(0, 4).forEach(() => {
        const dot = document.createElement("span");
        dot.className = "event-dot";
        dots.appendChild(dot);
      });
      cell.appendChild(dots);
    }

    cell.addEventListener("click", () => {
      selectedDateStr = iso;
      eventDateInput.value = iso;
      renderAll();
    });

    monthGridEl.appendChild(cell);
  }
}

function renderWeekVerticalView() {
  weekViewEl.innerHTML = "";
  const monday = getMondayOfWeek(anchorDate);
  const todayStr = toISODate(new Date());

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = toISODate(d);
    const dayEvents = getEventsForDate(iso);

    const row = document.createElement("div");
    row.className = "week-day-row";
    if (iso === todayStr) row.classList.add("today");
    if (iso === selectedDateStr) row.classList.add("selected");

    const dayName = d.toLocaleDateString("es-CL", { weekday: "long" });
    const dayDate = d.toLocaleDateString("es-CL", { day: "numeric", month: "short" });

    let eventsHtml = `<div class="week-empty">Sin eventos</div>`;
    if (dayEvents.length > 0) {
      eventsHtml = dayEvents
        .map(
          (ev) =>
            `<div class="mini-event">${ev.time ? `<strong>${ev.time}</strong> · ` : ""}${ev.title}</div>`
        )
        .join("");
    }

    row.innerHTML = `
      <div class="week-day-header">
        <span class="week-day-name">${dayName}</span>
        <span class="week-day-date">${dayDate}</span>
      </div>
      <div class="week-day-events">${eventsHtml}</div>
    `;

    row.addEventListener("click", () => {
      selectedDateStr = iso;
      eventDateInput.value = iso;
      renderAll();
    });

    weekViewEl.appendChild(row);
  }
}

function renderSelectedEvents() {
  const dateObj = parseISODate(selectedDateStr);
  selectedDateTitle.textContent = `Eventos — ${dateObj.toLocaleDateString("es-CL", {
    weekday: "short",
    day: "numeric",
    month: "short"
  })}`;

  const dayEvents = getEventsForDate(selectedDateStr);
  eventCountBadge.textContent = dayEvents.length;

  if (dayEvents.length === 0) {
    eventsListEl.innerHTML = `<li class="empty-state">No hay eventos guardados para esta fecha.</li>`;
    return;
  }

  eventsListEl.innerHTML = dayEvents
    .map(
      (ev) => `
      <li class="event-item">
        <div>
          <div class="event-title">${ev.title}</div>
          <div class="event-meta">
            ${ev.time ? `Hora: ${ev.time}` : "Sin hora específica"}
            ${ev.note ? ` · ${ev.note}` : ""}
          </div>
        </div>
        <button type="button" class="delete-btn" data-id="${ev.id}">Eliminar</button>
      </li>
    `
    )
    .join("");

  eventsListEl.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      events = events.filter((item) => item.id !== btn.dataset.id);
      saveEvents();
      renderAll();
      showToast("Evento eliminado");
    });
  });
}

function renderAll() {
  renderPeriodLabel();
  if (currentView === "month") {
    monthViewEl.classList.remove("hidden");
    weekViewEl.classList.add("hidden");
    renderMonthView();
  } else {
    monthViewEl.classList.add("hidden");
    weekViewEl.classList.remove("hidden");
    renderWeekVerticalView();
  }
  renderSelectedEvents();
}

// Cambio de pestañas (Mensual / Semanal vertical)
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    currentView = btn.dataset.view;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderAll();
  });
});

// Expandir / contraer celdas del calendario
toggleExpandBtn.addEventListener("click", () => {
  isExpanded = !isExpanded;
  calendarCard.classList.toggle("expanded", isExpanded);
  toggleExpandBtn.textContent = isExpanded ? "Compactar" : "Expandir";
  renderAll();
});

// Navegación anterior / siguiente / hoy
prevBtn.addEventListener("click", () => {
  if (currentView === "month") {
    anchorDate.setMonth(anchorDate.getMonth() - 1);
  } else {
    anchorDate.setDate(anchorDate.getDate() - 7);
  }
  renderAll();
});

nextBtn.addEventListener("click", () => {
  if (currentView === "month") {
    anchorDate.setMonth(anchorDate.getMonth() + 1);
  } else {
    anchorDate.setDate(anchorDate.getDate() + 7);
  }
  renderAll();
});

todayBtn.addEventListener("click", () => {
  const now = new Date();
  anchorDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  selectedDateStr = toISODate(now);
  eventDateInput.value = selectedDateStr;
  renderAll();
});

// Guardar nuevo evento
eventForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = eventTitleInput.value.trim();
  const date = eventDateInput.value;
  if (!title || !date) return;

  events.push({
    id: String(Date.now()),
    title,
    date,
    time: eventTimeInput.value,
    note: eventNoteInput.value.trim()
  });

  selectedDateStr = date;
  anchorDate = parseISODate(date);

  saveEvents();
  eventTitleInput.value = "";
  eventTimeInput.value = "";
  eventNoteInput.value = "";
  renderAll();
  showToast("Evento guardado");
});

// Instalación PWA
let deferredInstallPrompt = null;
const installAppBtn = document.getElementById("installAppBtn");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installAppBtn.classList.remove("hidden");
});

installAppBtn.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === "accepted") {
    installAppBtn.classList.add("hidden");
    showToast("Aplicación instalada");
  }
  deferredInstallPrompt = null;
});

window.addEventListener("appinstalled", () => {
  installAppBtn.classList.add("hidden");
  deferredInstallPrompt = null;
});

// Inicio
loadEvents();
eventDateInput.value = selectedDateStr;
renderAll();