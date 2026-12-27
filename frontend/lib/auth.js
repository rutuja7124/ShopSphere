// The real login lives in the httpOnly cookie, which JavaScript cannot read.
// This copy of the user (name and role only) is just so the Navbar can show
// "Hi, Rutuja" and decide whether to show an Admin link. Never trust it for security:
// the backend checks the cookie on every protected request.

const KEY = "shopsphere_user";

export function saveUser(user) {
    try {
        localStorage.setItem(
            KEY,
            JSON.stringify({ id: user.id, name: user.name, role: user.role })
        );
    } catch {
        // storage can be unavailable (private mode), the app still works
    }
}

export function getUser() {
    try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export function clearUser() {
    try {
        localStorage.removeItem(KEY);
    } catch {
        // ignore
    }
}
