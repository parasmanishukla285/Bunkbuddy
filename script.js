
const STORAGE_KEY = "bunkbuddy_subjects_v1";

const subjectColors = [
  {
    bg: "#fff5d9",
    border: "#f1dfaa",
    accent: "#c99a25",
    text: "#68501b",
    muted: "#9b8654",
    track: "#f0e5c8",
    button: "#ffebaf"
  },
  {
    bg: "#eaf3ff",
    border: "#d1e3fa",
    accent: "#6595cc",
    text: "#355579",
    muted: "#7893b2",
    track: "#dce9f7",
    button: "#dcecff"
  },
  {
    bg: "#f8eafa",
    border: "#ebd5ed",
    accent: "#b17ab9",
    text: "#704978",
    muted: "#a17da5",
    track: "#efdeef",
    button: "#f0d9f2"
  },
  {
    bg: "#e8f5ed",
    border: "#cfe8d8",
    accent: "#69a77e",
    text: "#39684a",
    muted: "#7e9e88",
    track: "#d9ecdf",
    button: "#d8efdf"
  },
  {
    bg: "#ffede6",
    border: "#f6d8ca",
    accent: "#d48c6d",
    text: "#85513a",
    muted: "#ad826e",
    track: "#f4dfd5",
    button: "#ffe0d2"
  },
  {
    bg: "#e9f3f3",
    border: "#d0e5e4",
    accent: "#65a3a0",
    text: "#376c69",
    muted: "#7e9e9c",
    track: "#d9eae9",
    button: "#d6eeec"
  },
  {
    bg: "#fcecf0",
    border: "#f2d5de",
    accent: "#ce8198",
    text: "#82475a",
    muted: "#ad8090",
    track: "#f3dfe5",
    button: "#f8dce5"
  },
  {
    bg: "#eeeafa",
    border: "#ded8f1",
    accent: "#8e80c5",
    text: "#554b83",
    muted: "#8d84ae",
    track: "#e2ddf2",
    button: "#e1dcf7"
  }
];

let subjects = JSON.parse(
  localStorage.getItem(STORAGE_KEY) || "[]"
);

let calendarDate = new Date();

const $ = id => document.getElementById(id);

/* STORAGE */

function save() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(subjects)
  );
}

/* SUBJECT COLOURS */

function assignSubjectColors() {
  subjects.forEach((subject, index) => {
    if (
      typeof subject.colorIndex !== "number" ||
      subject.colorIndex < 0
    ) {
      subject.colorIndex = index % subjectColors.length;
    }
  });

  save();
}

function getSubjectColor(subject) {
  const index = subject.colorIndex % subjectColors.length;
  return subjectColors[index];
}

/* ATTENDANCE CALCULATIONS */

function percent(subject) {
  return subject.held
    ? Math.round((subject.attended / subject.held) * 100)
    : 0;
}

function safeBunks(subject) {
  if (!subject.held) return 0;

  const target = subject.target / 100;

  return Math.max(
    0,
    Math.floor(
      (subject.attended - target * subject.held) /
      target + 1e-9
    )
  );
}

/* TOAST */

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

/* HTML SAFETY */

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

/* MAIN RENDER */

function render() {
  const held = subjects.reduce(
    (total, subject) => total + subject.held,
    0
  );

  const attended = subjects.reduce(
    (total, subject) => total + subject.attended,
    0
  );

  const absent = held - attended;

  const overall = held
    ? Math.round((attended / held) * 100)
    : 0;

  $("totalClasses").textContent = held;
  $("presentClasses").textContent = attended;
  $("absentClasses").textContent = absent;

  $("overallPercent").textContent = overall + "%";

  $("overallRing").style.background =
    `conic-gradient(#d7a72f ${overall * 3.6}deg, #ffffffa8 0deg)`;

  const totalSafeBunks = subjects.reduce(
    (total, subject) => total + safeBunks(subject),
    0
  );

  $("safeBunks").textContent = totalSafeBunks;

  renderSubjects();
  updateForecast(overall);
  renderCalendar();
}

/* SUBJECT LIST */

function renderSubjects() {
  const list = $("subjectList");

  if (!subjects.length) {
    list.innerHTML = `
      <div class="empty-state">
        No subjects yet. Add your first subject to get started.
      </div>
    `;
    return;
  }

  list.innerHTML = subjects.map(subject => {
    const p = percent(subject);
    const safe = safeBunks(subject);
    const color = getSubjectColor(subject);

    const colorStyle = `
      --subject-bg: ${color.bg};
      --subject-border: ${color.border};
      --subject-accent: ${color.accent};
      --subject-text: ${color.text};
      --subject-muted: ${color.muted};
      --subject-track: ${color.track};
      --subject-button: ${color.button};
    `;

    return `
      <div class="subject-row" style="${colorStyle}">

        <div>
          <div class="subject-title">
            ${escapeHtml(subject.name)}
          </div>

          <div class="subject-meta">
            ${subject.attended} attended ·
            ${subject.held} held ·
            ${safe} safe bunk${safe === 1 ? "" : "s"}
          </div>
        </div>

        <div class="subject-percent">
          ${p}%
        </div>

        <div class="progress-track">
          <div
            class="progress-fill"
            style="width: ${p}%"
          ></div>
        </div>

        <div class="subject-actions">

          <button
            class="small-action"
            data-action="present"
            data-id="${subject.id}"
          >
            + Present
          </button>

          <button
            class="small-action"
            data-action="absent"
            data-id="${subject.id}"
          >
            + Absent
          </button>

          <button
            class="small-action danger"
            data-action="delete"
            data-id="${subject.id}"
          >
            Delete
          </button>

        </div>

      </div>
    `;
  }).join("");
}

/* FORECAST */

function updateForecast(overall) {
  if (!subjects.length) {
    $("forecastTitle").textContent =
      "Your schedule is a blank canvas.";

    $("forecastText").textContent =
      "Add subjects and attendance to see how many classes you can safely miss.";

    return;
  }

  const low = subjects.filter(
    subject => percent(subject) < subject.target
  );

  if (low.length) {
    $("forecastTitle").textContent =
      `${low.length} subject${low.length > 1 ? "s need" : " needs"} attention.`;

    $("forecastText").textContent =
      `Prioritise ${low.map(s => s.name).join(", ")}. ` +
      "These subjects are below your attendance target.";

  } else {
    const totalSafe = subjects.reduce(
      (total, subject) => total + safeBunks(subject),
      0
    );

    $("forecastTitle").textContent =
      "You're on a good track!";

    $("forecastText").textContent =
      `Your overall attendance is ${overall}%. ` +
      `You have ${totalSafe} safe bunk(s) across your subjects.`;
  }
}

/* SUBJECT ACTIONS */

$("subjectList").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const subject = subjects.find(
    item => item.id === button.dataset.id
  );

  if (!subject) return;

  const action = button.dataset.action;

  if (action === "present") {
    subject.held++;
    subject.attended++;

    showToast("Present marked successfully.");
  }

  if (action === "absent") {
    subject.held++;

    showToast("Absence added.");
  }

  if (action === "delete") {
    const confirmed = confirm(
      `Delete ${subject.name}? This cannot be undone.`
    );

    if (!confirmed) return;

    subjects = subjects.filter(
      item => item.id !== subject.id
    );

    showToast("Subject deleted.");
  }

  save();
  render();
});

/* MODAL */

function openModal() {
  $("subjectModal").classList.add("show");
  $("subjectName").focus();
}

function closeModal() {
  $("subjectModal").classList.remove("show");
  $("subjectForm").reset();
  $("formError").textContent = "";
}

$("addSubjectBtn").addEventListener("click", openModal);

$("closeModal").addEventListener("click", closeModal);

$("subjectModal").addEventListener("click", event => {
  if (event.target === $("subjectModal")) {
    closeModal();
  }
});

/* ADD SUBJECT */

$("subjectForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("subjectName").value.trim();

  const held = Number($("classesHeld").value);
  const attended = Number($("classesAttended").value);
  const target = Number($("targetPercent").value);

  if (!name) {
    $("formError").textContent =
      "Please enter a subject name.";
    return;
  }

  if (
    !Number.isInteger(held) ||
    !Number.isInteger(attended) ||
    held < 0 ||
    attended < 0 ||
    attended > held
  ) {
    $("formError").textContent =
      "Attended classes must be between 0 and classes held.";
    return;
  }

  if (
    !Number.isFinite(target) ||
    target < 1 ||
    target > 100
  ) {
    $("formError").textContent =
      "Target must be between 1 and 100.";
    return;
  }

  const nextColorIndex = subjects.length
    ? (Math.max(...subjects.map(s => s.colorIndex ?? 0)) + 1)
      % subjectColors.length
    : 0;

  subjects.push({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()),

    name,
    held,
    attended,
    target,
    colorIndex: nextColorIndex
  });

  save();
  render();
  closeModal();

  showToast("Subject added successfully.");
});

/* VIEW ALL */

$("viewAllBtn").addEventListener("click", () => {
  $("subjects").scrollIntoView({
    behavior: "smooth"
  });
});

/* CALENDAR */

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  $("monthLabel").textContent =
    calendarDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });

  const grid = $("calendarGrid");

  const names = [
    "SUN", "MON", "TUE",
    "WED", "THU", "FRI", "SAT"
  ];

  grid.innerHTML = names.map(name => `
    <div class="day-name">${name}</div>
  `).join("");

  const firstDay = new Date(year, month, 1).getDay();

  const daysInMonth =
    new Date(year, month + 1, 0).getDate();

  const today = new Date();

  for (let i = 0; i < firstDay; i++) {
    grid.innerHTML += `
      <div class="calendar-day muted"></div>
    `;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const isToday =
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear();

    grid.innerHTML += `
      <div class="calendar-day ${isToday ? "today" : ""}">
        ${day}
      </div>
    `;
  }
}

$("prevMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() - 1);
  renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
  calendarDate.setMonth(calendarDate.getMonth() + 1);
  renderCalendar();
});

/* INITIALIZE */

assignSubjectColors();
render();
