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

export default function LoginPage() {
    const router = useRouter();
    const [form, setForm] = useState({ email: "", password: "" });
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [loading, setLoading] = useState(false);

    function update(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    }

    function validate() {
        const found = {};

        if (!form.email.trim()) {
            found.email = "Enter your email address.";
        } else if (!EMAIL_PATTERN.test(form.email.trim())) {
            found.email = "Enter a valid email address, like name@example.com.";
        }

        if (!form.password) {
            found.password = "Enter your password.";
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
            const data = await apiFetch("/auth/login", {
                method: "POST",
                body: { email: form.email.trim(), password: form.password }
            });

            saveUser(data.user);
            router.push("/");
            router.refresh();
        } catch (error) {
            setFormError(error.message);
            setLoading(false);
        }
    }

    return (
        <AuthShell>
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-sub">Sign in to see your cart and track your orders.</p>

            {formError && (
                <div className="auth-alert" role="alert">
                    {formError}
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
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

                <PasswordField
                    id="password"
                    label="Password"
                    value={form.password}
                    onChange={update}
                    error={errors.password}
                    autoComplete="current-password"
                />

                <button type="submit" className="auth-submit" disabled={loading}>
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>

            <p className="auth-switch">
                New to AmazozonClone? <Link href="/register">Create an account</Link>
            </p>
        </AuthShell>
    );
}
