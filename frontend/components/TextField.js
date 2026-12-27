export default function TextField({
    id,
    label,
    type = "text",
    value,
    onChange,
    error,
    placeholder,
    autoComplete,
    inputMode
}) {
    return (
        <div className="auth-field">
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                name={id}
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                autoComplete={autoComplete}
                inputMode={inputMode}
                aria-invalid={error ? "true" : "false"}
                aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
                <p className="auth-error-text" id={`${id}-error`}>
                    {error}
                </p>
            )}
        </div>
    );
}
