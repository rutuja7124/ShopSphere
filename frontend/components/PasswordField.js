"use client";

import { useState } from "react";

// children = optional extra content under the input (for example the strength meter).
// hintId = id of an element inside children that describes the field.
export default function PasswordField({
    id,
    label,
    value,
    onChange,
    error,
    autoComplete,
    placeholder,
    hintId,
    children
}) {
    const [show, setShow] = useState(false);

    const describedBy =
        [error ? `${id}-error` : null, hintId || null].filter(Boolean).join(" ") || undefined;

    return (
        <div className="auth-field">
            <label htmlFor={id}>{label}</label>

            <div className="auth-password">
                <input
                    id={id}
                    name={id}
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    aria-invalid={error ? "true" : "false"}
                    aria-describedby={describedBy}
                />
                <button
                    type="button"
                    className="auth-toggle"
                    onClick={() => setShow((current) => !current)}
                    aria-label={show ? "Hide password" : "Show password"}
                >
                    {show ? "Hide" : "Show"}
                </button>
            </div>

            {children}

            {error && (
                <p className="auth-error-text" id={`${id}-error`}>
                    {error}
                </p>
            )}
        </div>
    );
}
