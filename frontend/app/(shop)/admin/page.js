"use client";

import { useEffect, useState } from "react";
import { API_URL } from "../../../lib/api";
import { formatPrice } from "../../../lib/Format";
import "./admin.css";
import Link from "next/link";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

async function request(path, options = {}) {
    const response = await fetch(`${API_URL}/admin-panel${path}`, {
        credentials: "include",
        cache: "no-store",
        ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Something went wrong");
    return data;
}

function UserInfo({ user }) {
    return (
        <>
            <strong>{user.name}</strong><br />
            {user.email}<br />
            {user.phone || "No phone"}
        </>
    );
}

export default function AdminPage() {
    const [tab, setTab] = useState("orders");
    const [orders, setOrders] = useState([]);
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [dates, setDates] = useState({});

    useEffect(() => {
        Promise.all([request("/orders"), request("/carts")])
            .then(([o, c]) => {
                setOrders(o.orders);
                setCartItems(c.cartItems);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    async function changeStatus(id, status) {
        setError("");
        try {
            const data = await request(`/orders/${id}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status, deliveryDate: dates[id] })
            });
            setOrders((list) => list.map((o) => (o.id === id ? data.order : o)));
            if (data.emailSent === false) setError("Status saved, but the email failed. Check the backend terminal.");
        } catch (err) {
            setError(err.message);
        }
    }

    if (loading) return <div className="empty">Loading...</div>;

    return (
        <section className="section">
            <div className="section__head">
                <h1 className="section__title">Admin panel</h1>
                 
            </div>

            {error && <div className="notice" role="alert">{error}</div>}

            <div className="admin__tabs">
                <button className={tab === "orders" ? "btn" : "btn btn--ghost"} onClick={() => setTab("orders")}>
                    Placed orders ({orders.length})
                </button>
                <button className={tab === "carts" ? "btn" : "btn btn--ghost"} onClick={() => setTab("carts")}>
                    In carts ({cartItems.length})
                </button>
                <Link href="/admin/add-product" className="btn btn--ghost">Add product</Link>
                 <Link href="/admin/add-category" className="btn btn--ghost">Add Category</Link>
                 <Link href="/admin/users" className="btn btn--ghost">All Customers</Link>
                 <link href="/admin/users" className="btn btn--ghost">Delivered Orders</link>
            </div>

            <div className="admin__scroll">
                {tab === "orders" ? (
                    <table className="admin__table">
                        <thead>
                            <tr><th>Order</th><th>Customer</th><th>Products and category</th><th>Total</th><th>Status</th></tr>
                        </thead>
                        <tbody>
                            {orders.map((order) => (
                                <tr key={order.id}>
                                    <td>#{order.id}<br />{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
                                    <td>
                                        <UserInfo user={order.user} /><br />
                                        Deliver to: {order.address} ({order.phone})
                                    </td>
                                    <td>
                                        {order.orderItems.map((item) => (
                                            <div key={item.id}>
                                                {item.product.name} × {item.quantity} ({item.product.category.categoryName})
                                            </div>
                                        ))}
                                    </td>
                                    <td>{formatPrice(order.totalAmount)}</td>
                                    <td>
                                        <input
                                            type="date"
                                            aria-label={`Expected delivery date of order ${order.id}`}
                                            value={dates[order.id] ?? order.deliveryDate?.slice(0, 10) ?? ""}
                                            onChange={(e) => setDates({ ...dates, [order.id]: e.target.value })}
                                        /><br />
                                        <select
                                            aria-label={`Status of order ${order.id}`}
                                            value={order.status}
                                            disabled={["DELIVERED", "CANCELLED"].includes(order.status)}
                                            onChange={(e) => changeStatus(order.id, e.target.value)}
                                        >
                                            {STATUSES.map((s) => <option key={s}>{s}</option>)}
                                        </select>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <table className="admin__table">
                        <thead>
                            <tr><th>Customer</th><th>Product</th><th>Category</th><th>Quantity</th><th>Price</th></tr>
                        </thead>
                        <tbody>
                            {cartItems.map((item) => (
                                <tr key={item.id}>
                                    <td><UserInfo user={item.user} /></td>
                                    <td>{item.product.name}</td>
                                    <td>{item.product.category.categoryName}</td>
                                    <td>{item.quantity}</td>
                                    <td>{formatPrice(item.product.price)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    );
}