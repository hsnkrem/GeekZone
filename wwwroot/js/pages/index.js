import { api, setToken, isAuthed, ApiError } from "../api.js";

// Already signed in this tab? Skip straight to the app.
if (isAuthed()) location.replace("movies.html");

let mode = "login"; // "login" | "register"

const form = document.getElementById("auth-form");
const nameInput = document.getElementById("name");
const passwordInput = document.getElementById("password");
const submitBtn = document.getElementById("submit-btn");
const msg = document.getElementById("msg");

function setMode(next) {
    mode = next;
    document.querySelectorAll(".auth-tab").forEach((t) =>
        t.classList.toggle("is-active", t.dataset.tab === mode)
    );
    submitBtn.textContent = mode === "login" ? "Sign in" : "Create account";
    msg.textContent = "";
    msg.className = "form-msg";
}

document.querySelectorAll(".auth-tab").forEach((tab) =>
    tab.addEventListener("click", () => setMode(tab.dataset.tab))
);

function flash(text, kind) {
    msg.textContent = text;
    msg.className = `form-msg form-msg--${kind}`;
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const password = passwordInput.value;
    if (name.length < 3 || password.length < 6) {
        flash("Username needs 3+ characters, password 6+.", "error");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = mode === "login" ? "Signing in…" : "Creating…";

    try {
        if (mode === "register") {
            await api.register(name, password);
            flash("Account created — signing you in…", "ok");
        }
        const { token } = await api.login(name, password);
        setToken(token);
        location.replace("movies.html");
    } catch (err) {
        const text =
            err instanceof ApiError
                ? mapError(err)
                : "Something went wrong. Please try again.";
        flash(text, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = mode === "login" ? "Sign in" : "Create account";
    }
});

function mapError(err) {
    if (err.status === 401) return "Wrong username or password.";
    if (err.status === 409) return "That username is already taken.";
    if (err.status === 0) return "Can't reach the server. Is it running?";
    return err.message || "Request failed.";
}

setMode("login");
