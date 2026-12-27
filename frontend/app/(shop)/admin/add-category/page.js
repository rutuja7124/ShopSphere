"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL } from "../../../../lib/api";
import "../admin.css";

export default function AddCategoryPage() {
    const router = useRouter();
    const [categoryName, setCategoryName] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [saving, setSaving] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setMessage("");
        setSaving(true);

        try {
            const response = await fetch(`${API_URL}/categories`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ categoryName })
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || "Could not add category");

            setMessage(`Category "${data.category.categoryName}" added.`);
            setCategoryName("");
            router.refresh(); // updates the categories in the navbar
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="section">
            <div className="section__head">
                <h1 className="section__title">Add category</h1>
                <Link href="/admin" className="section__link">Back to admin panel</Link>
            </div>

            {error && <div className="notice" role="alert">{error}</div>}
            {message && <p role="status">{message}</p>}

            <form className="product-form" onSubmit={handleSubmit}>
                <label>
                    Category name
                    <input
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        required
                        minLength={2}
                        maxLength={60}
                    />
                </label>

                <button type="submit" className="btn admin__add-btn" disabled={saving}>
                    {saving ? "Adding..." : "Add category"}
                </button>
            </form>
        </section>
    );
}
