const firebaseConfig = {
  apiKey: "AIzaSyC2g8jh9YZ5CoNVhbr4vmV6A_c9DNnw1A",
  authDomain: "my-dailyroutine.firebaseapp.com",
  projectId: "my-dailyroutine",
  storageBucket: "my-dailyroutine.appspot.com",
  messagingSenderId: "538742689740",
  appId: "1:538742689740:web:4f2ddd392470171e0e1769",
  measurementId: "G-02F5JYV8FB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;

const SUBJECTS = [
  "Bangla 1st paper",
  "Bangla 2nd paper",
  "English 1st paper",
  "English 2nd paper",
  "ICT",
  "Chemistry 1st paper",
  "Chemistry 2nd paper",
  "Physics 1st paper",
  "Physics 2nd paper",
  "Higher Math 1st paper",
  "Higher Math 2nd paper",
  "Biology 1st paper",
  "Biology 2nd paper"
];
const EXERCISE_TYPES = [
  "Full body",
  "Push / Pull",
  "Cardio",
  "Core & Abs",
  "Stretching / Mobility"
];
const ROUTINE_TYPES = ["study", "exercise", "alarm"];
const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const JS_DAY_MAP = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BLOCKS = ["Morning", "Noon", "Afternoon", "Night"];

// THEME
function applySavedTheme() {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") {
    document.body.setAttribute("data-theme", saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.body.setAttribute("data-theme", "dark");
  } else {
    document.body.setAttribute("data-theme", "light");
  }
}
function setupThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const current = document.body.getAttribute("data-theme") || "light";
    const next = current === "light" ? "dark" : "light";
    document.body.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });
}

// TASK CHECKBOXES (study/exercise pages)
function setupTaskCheckboxes(pageKey) {
  const boxes = document.querySelectorAll("[data-task-id]");
  if (!boxes.length) return;

  function initForUser(user) {
    if (!user) {
      boxes.forEach(box => {
        const id = pageKey + "-" + box.getAttribute("data-task-id");
        const saved = localStorage.getItem(id);
        if (saved === "true") box.checked = true;
        box.addEventListener("change", () => {
          localStorage.setItem(id, box.checked ? "true" : "false");
        });
      });
      return;
    }
    const ref = db.collection("users").doc(user.uid).collection("tasks").doc(pageKey);
    ref.get().then(doc => {
      if (doc.exists) {
        const data = doc.data();
        boxes.forEach(box => {
          const tid = box.getAttribute("data-task-id");
          if (typeof data[tid] === "boolean") {
            box.checked = data[tid];
          }
        });
      }
    });
    boxes.forEach(box => {
      box.addEventListener("change", () => {
        const tid = box.getAttribute("data-task-id");
        const update = {};
        update[tid] = box.checked;
        ref.set(update, { merge: true }).catch(console.error);
      });
    });
  }

  initForUser(currentUser);
}

// AUTH FORMS
function setupSignupForm() {
  const form = document.getElementById("signupForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const firstName = form.firstName.value.trim();
    const lastName = form.lastName.value.trim();
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    const institution = form.institution.value.trim();
    const password = form.password.value;
    const confirm = form.confirm.value;
    if (!email || !password) {
      alert("Email and password are required.");
      return;
    }
    if (password !== confirm) {
      alert("Passwords do not match.");
      return;
    }
    auth.createUserWithEmailAndPassword(email, password)
      .then((cred) => {
        const uid = cred.user.uid;
        return db.collection("users").doc(uid).set({
          firstName, lastName, email, phone, institution,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      })
      .then(() => {
        window.location.href = "dashboard.html";
      })
      .catch(err => {
        console.error(err);
        alert(err.message);
      });
  });
}

function setupLoginForm() {
  const form = document.getElementById("loginForm");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = form.identifier.value.trim();
    const password = form.password.value;
    if (!id || !password) {
      alert("Please enter your email or phone and password.");
      return;
    }
    try {
      let emailToUse = id;
      if (!id.includes("@")) {
        const snap = await db.collection("users").where("phone", "==", id).limit(1).get();
        if (snap.empty) {
          alert("No account found with that phone number.");
          return;
        }
        emailToUse = snap.docs[0].data().email;
      }
      await auth.signInWithEmailAndPassword(emailToUse, password);
      window.location.href = "dashboard.html";
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  });
}

function setupForgotForm() {
  const form = document.getElementById("forgotForm");
  if (!form) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = form.identifier.value.trim();
    if (!id) {
      alert("Please enter your email or phone.");
      return;
    }
    try {
      let emailToUse = id;
      if (!id.includes("@")) {
        const snap = await db.collection("users").where("phone", "==", id).limit(1).get();
        if (snap.empty) {
          alert("No account found with that phone number.");
          return;
        }
        emailToUse = snap.docs[0].data().email;
      }
      await auth.sendPasswordResetEmail(emailToUse);
      alert("Password reset email sent (check inbox).");
    } catch (err) {
      console.error(err);
      alert(err.message);
    }
  });
}

function setupLogoutButton() {
  const btn = document.getElementById("logoutBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    auth.signOut().then(() => {
      window.location.href = "login.html";
    });
  });
}

// ROUTINE CREATION (study / exercise / alarm)
function populateRoutineFormOptions() {
  const typeSelect = document.getElementById("rtype");
  const subSelect = document.getElementById("subject");
  const daySelect = document.getElementById("day");
  const blockSelect = document.getElementById("block");
  if (typeSelect && !typeSelect.dataset.populated) {
    ROUTINE_TYPES.forEach(t => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t.charAt(0).toUpperCase() + t.slice(1);
      typeSelect.appendChild(opt);
    });
    typeSelect.dataset.populated = "1";
  }
  if (daySelect && !daySelect.dataset.populated) {
    DAYS.forEach(d => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      daySelect.appendChild(opt);
    });
    daySelect.dataset.populated = "1";
  }
  if (blockSelect && !blockSelect.dataset.populated) {
    BLOCKS.forEach(b => {
      const opt = document.createElement("option");
      opt.value = b;
      opt.textContent = b;
      blockSelect.appendChild(opt);
    });
    blockSelect.dataset.populated = "1";
  }
  if (subSelect && !subSelect.dataset.populated) {
    SUBJECTS.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s;
      subSelect.appendChild(opt);
    });
    subSelect.dataset.populated = "1";
  }
}

function setupRoutineTypeSwitch() {
  const typeSelect = document.getElementById("rtype");
  const subjectRow = document.getElementById("subjectRow");
  const exerciseRow = document.getElementById("exerciseRow");
  const alarmRow = document.getElementById("alarmRow");
  if (!typeSelect) return;
  typeSelect.addEventListener("change", () => {
    const t = typeSelect.value;
    if (subjectRow) subjectRow.classList.add("hidden");
    if (exerciseRow) exerciseRow.classList.add("hidden");
    if (alarmRow) alarmRow.classList.add("hidden");
    if (t === "study" && subjectRow) subjectRow.classList.remove("hidden");
    if (t === "exercise" && exerciseRow) exerciseRow.classList.remove("hidden");
    if (t === "alarm" && alarmRow) alarmRow.classList.remove("hidden");
  });
}

function setupRoutineCreateForm() {
  const form = document.getElementById("routineForm");
  if (!form) return;
  populateRoutineFormOptions();
  setupRoutineTypeSwitch();

  // fill exercise select
  const exSelect = document.getElementById("exerciseType");
  if (exSelect && !exSelect.dataset.populated) {
    EXERCISE_TYPES.forEach(e => {
      const opt = document.createElement("option");
      opt.value = e;
      opt.textContent = e;
      exSelect.appendChild(opt);
    });
    exSelect.dataset.populated = "1";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert("Please log in first.");
      window.location.href = "login.html";
      return;
    }
    const type = form.rtype.value;
    const day = form.day.value;
    const block = form.block.value;
    let label = "";
    let time = null;

    if (!type || !day || !block) {
      alert("Please fill all required fields.");
      return;
    }

    if (type === "study") {
      label = form.subject.value;
    } else if (type === "exercise") {
      label = form.exerciseType.value;
    } else if (type === "alarm") {
      label = form.alarmLabel.value || "Alarm";
      time = form.alarmTime.value;
      if (!time) {
        alert("Please choose a time for the alarm.");
        return;
      }
    }

    db.collection("users").doc(currentUser.uid).collection("weekly").add({
      type,
      day,
      block,
      label,
      time,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
      alert("Routine entry saved online.");
      form.reset();
    }).catch(err => {
      console.error(err);
      alert(err.message);
    });
  });
}

// LOAD WEEKLY ROUTINES (for routine-view page)
function loadWeeklyRoutines() {
  const container = document.getElementById("routineList");
  if (!container) return;
  if (!currentUser) {
    container.innerHTML = "<p>Please log in to see your routines.</p>";
    return;
  }
  container.innerHTML = "<p>Loading...</p>";
  db.collection("users").doc(currentUser.uid).collection("weekly")
    .orderBy("day")
    .get()
    .then(snap => {
      if (snap.empty) {
        container.innerHTML = "<p>No routine saved yet.</p>";
        return;
      }
      const byDay = {};
      snap.forEach(doc => {
        const d = doc.data();
        const day = d.day || "Unknown";
        if (!byDay[day]) byDay[day] = [];
        byDay[day].push(d);
      });
      container.innerHTML = "";
      DAYS.forEach(day => {
        const list = byDay[day];
        if (!list || !list.length) return;
        const section = document.createElement("div");
        section.className = "task-card routine-item";
        const title = document.createElement("h3");
        title.textContent = day;
        title.style.marginTop = "0";
        title.style.marginBottom = "6px";
        section.appendChild(title);
        list.forEach(item => {
          const p = document.createElement("p");
          const label = item.label || "";
          const block = item.block || "";
          const type = item.type || "study";
          const time = item.time || "";
          let text = "[" + type + "] " + block + " — " + label;
          if (time) text += " at " + time;
          p.textContent = text;
          p.style.margin = "2px 0";
          section.appendChild(p);
        });
        container.appendChild(section);
      });
    }).catch(err => {
      console.error(err);
      container.innerHTML = "<p>Error loading routines.</p>";
    });
}

// HOME: load routines for a given day name
function loadDayForHome(dayName) {
  const todaySection = document.getElementById("todaySection");
  const studyDiv = document.getElementById("todayStudy");
  const exDiv = document.getElementById("todayExercise");
  const alarmDiv = document.getElementById("todayAlarms");
  const banner = document.getElementById("bannerText");
  const loginLink = document.getElementById("loginLink");
  const signupLink = document.getElementById("signupLink");
  const dashLink = document.getElementById("dashboardLink");
  const selector = document.getElementById("daySelector");
  if (!todaySection || !studyDiv) return;

  if (!currentUser) {
    todaySection.classList.add("hidden");
    if (banner) banner.innerHTML = "<strong>Not logged in.</strong> Log in or sign up to store routines online.";
    if (loginLink) loginLink.classList.remove("hidden");
    if (signupLink) signupLink.classList.remove("hidden");
    if (dashLink) dashLink.classList.add("hidden");
    return;
  }

  if (banner) banner.innerHTML = "Your routines are stored online. Today&apos;s tasks are below or choose another day.";
  if (loginLink) loginLink.classList.remove("hidden"); // keep visible so you can switch account
  if (signupLink) signupLink.classList.add("hidden");
  if (dashLink) dashLink.classList.remove("hidden");

  studyDiv.innerHTML = "Loading...";
  exDiv.innerHTML = "";
  alarmDiv.innerHTML = "";

  db.collection("users").doc(currentUser.uid).collection("weekly")
    .where("day", "==", dayName)
    .get()
    .then(snap => {
      studyDiv.innerHTML = "";
      exDiv.innerHTML = "";
      alarmDiv.innerHTML = "";
      const addPill = (container, text) => {
        const div = document.createElement("div");
        div.className = "today-pill";
        div.textContent = text;
        container.appendChild(div);
      };
      if (snap.empty) {
        studyDiv.textContent = "No study routine.";
        exDiv.textContent = "No exercise routine.";
        alarmDiv.textContent = "No alarms.";
        todaySection.classList.remove("hidden");
        return;
      }
      snap.forEach(doc => {
        const d = doc.data();
        const label = d.label || "";
        const block = d.block || "";
        const type = d.type || "study";
        const time = d.time || "";
        let text = block + " — " + label;
        if (time) text += " (" + time + ")";
        if (type === "study") addPill(studyDiv, text);
        else if (type === "exercise") addPill(exDiv, text);
        else if (type === "alarm") addPill(alarmDiv, text);
      });
      if (!studyDiv.innerHTML) studyDiv.textContent = "No study routine.";
      if (!exDiv.innerHTML) exDiv.textContent = "No exercise routine.";
      if (!alarmDiv.innerHTML) alarmDiv.textContent = "No alarms.";
      todaySection.classList.remove("hidden");
    })
    .catch(err => {
      console.error(err);
      studyDiv.textContent = "Error loading.";
    });

  if (selector && dayName) {
    // update selector if user picked "today"
    const todayIndex = (new Date()).getDay();
    const todayName = JS_DAY_MAP[todayIndex];
    if (dayName === todayName) {
      selector.value = "today";
    }
  }
}

function loadTodayForHome() {
  const selector = document.getElementById("daySelector");
  const jsDay = (new Date()).getDay();
  const todayName = JS_DAY_MAP[jsDay];
  if (selector) {
    selector.value = "today";
    selector.onchange = () => {
      const val = selector.value;
      if (val === "today") {
        const jsd = (new Date()).getDay();
        const nm = JS_DAY_MAP[jsd];
        loadDayForHome(nm);
      } else {
        loadDayForHome(val);
      }
    };
  }
  loadDayForHome(todayName);
}

// CLOCK PAGE: load alarms and sync to window.__alarmTimes
function loadAlarmsForClock() {
  const listDiv = document.getElementById("alarmList");
  if (!listDiv) return;
  if (!currentUser) {
    listDiv.innerHTML = "<p>Please log in to see your alarms.</p>";
    return;
  }
  listDiv.innerHTML = "<p>Loading...</p>";
  const jsDay = (new Date()).getDay();
  const todayName = JS_DAY_MAP[jsDay];
  db.collection("users").doc(currentUser.uid).collection("weekly")
    .where("day", "==", todayName)
    .where("type", "==", "alarm")
    .get()
    .then(snap => {
      listDiv.innerHTML = "";
      const arr = [];
      if (snap.empty) {
        listDiv.innerHTML = "<p>No alarms saved for today.</p>";
      } else {
        snap.forEach(doc => {
          const d = doc.data();
          if (!d.time) return;
          const p = document.createElement("p");
          p.textContent = (d.label || "Alarm") + " — " + d.time;
          p.style.margin = "2px 0";
          listDiv.appendChild(p);
          arr.push({ time: d.time, label: d.label || "Alarm", triggered: false });
        });
      }
      if (window.__alarmTimes) {
        window.__alarmTimes.length = 0;
        arr.forEach(x => window.__alarmTimes.push(x));
      }
    })
    .catch(err => {
      console.error(err);
      listDiv.innerHTML = "<p>Error loading alarms.</p>";
    });
}

// DASHBOARD
function setupDashboard() {
  const greet = document.getElementById("greeting");
  if (greet && currentUser) {
    greet.textContent = "Hi, " + (currentUser.email || "student");
  }
  setupLogoutButton();
}

// Auth listener
auth.onAuthStateChanged(user => {
  currentUser = user || null;

  applySavedTheme();
  setupThemeToggle();

  const pageKey = window.pageKey || "";
  if (pageKey === "study" || pageKey === "exercise") {
    setupTaskCheckboxes(pageKey);
  }
  if (pageKey === "routine-create") {
    setupRoutineCreateForm();
  }
  if (pageKey === "routine-view") {
    loadWeeklyRoutines();
  }
  if (pageKey === "signup") {
    setupSignupForm();
  }
  if (pageKey === "login") {
    setupLoginForm();
  }
  if (pageKey === "forgot") {
    setupForgotForm();
  }
  if (pageKey === "dashboard") {
    if (!user) {
      window.location.href = "login.html";
    } else {
      setupDashboard();
    }
  }
  if (pageKey === "home") {
    if (user) {
      loadTodayForHome();
    }
  }
  if (pageKey === "clock") {
    if (user) {
      loadAlarmsForClock();
    }
  }
});

document.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();
  setupThemeToggle();
});
