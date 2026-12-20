const $ = (selector) => document.querySelector(selector);
const root = $("#view-root");
const dialog = $("#app-dialog");
const dialogContent = $("#dialog-content");
const STORAGE_KEY = "peak-fitness-state-v1";

const defaultState = {
  steps: 8642,
  calories: 620,
  activeMinutes: 48,
  completedWorkouts: 0,
  workoutLog: [],
  settings: { reminders: true, weekly: true, dark: false }
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      ...defaultState,
      ...saved,
      settings: { ...defaultState.settings, ...saved.settings },
      workoutLog: Array.isArray(saved.workoutLog) ? saved.workoutLog : []
    };
  } catch (error) {
    console.error("Could not load saved fitness data:", error);
    return { ...defaultState, settings: { ...defaultState.settings }, workoutLog: [] };
  }
}

let state = loadState();
let activeSession = null;
let sessionInterval = null;
let currentView = "today";

const workoutPlans = {
  strength: {
    title: "Full body strength",
    category: "Strength",
    duration: "45 min",
    image: "assets/strength.jpg",
    exercises: [
      ["Bodyweight squats", "Stand with feet shoulder-width apart. Sit your hips back, then stand tall.", 30],
      ["Incline push-ups", "Place hands on a stable bench or wall. Lower your chest and press away.", 30],
      ["Reverse lunges", "Step one foot back, lower gently, then return to standing. Alternate sides.", 30],
      ["Standing shoulder press", "Press your hands overhead, then lower slowly with control.", 30]
    ]
  },
  cardio: {
    title: "HIIT conditioning",
    category: "Cardio",
    duration: "32 min",
    image: "assets/cardio.jpg",
    exercises: [
      ["March in place", "Move at a brisk, comfortable pace and swing your arms.", 30],
      ["Step jacks", "Step one foot out at a time while reaching your arms overhead.", 30],
      ["Mountain climbers", "From a strong standing or incline position, alternate knee drives.", 30],
      ["Recovery walk", "Walk slowly, breathe steadily, and let your heart rate come down.", 30]
    ]
  },
  mobility: {
    title: "Reset & recover",
    category: "Mobility",
    duration: "20 min",
    image: "assets/mobility.jpg",
    exercises: [
      ["Cat-cow stretch", "On hands and knees, gently round and extend your back with your breath.", 30],
      ["Hip flexor stretch", "Take a comfortable split stance and gently shift your hips forward.", 30],
      ["Standing side reach", "Reach one arm overhead and lean gently to the opposite side.", 30],
      ["Easy forward fold", "Soften your knees and fold only as far as feels comfortable.", 30]
    ]
  }
};

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save fitness data:", error);
    toast("Could not save changes on this device");
  }
}

function todayView() {
  const goalPercent = Math.min(100, Math.round((state.steps / 10000) * 100));
  return `<section class="grid">
    <div>
      <article class="hero">
        <div class="hero-copy">
          <span class="eyebrow">TODAY'S FOCUS</span>
          <h2>Full Body<br>Strength</h2>
          <p class="hero-description">Build strength, one session at a time.</p>
          <button class="primary-button" data-start="strength">Start workout&nbsp; →</button>
        </div>
        <div class="hero-art"><img src="assets/gym.jpg" alt="Bright modern gym with strength training equipment"></div>
      </article>
      <div class="metrics">
        <button class="card metric metric-action" data-action="steps"><span class="metric-label">Steps · tap to log</span><span class="metric-value">${state.steps.toLocaleString()} <small>/10k</small></span></button>
        <article class="card metric"><span class="metric-label">Calories</span><span class="metric-value">${state.calories.toLocaleString()} <small>kcal</small></span></article>
        <article class="card metric"><span class="metric-label">Active time</span><span class="metric-value">${state.activeMinutes} <small>min</small></span></article>
      </div>
    </div>
    <aside class="card ring-card">
      <div class="section-heading"><h3>Daily goal</h3><button class="text-button" data-action="goal">Details</button></div>
      <div class="activity-ring" style="--progress:${goalPercent}%"><div class="ring-center"><strong>${goalPercent}%</strong><span>STEP GOAL</span></div></div>
      <div class="ring-stats"><div><strong>${(state.steps / 1000).toFixed(1)}k</strong><span>STEPS</span></div><div><strong>${state.calories}</strong><span>KCAL</span></div><div><strong>${state.activeMinutes}m</strong><span>ACTIVE</span></div></div>
      <p class="goal-hint">${Math.max(0, 10000 - state.steps).toLocaleString()} steps to your goal</p>
    </aside>
  </section>
  <section class="bottom-grid">
    <article class="card schedule">
      <div class="section-heading"><h3>Suggested for you</h3><button class="text-button" data-go="workouts">All workouts</button></div>
      <button class="workout-row workout-row-button" data-start="strength"><span class="workout-icon">↗</span><span class="workout-copy"><strong>Upper body strength</strong><span>45 min · 4 guided moves</span></span><span class="next-tag">START</span></button>
      <button class="workout-row workout-row-button" data-start="mobility"><span class="workout-icon">≈</span><span class="workout-copy"><strong>Morning mobility</strong><span>20 min · 4 gentle stretches</span></span><span class="next-tag">START</span></button>
    </article>
    <article class="card week-card">
      <div class="section-heading"><h3>Workout minutes</h3><button class="text-button" data-go="progress">History</button></div>
      <div class="chart">${weeklyMinutes().map((minutes, index) => `<div class="chart-bar ${index === 6 ? "active" : ""}"><i style="height:${Math.max(5, Math.min(100, minutes * 4))}%"></i><span>${dayLabel(index)}</span></div>`).join("")}</div>
    </article>
  </section>`;
}

function dayLabel(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - (6 - daysAgo));
  return new Intl.DateTimeFormat("en-US", { weekday: "narrow" }).format(date);
}

function weeklyMinutes() {
  const daily = Array(7).fill(0);
  const now = new Date();
  state.workoutLog.forEach((entry) => {
    const date = new Date(entry.date);
    const daysAgo = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000);
    if (daysAgo >= 0 && daysAgo < 7) daily[6 - daysAgo] += entry.minutes;
  });
  return daily;
}

function workoutsView() {
  return `<section class="page-grid">${Object.entries(workoutPlans).map(([id, plan]) => `
    <article class="card workout-card">
      <div class="workout-cover"><img src="${plan.image}" alt="${plan.category} training" loading="lazy"></div>
      <div class="workout-details">
        <span class="eyebrow">${plan.category}</span><h3>${plan.title}</h3>
        <p>${plan.duration} · ${plan.exercises.length} guided moves</p>
        <button class="primary-button" data-start="${id}">Start workout</button>
      </div>
    </article>`).join("")}</section>`;
}

function progressView() {
  const minutes = weeklyMinutes();
  const maxMinutes = Math.max(15, ...minutes);
  return `<section class="progress-layout">
    <article class="card progress-card">
      <div class="section-heading"><h3>Your activity</h3><span class="eyebrow">LAST 7 DAYS</span></div>
      <p class="progress-summary">${minutes.reduce((sum, item) => sum + item, 0)} workout minutes this week</p>
      <div class="chart large-chart">${minutes.map((value, index) => `<div class="chart-bar ${index === 6 ? "active" : ""}"><i style="height:${Math.max(4, value / maxMinutes * 100)}%"></i><span>${dayLabel(index)}</span></div>`).join("")}</div>
    </article>
    <aside class="card progress-card">
      <div class="section-heading"><h3>Lifetime activity</h3></div>
      <div class="stat-list">
        <article class="card metric"><span class="metric-label">Workouts completed</span><span class="metric-value">${state.completedWorkouts}</span></article>
        <article class="card metric"><span class="metric-label">Active minutes today</span><span class="metric-value">${state.activeMinutes} <small>min</small></span></article>
        <article class="card metric"><span class="metric-label">Calories today</span><span class="metric-value">${state.calories} <small>kcal</small></span></article>
      </div>
      ${state.workoutLog.length ? `<h3 class="history-heading">Recent workouts</h3><ul class="history-list">${state.workoutLog.slice(0, 5).map((item) => `<li><span>${escapeHtml(item.title)}</span><small>${item.minutes} min · ${new Date(item.date).toLocaleDateString()}</small></li>`).join("")}</ul>` : `<p class="empty-note">Finish a workout and your activity will show up here.</p>`}
    </aside>
  </section>`;
}

function profileView() {
  const setting = (key, label) => `<div class="settings-row"><span>${label}</span><button class="toggle ${state.settings[key] ? "on" : ""}" data-setting="${key}" aria-label="${label}" aria-pressed="${state.settings[key]}"><i></i></button></div>`;
  return `<article class="card profile-card">
    <div class="profile-head"><button class="avatar profile-avatar">A</button><div><h2 style="margin:0">Alex Morgan</h2><p>Your fitness journey, on this device</p></div></div>
    ${setting("reminders", "Activity reminders")}
    ${setting("weekly", "Weekly progress")}
    ${setting("dark", "Dark mode")}
    <p class="profile-note">Your workout history and preferences are saved privately in this browser.</p>
  </article>`;
}

const views = { today: todayView, workouts: workoutsView, progress: progressView, profile: profileView };
const titles = { today: "Good morning, Alex", workouts: "Choose a workout", progress: "Your progress", profile: "Profile" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("show"), 2400);
}

function openDialog(markup, focusSelector) {
  const wasOpen = dialog.open;
  dialogContent.innerHTML = markup;
  if (!wasOpen) {
    dialog.showModal();
    if (focusSelector) dialog.querySelector(focusSelector)?.focus();
  }
}

function closeDialog() {
  if (dialog.open) dialog.close();
  clearInterval(sessionInterval);
  sessionInterval = null;
  activeSession = null;
}

function startWorkout(id) {
  const plan = workoutPlans[id];
  if (!plan) return;
  activeSession = { id, exerciseIndex: 0, secondsLeft: plan.exercises[0][2], elapsed: 0, paused: true };
  renderSession();
}

function renderSession() {
  if (!activeSession) return;
  const plan = workoutPlans[activeSession.id];
  const [name, instructions] = plan.exercises[activeSession.exerciseIndex];
  const minutes = String(Math.floor(activeSession.secondsLeft / 60)).padStart(2, "0");
  const seconds = String(activeSession.secondsLeft % 60).padStart(2, "0");
  openDialog(`<div class="dialog-heading"><div><span class="eyebrow">${escapeHtml(plan.category)} · MOVE ${activeSession.exerciseIndex + 1} OF ${plan.exercises.length}</span><button class="dialog-close" data-action="close" aria-label="Close">×</button></div><h2 id="dialog-title">${escapeHtml(plan.title)}</h2></div>
    <img class="session-image" src="${plan.image}" alt="${escapeHtml(plan.category)} workout">
    <h3 class="exercise-title">${escapeHtml(name)}</h3><p class="exercise-instructions">${escapeHtml(instructions)}</p>
    <div class="session-clock" aria-live="polite">${minutes}:${seconds}</div>
    <div class="session-progress"><i style="width:${((activeSession.exerciseIndex + 1) / plan.exercises.length) * 100}%"></i></div>
    <div class="session-actions"><button class="secondary-button" data-action="pause">${activeSession.paused ? "Resume" : "Pause"}</button><button class="primary-button" data-action="next">${activeSession.exerciseIndex === plan.exercises.length - 1 ? "Finish workout" : "Next move →"}</button></div>
    <p class="session-footnote">Take a break whenever you need. Move at your own pace.</p>`, "[data-action=pause]");
}

function pauseSession() {
  if (!activeSession) return;
  activeSession.paused = !activeSession.paused;
  if (activeSession.paused) {
    clearInterval(sessionInterval);
    sessionInterval = null;
    renderSession();
    return;
  }
  sessionInterval = setInterval(() => {
    if (!activeSession || activeSession.paused) return;
    activeSession.elapsed += 1;
    activeSession.secondsLeft -= 1;
    if (activeSession.secondsLeft <= 0) {
      const plan = workoutPlans[activeSession.id];
      if (activeSession.exerciseIndex < plan.exercises.length - 1) {
        activeSession.exerciseIndex += 1;
        activeSession.secondsLeft = plan.exercises[activeSession.exerciseIndex][2];
      } else {
        finishWorkout();
        return;
      }
      renderSession();
      return;
    }
    const minutes = String(Math.floor(activeSession.secondsLeft / 60)).padStart(2, "0");
    const seconds = String(activeSession.secondsLeft % 60).padStart(2, "0");
    $(".session-clock").textContent = `${minutes}:${seconds}`;
  }, 1000);
  renderSession();
}

function nextExercise() {
  if (!activeSession) return;
  const plan = workoutPlans[activeSession.id];
  if (activeSession.exerciseIndex === plan.exercises.length - 1) {
    finishWorkout();
    return;
  }
  activeSession.exerciseIndex += 1;
  activeSession.secondsLeft = plan.exercises[activeSession.exerciseIndex][2];
  renderSession();
}

function finishWorkout() {
  if (!activeSession) return;
  clearInterval(sessionInterval);
  sessionInterval = null;
  const plan = workoutPlans[activeSession.id];
  const minutes = Math.max(1, Math.ceil(activeSession.elapsed / 60));
  state.completedWorkouts += 1;
  state.activeMinutes += minutes;
  state.calories += minutes * 7;
  state.workoutLog.unshift({ title: plan.title, minutes, date: new Date().toISOString() });
  state.workoutLog = state.workoutLog.slice(0, 100);
  saveState();
  activeSession = null;
  dialog.close();
  renderView();
  toast(`Workout complete! ${minutes} active minute${minutes === 1 ? "" : "s"} logged.`);
}

function showGoalDialog() {
  const percent = Math.min(100, Math.round(state.steps / 100));
  openDialog(`<div class="dialog-heading"><div><span class="eyebrow">DAILY ACTIVITY</span><button class="dialog-close" data-action="close" aria-label="Close">×</button></div><h2 id="dialog-title">Your step goal</h2></div>
    <p class="dialog-copy">You have logged <strong>${state.steps.toLocaleString()}</strong> of your 10,000-step daily goal (${percent}%).</p>
    <form id="steps-form" class="steps-form"><label for="steps-input">Add steps you have walked</label><div><input id="steps-input" name="steps" type="number" min="1" max="100000" required placeholder="e.g. 1200"><button class="primary-button">Log steps</button></div></form>
    <p class="session-footnote">Step count is entered manually; this demo does not connect to a phone or wearable.</p>`, "#steps-input");
}

function showNotifications() {
  const latest = state.workoutLog[0];
  openDialog(`<div class="dialog-heading"><div><span class="eyebrow">PEAK UPDATES</span><button class="dialog-close" data-action="close" aria-label="Close">×</button></div><h2 id="dialog-title">Your updates</h2></div>
    <div class="notification-item"><strong>${latest ? "Nice work showing up!" : "Welcome to Peak"}</strong><p>${latest ? `You completed ${escapeHtml(latest.title)}. Keep building your streak one session at a time.` : "Choose a workout that feels right for today. You can pause or stop whenever you need."}</p></div>
    <div class="notification-item"><strong>Today's reminder</strong><p>${state.steps >= 10000 ? "You reached your step goal. Great job!" : `A short walk can help you get closer to your ${"10,000"}-step goal.`}</p></div>`);
}

function renderView() {
  root.innerHTML = views[currentView]();
  $("#page-title").textContent = titles[currentView];
  document.querySelectorAll("[data-view]").forEach((button) => button.classList.toggle("active", button.dataset.view === currentView));
}

function navigate(view) {
  if (!views[view]) return;
  if (view !== currentView) history.pushState(null, "", `#${view}`);
  currentView = view;
  renderView();
}

root.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.go) navigate(button.dataset.go);
  if (button.dataset.start) startWorkout(button.dataset.start);
  if (button.dataset.action === "goal") showGoalDialog();
  if (button.dataset.action === "steps") showGoalDialog();
  if (button.dataset.setting) {
    const key = button.dataset.setting;
    state.settings[key] = !state.settings[key];
    saveState();
    if (key === "dark") document.documentElement.classList.toggle("dark-theme", state.settings.dark);
    renderView();
    toast(`${key === "dark" ? "Dark mode" : key === "weekly" ? "Weekly progress" : "Activity reminders"} ${state.settings[key] ? "on" : "off"}`);
  }
});

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  navigate("today");
});
window.addEventListener("popstate", () => {
  currentView = views[location.hash.slice(1)] ? location.hash.slice(1) : "today";
  renderView();
});
$("#notification-button").addEventListener("click", showNotifications);
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDialog();
  const button = event.target.closest("[data-action]");
  if (!button) return;
  if (button.dataset.action === "close") closeDialog();
  if (button.dataset.action === "pause") pauseSession();
  if (button.dataset.action === "next") nextExercise();
});
dialog.addEventListener("close", () => {
  clearInterval(sessionInterval);
  sessionInterval = null;
  activeSession = null;
});
dialogContent.addEventListener("submit", (event) => {
  if (event.target.id !== "steps-form") return;
  event.preventDefault();
  const amount = Number(new FormData(event.target).get("steps"));
  if (!Number.isInteger(amount) || amount < 1 || amount > 100000) {
    toast("Enter a step amount from 1 to 100,000");
    return;
  }
  state.steps += amount;
  saveState();
  closeDialog();
  renderView();
  toast(`${amount.toLocaleString()} steps logged`);
});

$("#today-label").textContent = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();
document.documentElement.classList.toggle("dark-theme", state.settings.dark);
currentView = views[location.hash.slice(1)] ? location.hash.slice(1) : "today";
renderView();
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch((error) => console.error("Offline support could not start:", error)));
