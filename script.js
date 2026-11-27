// CareTrack - Health Appointment Reminder Service
// Simple client-side organizer using localStorage

const STORAGE_APPTS = "caretrack_appointments_v1";
const STORAGE_PROVIDERS = "caretrack_providers_v1";

// Application state
let providers = [];
let appointments = [];
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let selectedCalendarDate = formatDateInput(new Date());
let alertedIds = new Set();

// ---------- Helper Functions ----------

function formatDateInput(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return formatDateInput(dt);
}

function addMonths(dateStr, months) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1 + months, d);
  return formatDateInput(dt);
}

function getNextRecurringDate(dateStr, recurring) {
  if (recurring === "Weekly") return addDays(dateStr, 7);
  if (recurring === "Biweekly") return addDays(dateStr, 14);
  if (recurring === "Monthly") return addMonths(dateStr, 1);
  if (recurring === "Quarterly") return addMonths(dateStr, 3);
  return null;
}

function getDateTimeObj(dateStr, timeStr) {
  return new Date(`${dateStr}T${timeStr || "09:00"}`);
}

function formatReadableDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatReadableTime(timeStr) {
  const [h, min] = timeStr.split(":").map(Number);
  const dt = new Date();
  dt.setHours(h, min, 0, 0);
  return dt.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatReminderLabel(minutes) {
  const m = Number(minutes);
  if (!m) return "No reminder";
  if (m < 60) return `${m} mins before`;
  if (m === 60) return "1 hour before";
  if (m < 1440) return `${m / 60} hours before`;
  if (m === 1440) return "1 day before";
  return `${m / 1440} days before`;
}

function getProviderById(id) {
  return providers.find((p) => p.id === id);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

// ---------- Initial Sample Data ----------

function createSampleData() {
  const now = new Date();
  const soon = new Date(now.getTime() + 45 * 60000);
  const soonDate = formatDateInput(soon);
  const soonTime =
    String(soon.getHours()).padStart(2, "0") +
    ":" +
    String(soon.getMinutes()).padStart(2, "0");

  const today = formatDateInput(now);
  const tomorrow = addDays(today, 1);
  const nextWeek = addDays(today, 5);
  const lastWeek = addDays(today, -6);
  const twoWeeksAgo = addDays(today, -12);

  providers = [
    {
      id: "prov-1",
      name: "Dr. Sarah Mitchell",
      specialty: "Primary Care",
      phone: "(555) 210-4488",
      location: "City Health Clinic, Room 204",
    },
    {
      id: "prov-2",
      name: "Dr. Kevin Patel",
      specialty: "Dentistry",
      phone: "(555) 390-1122",
      location: "Bright Smile Dental",
    },
    {
      id: "prov-3",
      name: "Dr. Elena Gomez",
      specialty: "Physiotherapy",
      phone: "(555) 480-7731",
      location: "ActiveCare Rehab Center",
    },
  ];

  appointments = [
    {
      id: "appt-1",
      title: "Routine Blood Pressure Check",
      providerId: "prov-1",
      date: soonDate,
      time: soonTime,
      reminderMinutes: 120,
      recurring: "Monthly",
      status: "Confirmed",
      notes: "Bring home blood pressure log.",
      cancelNote: "",
    },
    {
      id: "appt-2",
      title: "Physiotherapy Session - Shoulder",
      providerId: "prov-3",
      date: tomorrow,
      time: "10:30",
      reminderMinutes: 1440,
      recurring: "Weekly",
      status: "Pending",
      notes: "Wear comfortable athletic clothes.",
      cancelNote: "",
    },
    {
      id: "appt-3",
      title: "Dental Cleaning & X-Ray",
      providerId: "prov-2",
      date: nextWeek,
      time: "14:00",
      reminderMinutes: 1440,
      recurring: "Quarterly",
      status: "Confirmed",
      notes: "Arrive 10 minutes early for insurance form.",
      cancelNote: "",
    },
    {
      id: "appt-4",
      title: "Annual Wellness Consultation",
      providerId: "prov-1",
      date: lastWeek,
      time: "09:15",
      reminderMinutes: 60,
      recurring: "None",
      status: "Completed",
      notes: "Vitamin D test ordered.",
      cancelNote: "",
    },
    {
      id: "appt-5",
      title: "Follow-up Bite Alignment",
      providerId: "prov-2",
      date: twoWeeksAgo,
      time: "16:00",
      reminderMinutes: 120,
      recurring: "None",
      status: "Cancelled",
      notes: "",
      cancelNote: "Rescheduled due to university exam conflict.",
    },
  ];

  saveData();
}

function loadData() {
  const savedAppts = localStorage.getItem(STORAGE_APPTS);
  const savedProviders = localStorage.getItem(STORAGE_PROVIDERS);

  if (savedAppts && savedProviders) {
    appointments = JSON.parse(savedAppts);
    providers = JSON.parse(savedProviders);
  } else {
    createSampleData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_APPTS, JSON.stringify(appointments));
  localStorage.setItem(STORAGE_PROVIDERS, JSON.stringify(providers));
}

// ---------- Reminder Logic ----------

function isReminderDue(appt) {
  if (appt.status === "Completed" || appt.status === "Cancelled") return false;
  const reminderMins = Number(appt.reminderMinutes);
  if (!reminderMins) return false;

  const now = new Date();
  const apptTime = getDateTimeObj(appt.date, appt.time);
  const diffMins = (apptTime - now) / 60000;

  return diffMins > 0 && diffMins <= reminderMins;
}

function checkDueReminders() {
  const dueList = appointments.filter(isReminderDue);
  const banner = document.getElementById("reminderBanner");
  const msg = document.getElementById("reminderBannerMsg");

  if (dueList.length > 0) {
    dueList.sort((a, b) => getDateTimeObj(a.date, a.time) - getDateTimeObj(b.date, b.time));
    const next = dueList[0];
    const prov = getProviderById(next.providerId);
    const provName = prov ? prov.name : "Provider";
    msg.textContent = `${next.title} with ${provName} on ${formatReadableDate(next.date)} at ${formatReadableTime(next.time)} (${next.status}).`;
    banner.classList.remove("hidden");

    // Fire browser notification once per appointment in this session if permitted
    if ("Notification" in window && Notification.permission === "granted") {
      dueList.forEach((appt) => {
        if (!alertedIds.has(appt.id)) {
          alertedIds.add(appt.id);
          const p = getProviderById(appt.providerId);
          new Notification("Upcoming Health Appointment", {
            body: `${appt.title} with ${p ? p.name : "Provider"} at ${formatReadableTime(appt.time)}`,
          });
        }
      });
    }
  } else {
    banner.classList.add("hidden");
  }
}

function requestNotificationPermission() {
  const btn = document.getElementById("notifyBtn");
  if (!("Notification" in window)) {
    alert("Browser notifications are not supported in this browser. In-page reminder banners will still appear.");
    return;
  }

  Notification.requestPermission().then((permission) => {
    updateNotifyButton();
    if (permission === "granted") {
      new Notification("CareTrack Alerts Enabled", {
        body: "You will receive reminders before your scheduled appointments.",
      });
    }
  });
}

function updateNotifyButton() {
  const btn = document.getElementById("notifyBtn");
  if (!("Notification" in window)) {
    btn.textContent = "In-App Alerts Only";
    return;
  }
  if (Notification.permission === "granted") {
    btn.textContent = "Alerts Enabled";
  } else if (Notification.permission === "denied") {
    btn.textContent = "Alerts Blocked";
  } else {
    btn.textContent = "Enable Alerts";
  }
}

// ---------- Rendering ----------

function isPastAppointment(appt) {
  if (appt.status === "Completed" || appt.status === "Cancelled") return true;
  const now = new Date();
  const apptDt = getDateTimeObj(appt.date, appt.time);
  return apptDt < now;
}

function renderSummary() {
  const upcoming = appointments.filter(
    (a) => !isPastAppointment(a) && (a.status === "Pending" || a.status === "Confirmed")
  );
  const pending = upcoming.filter((a) => a.status === "Pending");
  const history = appointments.filter((a) => isPastAppointment(a));

  document.getElementById("statUpcoming").textContent = upcoming.length;
  document.getElementById("statPending").textContent = pending.length;
  document.getElementById("statProviders").textContent = providers.length;
  document.getElementById("statHistory").textContent = history.length;
}

function populateProviderDropdowns() {
  const selects = ["filterProvider", "historyFilterProvider", "apptProvider"];
  selects.forEach((selectId) => {
    const el = document.getElementById(selectId);
    const prevValue = el.value;
    el.innerHTML = "";

    if (selectId !== "apptProvider") {
      const optAll = document.createElement("option");
      optAll.value = "all";
      optAll.textContent = "All Providers";
      el.appendChild(optAll);
    }

    providers.forEach((prov) => {
      const opt = document.createElement("option");
      opt.value = prov.id;
      opt.textContent = `${prov.name} (${prov.specialty})`;
      el.appendChild(opt);
    });

    if (prevValue && [...el.options].some((o) => o.value === prevValue)) {
      el.value = prevValue;
    }
  });
}

function createAppointmentCard(appt, isHistoryView = false) {
  const prov = getProviderById(appt.providerId);
  const provText = prov ? `${prov.name} • ${prov.specialty}` : "Unknown Provider";
  const dueBadge = !isHistoryView && isReminderDue(appt)
    ? `<span class="badge badge-due">Reminder Due</span>`
    : "";
  const repeatBadge = appt.recurring !== "None"
    ? `<span class="badge badge-repeat">${escapeHtml(appt.recurring)}</span>`
    : "";

  const displayStatus =
    isHistoryView && appt.status !== "Completed" && appt.status !== "Cancelled"
      ? "Past Unconfirmed"
      : appt.status;

  let actionsHtml = "";
  if (!isHistoryView) {
    actionsHtml = `
      <div class="appt-actions">
        ${
          appt.status === "Pending"
            ? `<button class="btn btn-small btn-primary" onclick="confirmAppointment('${appt.id}')">Confirm</button>`
            : ""
        }
        <button class="btn btn-small btn-outline" onclick="completeAppointment('${appt.id}')">Complete</button>
        <button class="btn btn-small btn-outline" onclick="openEditModal('${appt.id}')">Edit</button>
        <button class="btn btn-small btn-danger" onclick="openCancelModal('${appt.id}')">Cancel</button>
      </div>
    `;
  } else {
    actionsHtml = `
      <div class="appt-actions">
        <button class="btn btn-small btn-outline" onclick="deleteAppointment('${appt.id}')">Delete</button>
      </div>
    `;
  }

  return `
    <article class="appt-card status-${escapeHtml(appt.status)}">
      <div class="appt-main">
        <div class="appt-top">
          <span class="appt-title">${escapeHtml(appt.title)}</span>
          <span class="badge badge-${escapeHtml(appt.status)}">${escapeHtml(displayStatus)}</span>
          ${repeatBadge}
          ${dueBadge}
        </div>
        <div class="appt-meta">
          <span><strong>Provider:</strong> ${escapeHtml(provText)}</span>
          <span><strong>Date:</strong> ${escapeHtml(formatReadableDate(appt.date))} at ${escapeHtml(formatReadableTime(appt.time))}</span>
          <span><strong>Reminder:</strong> ${escapeHtml(formatReminderLabel(appt.reminderMinutes))}</span>
          ${prov && prov.location ? `<span><strong>Location:</strong> ${escapeHtml(prov.location)}</span>` : ""}
        </div>
        ${appt.notes ? `<div class="appt-note"><strong>Notes:</strong> ${escapeHtml(appt.notes)}</div>` : ""}
        ${
          appt.status === "Cancelled" && appt.cancelNote
            ? `<div class="appt-cancel-note"><strong>Cancellation Note:</strong> ${escapeHtml(appt.cancelNote)}</div>`
            : ""
        }
      </div>
      ${actionsHtml}
    </article>
  `;
}

function renderAppointments() {
  const container = document.getElementById("appointmentsList");
  const search = document.getElementById("searchInput").value.trim().toLowerCase();
  const provFilter = document.getElementById("filterProvider").value;
  const statusFilter = document.getElementById("filterStatus").value;

  const list = appointments
    .filter((a) => !isPastAppointment(a))
    .filter((a) => {
      if (provFilter !== "all" && a.providerId !== provFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (search) {
        const prov = getProviderById(a.providerId);
        const hay = `${a.title} ${a.notes} ${prov ? prov.name + " " + prov.specialty : ""}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => getDateTimeObj(a.date, a.time) - getDateTimeObj(b.date, b.time));

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">No upcoming appointments match your filters. Click "+ New Appointment" to schedule one.</div>`;
    return;
  }

  container.innerHTML = list.map((a) => createAppointmentCard(a, false)).join("");
}

function renderHistory() {
  const container = document.getElementById("historyList");
  const statusFilter = document.getElementById("historyFilterStatus").value;
  const provFilter = document.getElementById("historyFilterProvider").value;

  const list = appointments
    .filter((a) => isPastAppointment(a))
    .filter((a) => {
      if (provFilter !== "all" && a.providerId !== provFilter) return false;
      if (statusFilter === "Completed") return a.status === "Completed";
      if (statusFilter === "Cancelled") return a.status === "Cancelled";
      if (statusFilter === "Missed") return a.status !== "Completed" && a.status !== "Cancelled";
      return true;
    })
    .sort((a, b) => getDateTimeObj(b.date, b.time) - getDateTimeObj(a.date, a.time));

  if (list.length === 0) {
    container.innerHTML = `<div class="empty-state">No past, completed, or cancelled appointments found.</div>`;
    return;
  }

  container.innerHTML = list.map((a) => createAppointmentCard(a, true)).join("");
}

function renderProviders() {
  const container = document.getElementById("providersList");
  if (providers.length === 0) {
    container.innerHTML = `<div class="empty-state">No providers added yet. Use the form above to add a doctor or clinic.</div>`;
    return;
  }

  container.innerHTML = providers
    .map((p) => {
      const count = appointments.filter((a) => a.providerId === p.id && !isPastAppointment(a)).length;
      return `
        <div class="provider-card">
          <h4>${escapeHtml(p.name)}</h4>
          <div class="provider-detail"><strong>Specialty:</strong> ${escapeHtml(p.specialty)}</div>
          <div class="provider-detail"><strong>Phone:</strong> ${escapeHtml(p.phone || "Not listed")}</div>
          <div class="provider-detail"><strong>Location:</strong> ${escapeHtml(p.location || "Not listed")}</div>
          <div class="provider-card-footer">
            <span class="badge badge-repeat">${count} upcoming</span>
            <button class="btn btn-small btn-outline" onclick="deleteProvider('${p.id}')">Remove</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCalendar() {
  const monthLabel = document.getElementById("calendarMonthLabel");
  const grid = document.getElementById("calendarGrid");

  const firstDay = new Date(currentYear, currentMonth, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const todayStr = formatDateInput(new Date());

  monthLabel.textContent = firstDay.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  let cellsHtml = "";

  for (let i = 0; i < startWeekday; i++) {
    cellsHtml += `<div class="cal-day empty"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayAppts = appointments
      .filter((a) => a.date === dateStr)
      .sort((a, b) => a.time.localeCompare(b.time));

    const classes = ["cal-day"];
    if (dateStr === todayStr) classes.push("today");
    if (dateStr === selectedCalendarDate) classes.push("selected");

    const pills = dayAppts
      .slice(0, 2)
      .map(
        (a) =>
          `<div class="cal-pill ${a.status === "Cancelled" ? "cancelled" : ""}" title="${escapeHtml(a.title)}">${escapeHtml(a.time)} ${escapeHtml(a.title)}</div>`
      )
      .join("");

    const extra = dayAppts.length > 2 ? `<div class="cal-pill">+${dayAppts.length - 2} more</div>` : "";

    cellsHtml += `
      <div class="${classes.join(" ")}" onclick="selectCalendarDate('${dateStr}')">
        <div class="cal-date-num">${day}</div>
        ${pills}
        ${extra}
      </div>
    `;
  }

  grid.innerHTML = cellsHtml;
  renderSelectedDateList();
}

function renderSelectedDateList() {
  const heading = document.getElementById("selectedDateHeading");
  const listEl = document.getElementById("selectedDateList");

  heading.textContent = `Appointments on ${formatReadableDate(selectedCalendarDate)}`;
  const dayAppts = appointments
    .filter((a) => a.date === selectedCalendarDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  if (dayAppts.length === 0) {
    listEl.innerHTML = `<div class="empty-state">No appointments scheduled for this date.</div>`;
    return;
  }

  listEl.innerHTML = dayAppts
    .map((a) => createAppointmentCard(a, isPastAppointment(a)))
    .join("");
}

function selectCalendarDate(dateStr) {
  selectedCalendarDate = dateStr;
  renderCalendar();
}

function renderAll() {
  populateProviderDropdowns();
  renderSummary();
  renderAppointments();
  renderCalendar();
  renderProviders();
  renderHistory();
  checkDueReminders();
}

// ---------- Appointment & Provider Actions ----------

function openAddModal() {
  if (providers.length === 0) {
    alert("Please add at least one provider in the Providers tab first.");
    return;
  }
  document.getElementById("modalTitle").textContent = "New Appointment";
  document.getElementById("appointmentForm").reset();
  document.getElementById("apptId").value = "";
  document.getElementById("apptDate").value = formatDateInput(new Date());
  document.getElementById("apptTime").value = "09:00";
  document.getElementById("apptReminder").value = "60";
  document.getElementById("apptRecurring").value = "None";
  document.getElementById("appointmentModal").classList.remove("hidden");
}

function openEditModal(id) {
  const appt = appointments.find((a) => a.id === id);
  if (!appt) return;

  document.getElementById("modalTitle").textContent = "Edit Appointment";
  document.getElementById("apptId").value = appt.id;
  document.getElementById("apptTitle").value = appt.title;
  document.getElementById("apptProvider").value = appt.providerId;
  document.getElementById("apptStatus").value = appt.status === "Pending" ? "Pending" : "Confirmed";
  document.getElementById("apptDate").value = appt.date;
  document.getElementById("apptTime").value = appt.time;
  document.getElementById("apptReminder").value = String(appt.reminderMinutes);
  document.getElementById("apptRecurring").value = appt.recurring;
  document.getElementById("apptNotes").value = appt.notes || "";
  document.getElementById("appointmentModal").classList.remove("hidden");
}

function closeAppointmentModal() {
  document.getElementById("appointmentModal").classList.add("hidden");
}

function confirmAppointment(id) {
  const appt = appointments.find((a) => a.id === id);
  if (!appt) return;
  appt.status = "Confirmed";
  saveData();
  renderAll();
}

function completeAppointment(id) {
  const appt = appointments.find((a) => a.id === id);
  if (!appt) return;
  appt.status = "Completed";

  // Automatically schedule the next appointment if recurring is enabled
  const nextDate = getNextRecurringDate(appt.date, appt.recurring);
  if (nextDate) {
    appointments.push({
      id: "appt-" + Date.now(),
      title: appt.title,
      providerId: appt.providerId,
      date: nextDate,
      time: appt.time,
      reminderMinutes: appt.reminderMinutes,
      recurring: appt.recurring,
      status: "Pending",
      notes: appt.notes,
      cancelNote: "",
    });
  }

  saveData();
  renderAll();
}

function openCancelModal(id) {
  document.getElementById("cancelApptId").value = id;
  document.getElementById("cancelNoteInput").value = "";
  document.getElementById("cancelModal").classList.remove("hidden");
}

function closeCancelModal() {
  document.getElementById("cancelModal").classList.add("hidden");
}

function deleteAppointment(id) {
  appointments = appointments.filter((a) => a.id !== id);
  saveData();
  renderAll();
}

function deleteProvider(id) {
  const inUse = appointments.some((a) => a.providerId === id && !isPastAppointment(a));
  if (inUse) {
    alert("This provider still has upcoming appointments. Cancel or complete them first.");
    return;
  }
  providers = providers.filter((p) => p.id !== id);
  saveData();
  renderAll();
}

// ---------- Event Listeners ----------

document.addEventListener("DOMContentLoaded", () => {
  loadData();
  updateNotifyButton();
  renderAll();

  // Check reminders every 30 seconds
  setInterval(checkDueReminders, 30000);

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // Modals & Buttons
  document.getElementById("openAddModalBtn").addEventListener("click", openAddModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeAppointmentModal);
  document.getElementById("cancelFormBtn").addEventListener("click", closeAppointmentModal);

  document.getElementById("closeCancelModalBtn").addEventListener("click", closeCancelModal);
  document.getElementById("abortCancelBtn").addEventListener("click", closeCancelModal);

  document.getElementById("notifyBtn").addEventListener("click", requestNotificationPermission);
  document.getElementById("dismissBannerBtn").addEventListener("click", () => {
    document.getElementById("reminderBanner").classList.add("hidden");
  });

  // Save Appointment Form
  document.getElementById("appointmentForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("apptId").value;
    const data = {
      title: document.getElementById("apptTitle").value.trim(),
      providerId: document.getElementById("apptProvider").value,
      status: document.getElementById("apptStatus").value,
      date: document.getElementById("apptDate").value,
      time: document.getElementById("apptTime").value,
      reminderMinutes: Number(document.getElementById("apptReminder").value),
      recurring: document.getElementById("apptRecurring").value,
      notes: document.getElementById("apptNotes").value.trim(),
      cancelNote: "",
    };

    if (id) {
      const index = appointments.findIndex((a) => a.id === id);
      if (index !== -1) {
        appointments[index] = { ...appointments[index], ...data };
      }
    } else {
      appointments.push({ id: "appt-" + Date.now(), ...data });
    }

    saveData();
    closeAppointmentModal();
    renderAll();
  });

  // Save Cancellation Note Form
  document.getElementById("cancelForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const id = document.getElementById("cancelApptId").value;
    const note = document.getElementById("cancelNoteInput").value.trim();
    const appt = appointments.find((a) => a.id === id);
    if (appt) {
      appt.status = "Cancelled";
      appt.cancelNote = note;
      saveData();
      renderAll();
    }
    closeCancelModal();
  });

  // Add Provider Form
  document.getElementById("providerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("provName").value.trim();
    const specialty = document.getElementById("provSpecialty").value.trim();
    const phone = document.getElementById("provPhone").value.trim();
    const location = document.getElementById("provLocation").value.trim();

    if (!name || !specialty) return;

    providers.push({
      id: "prov-" + Date.now(),
      name,
      specialty,
      phone,
      location,
    });

    e.target.reset();
    saveData();
    renderAll();
  });

  // Filters
  document.getElementById("searchInput").addEventListener("input", renderAppointments);
  document.getElementById("filterProvider").addEventListener("change", renderAppointments);
  document.getElementById("filterStatus").addEventListener("change", renderAppointments);

  document.getElementById("historyFilterStatus").addEventListener("change", renderHistory);
  document.getElementById("historyFilterProvider").addEventListener("change", renderHistory);

  // Calendar Navigation
  document.getElementById("prevMonthBtn").addEventListener("click", () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar();
  });

  document.getElementById("nextMonthBtn").addEventListener("click", () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar();
  });

  document.getElementById("todayBtn").addEventListener("click", () => {
    const now = new Date();
    currentMonth = now.getMonth();
    currentYear = now.getFullYear();
    selectedCalendarDate = formatDateInput(now);
    renderCalendar();
  });

  // Reset Sample Data
  document.getElementById("resetDemoBtn").addEventListener("click", () => {
    if (confirm("Reset all appointments and providers back to sample data?")) {
      createSampleData();
      renderAll();
    }
  });
});
