"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "../../components/AuthShell";
import TextField from "../../components/TextField";
import PasswordField from "../../components/PasswordField";
import { apiFetch } from "../../lib/api";
import { saveUser } from "../../lib/auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Returns { level: 0-3, label }. The backend only requires 8 characters,
// the meter just nudges people toward stronger passwords.
function checkStrength(password) {
    if (!password) return { level: 0, label: "Use at least 8 characters." };
    if (password.length < 8) return { level: 1, label: "Too short" };

    let score = 1;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)) score++;
    if (password.length >= 12 || /[^A-Za-z0-9]/.test(password)) score++;

    const labels = { 1: "Weak", 2: "Okay", 3: "Strong" };
    return { level: score, label: labels[score] };
}

export default function RegisterPage() {
    const router = useRouter();
    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: ""
    });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [loading, setLoading] = useState(false);

    const strength = checkStrength(form.password);

    function update(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    }

    function validate() {
        const found = {};

        if (form.name.trim().length < 2) {
            found.name = "Enter your full name.";
        }

        if (!form.email.trim()) {
            found.email = "Enter your email address.";
        } else if (!EMAIL_PATTERN.test(form.email.trim())) {
            found.email = "Enter a valid email address, like name@example.com.";
        }

        const phone = form.phone.replace(/\s/g, "");
        if (phone && !/^\d{10}$/.test(phone)) {
            found.phone = "Enter a 10-digit phone number, or leave it empty.";
        }

        if (form.password.length < 8) {
            found.password = "Use at least 8 characters.";
        }

        if (form.confirmPassword !== form.password) {
            found.confirmPassword = "Passwords don't match.";
        }

        return found;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError("");

        const found = validate();
        setErrors(found);

        const firstInvalid = Object.keys(found)[0];
        if (firstInvalid) {
            document.getElementById(firstInvalid)?.focus();
            return;
        }

        setLoading(true);

        try {
            const phone = form.phone.replace(/\s/g, "");

            const data = await apiFetch("/auth/register", {
                method: "POST",
                body: {
                    name: form.name.trim(),
                    email: form.email.trim(),
                    phone: phone || undefined,
                    password: form.password
                }
            });

            // Registering also logs the user in (the backend sets the cookie)
            saveUser(data.user);
            router.push("/");
            router.refresh();
        } catch (error) {
            if (error.status === 409) {
                setErrors({ email: "This email is already registered. Sign in instead." });
                document.getElementById("email")?.focus();
            } else {
                setFormError(error.message);
            }
            setLoading(false);
        }
    }

    return (
        <AuthShell>
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-sub">
                Save your cart, place orders and get your delivery date by email.
            </p>

            {formError && (
                <div className="auth-alert" role="alert">
                    {formError}
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
                <TextField
                    id="name"
                    label="Full name"
                    value={form.name}
                    onChange={update}
                    error={errors.name}
                    placeholder="Rutuja Khulape"
                    autoComplete="name"
                />

                <TextField
                    id="email"
                    label="Email address"
                    type="email"
                    value={form.email}
                    onChange={update}
                    error={errors.email}
                    placeholder="name@example.com"
                    autoComplete="email"
                />

                <TextField
                    id="phone"
                    label="Phone number (optional)"
                    type="tel"
                    value={form.phone}
                    onChange={update}
                    error={errors.phone}
                    placeholder="9876543210"
                    autoComplete="tel"
                    inputMode="numeric"
                />

                <PasswordField
                    id="password"
                    label="Password"
                    value={form.password}
                    onChange={update}
                    error={errors.password}
                    autoComplete="new-password"
                    hintId="password-hint"
                >
                    <div className="auth-meter" data-level={strength.level} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                    </div>
                    <p className="auth-hint" id="password-hint" aria-live="polite">
                        {strength.label}
                    </p>
                </PasswordField>

                <PasswordField
                    id="confirmPassword"
                    label="Confirm password"
                    value={form.confirmPassword}
                    onChange={update}
                    error={errors.confirmPassword}
                    autoComplete="new-password"
                />

                <button type="submit" className="auth-submit" disabled={loading}>
                    {loading ? "Creating account..." : "Create account"}
                </button>
            </form>

            <p className="auth-switch">
                Already have an account? <Link href="/login">Sign in</Link>
            </p>
        </AuthShell>
    );
}
