// Current signed-in member (set after Supabase login)
let currentUser = null;
let currentProfile = null;
let calendarMonth = new Date();
let calendarEvents = [];

function showPage(page) {

    const content = document.getElementById("main-content");

    console.log("Clicked:", page);

    if (page === "dashboard") {

        content.innerHTML = `
            <h2>Dashboard</h2>
            <p>Welcome to my app.</p>

            <div class="todo-app">
                <h3>To-Do List</h3>

                <div class="todo-input">
                    <input type="text" id="input-box" placeholder="Add a new task">
                    <button id="add-button">Add</button>
                </div>

                <ul id="list-container"></ul>
            </div>
        `;

        const inputBox = document.getElementById("input-box");
        const listContainer = document.getElementById("list-container");
        const addButton = document.getElementById("add-button");

        addButton.addEventListener("click", function () {

            if (inputBox.value === "") {
                alert("You must write something!");
                return;
            }

            let li = document.createElement("li");
            li.innerHTML = inputBox.value;

            let span = document.createElement("span");
            span.innerHTML = "×";

            li.appendChild(span);
            listContainer.appendChild(li);

            inputBox.value = "";
        });

        listContainer.addEventListener("click", function(e) {

            if (e.target.tagName === "LI") {
                e.target.classList.toggle("checked");
            }

            if (e.target.tagName === "SPAN") {
                e.target.parentElement.remove();
            }
        });
    }

    if (page === "classes") {

        content.innerHTML = `
            <h2>Join a Class</h2>

            <p>Enter the class code given to you by your teacher.</p>

            <form id="class-form">

                <input 
                    type="text" 
                    id="class-code" 
                    placeholder="Enter class code"
                >

                <button type="submit">Join Class</button>

            </form>

            <p id="class-message"></p>
        `;

        document.getElementById("class-form").addEventListener("submit", function(event) {

            event.preventDefault();

            checkClassCode();

        });
}



    if (page === "schedules") {

        content.innerHTML = `
            <h2>Class Schedules</h2>
            <p>Here you can view your class schedules.</p>
        `;

    }


    if (page === "notes") {

        content.innerHTML = `
            <h2>Notes Wall</h2>
            <p>Here you can view and create notes.</p>
        `;

    }


    if (page === "lost-and-found") {

        content.innerHTML = `
            <h2>Lost and Found</h2>
            <p>Here you can view lost and found items.</p>
        `;

    }


    if (page === "reports") {

        content.innerHTML = `
            <h2>Reports and Suggestions</h2>
            <p>Here you can submit reports and suggestions.</p>
        `;

    }


    if (page === "calendar") {
        renderCalendar();
    }


    if (page === "settings") {

        content.innerHTML = `
            <h2>Settings</h2>
            <p>Here you can change your settings.</p>
        `;

    }
}

function checkClassCode() {

    const codeInput = document.getElementById("class-code");
    const message = document.getElementById("class-message");

    const code = codeInput.value.trim();

    if (code === "ABC123") {

        message.innerHTML = `
            <h3>Class found!</h3>

            <label for="name">Name:</label>

            <input 
                type="text" 
                id="name" 
                placeholder="Enter your name"
            >

            <button id="finish-button">Join Class</button>
        `;

        document
            .getElementById("finish-button")
            .addEventListener("click", joinClass);

    } 
    else {

        message.innerHTML = `
            <p>❌ Invalid class code.</p>
        `;

    }
}


function joinClass() {

    const name = document.getElementById("name").value;
    const message = document.getElementById("class-message");

    if (name === "") {

        message.innerHTML = `
            <p>⚠️ Please enter your name.</p>
        `;

        return;
    }

    message.innerHTML = `
        <h3>✅ Successfully joined!</h3>
        <p>Welcome, ${name}!</p>
    `;
}


// ==================================
// STUDENT AND TEACHER LOGIN SYSTEM
// ==================================

// 1. Add your Supabase project details here
const SUPABASE_URL = "https://ucgfplbnhnjkpdowjagf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_J9qFoCii3HEl25i-1BJN3Q_sEKZC-qe";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// 2. Store the selected account type

let selectedRole = "";

function selectRole(role) {
    selectedRole = role;

    document.getElementById("role-screen").hidden = true;
    document.getElementById("login-screen").hidden = false;

    document.getElementById("login-title").textContent =
        role === "teacher" ? "Teacher Login" : "Student Login";

    document.getElementById("login-message").textContent = "";
}

function backToRoles() {
    document.getElementById("login-screen").hidden = true;
    document.getElementById("role-screen").hidden = false;

    document.getElementById("login-message").textContent = "";
    document.getElementById("login-form").reset();

    selectedRole = "";
}

// 5. Process login
document.getElementById("login-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("login-message");

    message.textContent = "Checking your account...";

    // Verify email and password with Supabase
    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        message.textContent = "Login failed. Please check your email and password.";
        return;
    }

    // Get the member's actual role from the profiles table
    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("full_name, role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
        await supabaseClient.auth.signOut();
        message.textContent = "Your school profile could not be found. Please contact your administrator.";
        return;
    }

    // Make sure the selected account type matches the actual role
    if (profile.role !== selectedRole) {
        await supabaseClient.auth.signOut();
        message.textContent = "This account does not belong to the selected portal.";
        return;
    }

    // Save the authenticated member for calendar permissions
    currentUser = data.user;
    currentProfile = profile;

    // Successful login
    document.getElementById("role-screen").hidden = true;
    document.getElementById("login-screen").hidden = true;
    document.getElementById("portal").hidden = false;

    document.getElementById("main-content").insertAdjacentHTML(
        "afterbegin",
        `<p id="welcome-message">Welcome, ${escapeText(profile.full_name)}!</p>`
    );

    // Show your existing dashboard
    showPage("dashboard");
});

// Safely display a member's name as text
function escapeText(value) {
    const element = document.createElement("span");
    element.textContent = value || "Member";
    return element.innerHTML;
}

// 6. Log out
document.getElementById("logout-button").addEventListener("click", async function() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Could not log out. Please try again.");
        return;
    }

    document.getElementById("portal").hidden = true;
    document.getElementById("role-screen").hidden = false;
    document.getElementById("login-screen").hidden = true;

    document.getElementById("login-form").reset();
    document.getElementById("login-message").textContent = "";
    document.getElementById("welcome-message")?.remove();

    selectedRole = "";
    currentUser = null;
    currentProfile = null;
});


// ==================================
// COMPLETE EVENT CALENDAR MODULE
// Requires the SQL setup in calendar_setup.sql
// ==================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    return new Date(`${dateString}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
}

function formatTime(timeString) {
    if (!timeString) return "";
    const [hours, minutes] = timeString.split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

async function renderCalendar() {
    const content = document.getElementById("main-content");
    const isTeacher = currentProfile?.role === "teacher";
    content.innerHTML = `
        <section class="calendar-page">
            <div class="calendar-heading">
                <div>
                    <p class="calendar-eyebrow">SCHOOL ACTIVITIES</p>
                    <h2>Event Calendar</h2>
                    <p class="calendar-subtitle">View important school events, activities, and announcements in one place.</p>
                </div>
                ${isTeacher ? '<button class="calendar-primary-btn" id="add-event-button">+ Create Event</button>' : ''}
            </div>
            <div id="calendar-message" class="calendar-message" aria-live="polite"></div>
            <div class="calendar-layout">
                <section class="calendar-panel">
                    <div class="calendar-month-bar">
                        <button class="calendar-icon-btn" id="previous-month" aria-label="Previous month">‹</button>
                        <h3 id="calendar-month-title"></h3>
                        <button class="calendar-icon-btn" id="next-month" aria-label="Next month">›</button>
                        <button class="calendar-today-btn" id="today-button">Today</button>
                    </div>
                    <div class="calendar-weekdays">
                        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
                    </div>
                    <div id="calendar-grid" class="calendar-grid"></div>
                </section>
                <aside class="calendar-upcoming-panel">
                    <div class="calendar-upcoming-heading">
                        <div><p class="calendar-eyebrow">WHAT'S COMING</p><h3>Upcoming Events</h3></div>
                    </div>
                    <div id="upcoming-events" class="upcoming-events"></div>
                </aside>
            </div>
            <section class="calendar-event-list-panel">
                <div class="calendar-list-heading">
                    <div><p class="calendar-eyebrow">SCHOOL ACTIVITIES</p><h3>Events this month</h3></div>
                    <select id="calendar-category-filter" aria-label="Filter events by category">
                        <option value="all">All categories</option>
                        <option value="Academic">Academic</option>
                        <option value="School Activity">School Activity</option>
                        <option value="Organization">Organization</option>
                        <option value="Meeting">Meeting</option>
                        <option value="Other">Other</option>
                    </select>
                </div>
                <div id="month-event-list" class="month-event-list"></div>
            </section>
            <div id="event-form-container"></div>
        </section>
    `;

    document.getElementById("previous-month").addEventListener("click", () => {
        calendarMonth.setMonth(calendarMonth.getMonth() - 1);
        renderCalendarData();
    });
    document.getElementById("next-month").addEventListener("click", () => {
        calendarMonth.setMonth(calendarMonth.getMonth() + 1);
        renderCalendarData();
    });
    document.getElementById("today-button").addEventListener("click", () => {
        calendarMonth = new Date();
        renderCalendarData();
    });
    document.getElementById("calendar-category-filter").addEventListener("change", renderMonthEventList);
    document.getElementById("add-event-button")?.addEventListener("click", () => openEventForm());

    await loadCalendarEvents();
}

async function loadCalendarEvents() {
    const message = document.getElementById("calendar-message");
    if (message) message.textContent = "Loading events...";

    const { data, error } = await supabaseClient
        .from("calendar_events")
        .select("*, calendar_event_managers(student_id)")
        .order("event_date", { ascending: true });

    if (error) {
        console.error("Calendar load error:", error);
        if (message) message.textContent = "Could not load calendar events. Please check the Supabase calendar setup and permissions.";
        return;
    }

    calendarEvents = data || [];
    if (message) message.textContent = "";
    renderCalendarData();
}

function renderCalendarData() {
    const title = document.getElementById("calendar-month-title");
    const grid = document.getElementById("calendar-grid");
    if (!title || !grid) return;

    title.textContent = calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = dateKey(new Date());
    const eventsByDate = new Map();
    calendarEvents.forEach(event => {
        if (!eventsByDate.has(event.event_date)) eventsByDate.set(event.event_date, []);
        eventsByDate.get(event.event_date).push(event);
    });

    let cells = "";
    for (let i = 0; i < firstDay; i++) cells += '<div class="calendar-day empty" aria-hidden="true"></div>';
    for (let day = 1; day <= daysInMonth; day++) {
        const date = dateKey(new Date(year, month, day));
        const dayEvents = eventsByDate.get(date) || [];
        const dots = dayEvents.slice(0, 3).map(event => `<i class="calendar-dot ${categoryClass(event.category)}"></i>`).join("");
        cells += `
            <button class="calendar-day ${date === today ? "is-today" : ""} ${dayEvents.length ? "has-events" : ""}" data-date="${date}" aria-label="${date}, ${dayEvents.length} events">
                <span class="calendar-day-number">${day}</span>
                <span class="calendar-day-dots">${dots}</span>
                ${dayEvents.length ? `<span class="calendar-day-count">${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}</span>` : ""}
            </button>`;
    }
    grid.innerHTML = cells;
    grid.querySelectorAll(".calendar-day[data-date]").forEach(button => {
        button.addEventListener("click", () => showEventsForDate(button.dataset.date));
    });

    renderUpcomingEvents();
    renderMonthEventList();
}

function categoryClass(category) {
    return String(category || "Other").toLowerCase().replace(/[^a-z]+/g, "-");
}

function eventCard(event, compact = false) {
    const canManage = currentProfile?.role === "teacher" ||
        (event.calendar_event_managers || []).some(manager => manager.student_id === currentUser?.id);
    const time = event.start_time ? formatTime(event.start_time) : "Time to be announced";
    return `
        <article class="calendar-event-card ${compact ? "compact" : ""}">
            <div class="event-date-block"><strong>${new Date(`${event.event_date}T00:00:00`).getDate()}</strong><span>${new Date(`${event.event_date}T00:00:00`).toLocaleDateString(undefined, { month: "short" })}</span></div>
            <div class="event-card-content">
                <span class="event-category ${categoryClass(event.category)}">${escapeHTML(event.category || "Other")}</span>
                <h4>${escapeHTML(event.title)}</h4>
                <p>${escapeHTML(time)}${event.end_time ? ` – ${escapeHTML(formatTime(event.end_time))}` : ""}</p>
                ${event.location ? `<p>📍 ${escapeHTML(event.location)}</p>` : ""}
                ${!compact && event.description ? `<p class="event-description">${escapeHTML(event.description)}</p>` : ""}
                ${canManage ? `<div class="event-actions"><button data-edit-event="${event.id}" class="event-edit-btn">Edit</button><button data-delete-event="${event.id}" class="event-delete-btn">Delete</button></div>` : ""}
            </div>
        </article>`;
}

function renderUpcomingEvents() {
    const target = document.getElementById("upcoming-events");
    if (!target) return;
    const today = dateKey(new Date());
    const upcoming = calendarEvents.filter(event => event.event_date >= today).slice(0, 5);
    target.innerHTML = upcoming.length
        ? upcoming.map(event => eventCard(event, true)).join("")
        : '<p class="calendar-empty">No upcoming events have been added yet.</p>';
    attachEventActions(target);
}

function renderMonthEventList() {
    const target = document.getElementById("month-event-list");
    if (!target) return;
    const filter = document.getElementById("calendar-category-filter")?.value || "all";
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const events = calendarEvents.filter(event => {
        const date = new Date(`${event.event_date}T00:00:00`);
        return date.getFullYear() === year && date.getMonth() === month && (filter === "all" || event.category === filter);
    });
    target.innerHTML = events.length
        ? events.map(event => eventCard(event)).join("")
        : '<p class="calendar-empty">No events found for this month and category.</p>';
    attachEventActions(target);
}

function attachEventActions(container) {
    container.querySelectorAll("[data-edit-event]").forEach(button => {
        button.addEventListener("click", () => {
            const event = calendarEvents.find(item => item.id === button.dataset.editEvent);
            if (event) openEventForm(event);
        });
    });
    container.querySelectorAll("[data-delete-event]").forEach(button => {
        button.addEventListener("click", () => deleteCalendarEvent(button.dataset.deleteEvent));
    });
}

function showEventsForDate(date) {
    const events = calendarEvents.filter(event => event.event_date === date);
    const target = document.getElementById("month-event-list");
    document.querySelector(".calendar-list-heading h3").textContent = `Events on ${formatDate(date)}`;
    target.innerHTML = events.length ? events.map(event => eventCard(event)).join("") : '<p class="calendar-empty">No events scheduled for this date.</p>';
    attachEventActions(target);
}

function openEventForm(event = null) {
    const isTeacher = currentProfile?.role === "teacher";
    const isManager = event && (event.calendar_event_managers || []).some(manager => manager.student_id === currentUser?.id);
    if (!isTeacher && !isManager) return;

    const container = document.getElementById("event-form-container");
    const editing = Boolean(event);
    container.innerHTML = `
        <div class="calendar-modal-backdrop" id="calendar-modal-backdrop">
            <section class="calendar-form-modal" role="dialog" aria-modal="true" aria-labelledby="event-form-title">
                <div class="calendar-form-heading"><div><p class="calendar-eyebrow">SCHOOL CALENDAR</p><h3 id="event-form-title">${editing ? "Edit Event" : "Create Event"}</h3></div><button type="button" class="calendar-close-btn" id="close-event-form" aria-label="Close">×</button></div>
                <form id="calendar-event-form">
                    <label>Event title<input name="title" maxlength="120" required value="${escapeHTML(event?.title || "")}" placeholder="e.g. Foundation Day"></label>
                    <div class="calendar-form-row">
                        <label>Date<input name="event_date" type="date" required value="${escapeHTML(event?.event_date || dateKey(new Date()))}"></label>
                        <label>Category<select name="category"><option ${event?.category === "Academic" ? "selected" : ""}>Academic</option><option ${event?.category === "School Activity" ? "selected" : ""}>School Activity</option><option ${event?.category === "Organization" ? "selected" : ""}>Organization</option><option ${event?.category === "Meeting" ? "selected" : ""}>Meeting</option><option ${event?.category === "Other" ? "selected" : ""}>Other</option></select></label>
                    </div>
                    <div class="calendar-form-row">
                        <label>Start time<input name="start_time" type="time" value="${escapeHTML(event?.start_time || "")}"></label>
                        <label>End time<input name="end_time" type="time" value="${escapeHTML(event?.end_time || "")}"></label>
                    </div>
                    <label>Location<input name="location" maxlength="160" value="${escapeHTML(event?.location || "")}" placeholder="Event venue"></label>
                    <label>Description<textarea name="description" rows="3" maxlength="2000" placeholder="Provide details about this event">${escapeHTML(event?.description || "")}</textarea></label>
                    ${isTeacher ? `<label>Delegate management to student (school email)<input name="manager_email" type="email" placeholder="student@school.edu.ph" value=""></label><p class="calendar-field-hint">You can assign a student officer to edit this event. Only teachers can assign or remove managers.</p>` : '<p class="calendar-field-hint">You are an authorized student event manager. You can edit this event, but only teachers can assign managers.</p>'}
                    <p class="calendar-form-error" id="calendar-form-error"></p>
                    <div class="calendar-form-actions"><button type="button" class="calendar-cancel-btn" id="cancel-event-form">Cancel</button><button type="submit" class="calendar-primary-btn">${editing ? "Save Changes" : "Create Event"}</button></div>
                </form>
            </section>
        </div>`;

    document.getElementById("close-event-form").addEventListener("click", closeEventForm);
    document.getElementById("cancel-event-form").addEventListener("click", closeEventForm);
    document.getElementById("calendar-modal-backdrop").addEventListener("click", e => {
        if (e.target.id === "calendar-modal-backdrop") closeEventForm();
    });
    document.getElementById("calendar-event-form").addEventListener("submit", async e => {
        e.preventDefault();
        await saveCalendarEvent(new FormData(e.currentTarget), event);
    });
}

function closeEventForm() {
    const container = document.getElementById("event-form-container");
    if (container) container.innerHTML = "";
}

async function saveCalendarEvent(formData, existingEvent) {
    const errorBox = document.getElementById("calendar-form-error");
    const values = {
        title: String(formData.get("title")).trim(),
        description: String(formData.get("description") || "").trim() || null,
        event_date: formData.get("event_date"),
        start_time: formData.get("start_time") || null,
        end_time: formData.get("end_time") || null,
        location: String(formData.get("location") || "").trim() || null,
        category: formData.get("category")
    };
    if (!values.title || !values.event_date) {
        errorBox.textContent = "Please enter an event title and date.";
        return;
    }
    if (values.start_time && values.end_time && values.end_time < values.start_time) {
        errorBox.textContent = "The end time must be later than the start time.";
        return;
    }

    let eventId = existingEvent?.id;
    let result;
    if (existingEvent) {
        result = await supabaseClient.from("calendar_events").update(values).eq("id", eventId);
    } else {
        result = await supabaseClient.from("calendar_events").insert({ ...values, created_by: currentUser.id }).select("id").single();
        if (!result.error) eventId = result.data.id;
    }
    if (result.error) {
        console.error(result.error);
        errorBox.textContent = "Unable to save the event. Check your Supabase table and Row Level Security policies.";
        return;
    }

    const managerEmail = String(formData.get("manager_email") || "").trim().toLowerCase();
    if (managerEmail && currentProfile?.role === "teacher") {
        const { data: student, error: studentError } = await supabaseClient
            .from("profiles").select("id, role").eq("email", managerEmail).maybeSingle();
        if (studentError || !student || student.role !== "student") {
            errorBox.textContent = "The event was saved, but that email was not found as a student account. You can assign the manager later.";
            await loadCalendarEvents();
            return;
        }
        const { error: managerError } = await supabaseClient.from("calendar_event_managers").upsert({
            event_id: eventId, student_id: student.id, assigned_by: currentUser.id
        }, { onConflict: "event_id,student_id" });
        if (managerError) {
            console.error(managerError);
            errorBox.textContent = "The event was saved, but the student manager could not be assigned. Check the manager table policies.";
            await loadCalendarEvents();
            return;
        }
    }

    closeEventForm();
    await loadCalendarEvents();
}

async function deleteCalendarEvent(eventId) {
    if (!confirm("Are you sure you want to delete this event? This action cannot be undone.")) return;
    const { error } = await supabaseClient.from("calendar_events").delete().eq("id", eventId);
    if (error) {
        console.error(error);
        alert("Unable to delete this event. Please check your permissions.");
        return;
    }
    await loadCalendarEvents();
}
