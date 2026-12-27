"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "../../../../lib/api";
import "../admin.css";

const EMPTY = { name: "", description: "", price: "", stock: "", imageUrl: "", categoryId: "" };

export default function AddProductPage() {
    const [form, setForm] = useState(EMPTY);
    const [categories, setCategories] = useState([]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");

    useEffect(() => {
        fetch(`${API_URL}/categories`, { cache: "no-store" })
            .then((res) => res.json())
            .then((data) => setCategories(data.categories || []))
            .catch(() => setMessage("Could not load categories"));
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setBusy(true);
        setMessage("");
        try {
            const response = await fetch(`${API_URL}/products`, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form)
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || "Could not add product");

            setMessage(`"${data.product.name}" was added.`);
            setForm(EMPTY);
        } catch (error) {
            setMessage(error.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="section">
            <div className="section__head">
                <h1 className="section__title">Add product</h1>
                <Link href="/admin" className="section__link">Back to admin panel</Link>
            </div>

            {message && <div className="notice" role="status">{message}</div>}

            <form className="product-form" onSubmit={handleSubmit}>
                <label>Name
                    <input name="name" required value={form.name} onChange={handleChange} />
                </label>
                <label>Description
                    <textarea name="description" rows={4} required value={form.description} onChange={handleChange} />
                </label>
                <label>Price (₹)
                    <input name="price" type="number" min="0.01" step="0.01" required value={form.price} onChange={handleChange} />
                </label>
                <label>Stock
                    <input name="stock" type="number" min="0" step="1" required value={form.stock} onChange={handleChange} />
                </label>
                <label>Image URL
                    <input name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange} />
                </label>
                <label>Category
                    <select name="categoryId" required value={form.categoryId} onChange={handleChange}>
                        <option value="">Select a category</option>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.categoryName}</option>)}
                    </select>
                </label>
                <button type="submit" className="btn" disabled={busy}>
                    {busy ? "Adding..." : "Add product"}
                </button>
            </form>
        </section>
    );
}
