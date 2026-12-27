"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProductImage from "../../../components/ProductImage";
import { apiFetch } from "../../../lib/api";
import { getUser, clearUser } from "../../../lib/auth";
import { formatPrice } from "../../../lib/Format";

const STEPS = ["Placed", "Confirmed", "Shipped", "Delivered"];

// Which step of the tracker each backend status belongs to
const STEP_INDEX = { PENDING: 0, CONFIRMED: 1, PROCESSING: 1, SHIPPED: 2, DELIVERED: 3 };

const STATUS_LABEL = {
    PENDING: "Order placed",
    CONFIRMED: "Confirmed",
    PROCESSING: "Processing",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled"
};

const FILTERS = [
    { key: "all", label: "All orders", test: () => true },
    {
        key: "active",
        label: "In progress",
        test: (order) => ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(order.status)
    },
    { key: "delivered", label: "Delivered", test: (order) => order.status === "DELIVERED" },
    { key: "cancelled", label: "Cancelled", test: (order) => order.status === "CANCELLED" }
];

function formatDate(value) {
    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata"
    });
}

// One plain sentence that tells the customer where the order stands
function statusMessage(order) {
    switch (order.status) {
        case "PENDING":
            return "We have received your order. You will get an email with the expected delivery date once it is confirmed.";
        case "CONFIRMED":
        case "PROCESSING":
            return order.deliveryDate
                ? `Expected delivery by ${formatDate(order.deliveryDate)}`
                : "Your order is confirmed.";
        case "SHIPPED":
            return order.deliveryDate
                ? `On its way. Expected delivery by ${formatDate(order.deliveryDate)}`
                : "Your order has been shipped.";
        case "DELIVERED":
            return `Delivered on ${formatDate(order.deliveredAt || order.updatedAt)}`;
        case "CANCELLED":
            return "This order was cancelled.";
        default:
            return "";
    }
}

function OrderCard({ order }) {
    const current = STEP_INDEX[order.status];
    const delivered = order.status === "DELIVERED";

    return (
        <li>
            <article className="order">
                <header className="order__head">
                    <dl className="order__meta">
                        <div>
                            <dt>Order placed</dt>
                            <dd>{formatDate(order.createdAt)}</dd>
                        </div>
                        <div>
                            <dt>Total</dt>
                            <dd>{formatPrice(order.totalAmount)}</dd>
                        </div>
                        <div>
                            <dt>Payment</dt>
                            <dd>Cash on delivery</dd>
                        </div>
                    </dl>

                    <div className="order__id">
                        <span>Order #{order.id}</span>
                        <span className={`badge badge--${order.status.toLowerCase()}`}>
                            {STATUS_LABEL[order.status] || order.status}
                        </span>
                    </div>
                </header>

                <div className="order__body">
                    <p className="order__status">{statusMessage(order)}</p>
                    <p className="order__to">Delivering to: {order.address}</p>

                    {current !== undefined && (
                        <ol className="track" aria-label="Order progress">
                            {STEPS.map((label, index) => {
                                const state =
                                    delivered || index < current
                                        ? "done"
                                        : index === current
                                          ? "current"
                                          : "todo";

                                return (
                                    <li
                                        key={label}
                                        className="track__step"
                                        data-state={state}
                                        data-link={delivered || index < current ? "done" : undefined}
                                        aria-current={state === "current" ? "step" : undefined}
                                    >
                                        {label}
                                    </li>
                                );
                            })}
                        </ol>
                    )}

                    <ul className="oitems">
                        {order.orderItems.map((line) => (
                            <li className="oline" key={line.id}>
                                <Link
                                    href={`/products/${line.product.id}`}
                                    className="oline__img"
                                    tabIndex={-1}
                                    aria-hidden="true"
                                >
                                    <ProductImage src={line.product.imageUrl} alt={line.product.name} />
                                </Link>

                                <div>
                                    <Link href={`/products/${line.product.id}`} className="oline__name">
                                        {line.product.name}
                                    </Link>
                                    <p className="oline__sub">
                                        Quantity: {line.quantity} at {formatPrice(line.price)} each
                                    </p>
                                </div>

                                <span className="oline__price">
                                    {formatPrice(Number(line.price) * line.quantity)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </article>
        </li>
    );
}

export default function OrdersPage() {
    const [status, setStatus] = useState("loading"); // loading | guest | error | ready
    const [orders, setOrders] = useState([]);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("all");

    const load = useCallback(async () => {
        setStatus("loading");

        if (!getUser()) {
            setStatus("guest");
            return;
        }

        try {
            const data = await apiFetch("/orders/my-orders");
            setOrders(data.orders);
            setStatus("ready");
        } catch (err) {
            if (err.status === 401) {
                clearUser();
                setStatus("guest");
            } else {
                setError(err.message);
                setStatus("error");
            }
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    if (status === "loading") {
        return <p className="cart-status">Loading your orders...</p>;
    }

    if (status === "guest") {
        return (
            <div className="empty">
                <h1 className="empty__title">Sign in to see your orders</h1>
                <p>Your order history is saved to your account.</p>
                <div className="empty__action">
                    <Link href="/login" className="btn">
                        Sign in
                    </Link>
                </div>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className="empty">
                <div className="notice" role="alert">
                    {error || "We could not load your orders."}
                </div>
                <div className="empty__action">
                    <button type="button" className="btn" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (orders.length === 0) {
        return (
            <div className="empty">
                <h1 className="empty__title">No orders yet</h1>
                <p>When you place an order, you can follow it here.</p>
                <div className="empty__action">
                    <Link href="/products" className="btn">
                        Start shopping
                    </Link>
                </div>
            </div>
        );
    }

    const activeFilter = FILTERS.find((item) => item.key === filter) || FILTERS[0];
    const visible = orders.filter(activeFilter.test);

    return (
        <>
            <div className="page-head">
                <h1 className="page-head__title">Your orders</h1>
                <p className="page-head__count">
                    {orders.length} {orders.length === 1 ? "order" : "orders"}
                </p>
            </div>

            <div className="filters" role="group" aria-label="Filter orders">
                {FILTERS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        className="chip"
                        aria-pressed={filter === item.key}
                        onClick={() => setFilter(item.key)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {visible.length === 0 ? (
                <div className="empty">No orders in this view.</div>
            ) : (
                <ul className="olist">
                    {visible.map((order) => (
                        <OrderCard key={order.id} order={order} />
                    ))}
                </ul>
            )}
        </>
    );
}
