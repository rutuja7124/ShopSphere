"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ProductImage from "../../../components/ProductImage";
import { apiFetch } from "../../../lib/api";
import { getUser, clearUser } from "../../../lib/auth";
import { formatPrice } from "../../../lib/Format";
import "../../../components/shop.css";

const ADDRESS_KEY = "shopsphere_address";
const EMPTY_ADDRESS = { fullName: "", phone: "", pincode: "", line: "", city: "", state: "" };

// Tells the Navbar to refresh the cart count
function notifyCart() {
    window.dispatchEvent(new Event("cart-updated"));
}

function sortItems(list) {
    return [...list].sort((a, b) => a.id - b.id);
}

function validateAddress(address) {
    const found = {};

    if (address.fullName.trim().length < 2) {
        found.fullName = "Enter the full name of the person receiving the order.";
    }
    if (!/^\d{10}$/.test(address.phone.replace(/\s/g, ""))) {
        found.phone = "Enter a 10-digit mobile number.";
    }
    if (!/^\d{6}$/.test(address.pincode.trim())) {
        found.pincode = "Enter a 6-digit PIN code.";
    }
    if (address.line.trim().length < 5) {
        found.line = "Enter your house number, street and area.";
    }
    if (!address.city.trim()) {
        found.city = "Enter your city.";
    }
    if (!address.state.trim()) {
        found.state = "Enter your state.";
    }

    return found;
}

function Field({ name, label, value, onChange, error, autoComplete, inputMode, placeholder, wide }) {
    const id = `addr-${name}`;

    return (
        <div className={`field${wide ? " field--wide" : ""}`}>
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                name={name}
                value={value}
                onChange={onChange}
                autoComplete={autoComplete}
                inputMode={inputMode}
                placeholder={placeholder}
                aria-invalid={error ? "true" : "false"}
                aria-describedby={error ? `${id}-error` : undefined}
            />
            {error && (
                <p className="field__error" id={`${id}-error`}>
                    {error}
                </p>
            )}
        </div>
    );
}

export default function CartPage() {
    const [status, setStatus] = useState("loading"); // loading | guest | error | ready
    const [items, setItems] = useState([]);
    const [busyId, setBusyId] = useState(null);
    const [cartError, setCartError] = useState("");
    const [address, setAddress] = useState(EMPTY_ADDRESS);
    const [errors, setErrors] = useState({});
    const [placing, setPlacing] = useState(false);
    const [placeError, setPlaceError] = useState("");
    const [placed, setPlaced] = useState(null);

    const refreshItems = useCallback(async () => {
        const cart = await apiFetch("/cart");
        setItems(sortItems(cart.cartItems));
    }, []);

    const load = useCallback(async () => {
        setStatus("loading");

        if (!getUser()) {
            setStatus("guest");
            return;
        }

        try {
            const [cart, profile] = await Promise.all([
                apiFetch("/cart"),
                apiFetch("/auth/profile").catch(() => null)
            ]);

            setItems(sortItems(cart.cartItems));

            // Prefill: last used address, otherwise the name and phone from the profile
            let saved = null;
            try {
                saved = JSON.parse(localStorage.getItem(ADDRESS_KEY));
            } catch {
                saved = null;
            }

            setAddress({
                ...EMPTY_ADDRESS,
                fullName: profile?.user?.name || "",
                phone: profile?.user?.phone || "",
                ...(saved || {})
            });

            setStatus("ready");
        } catch (error) {
            if (error.status === 401) {
                clearUser();
                setStatus("guest");
            } else {
                setCartError(error.message);
                setStatus("error");
            }
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    function handleError(error) {
        if (error.status === 401) {
            clearUser();
            setStatus("guest");
        } else {
            setCartError(error.message);
        }
    }

    async function changeQuantity(item, quantity) {
        if (quantity < 1 || quantity > item.product.stock) return;

        setBusyId(item.id);
        setCartError("");

        try {
            const data = await apiFetch(`/cart/${item.id}`, {
                method: "PUT",
                body: { quantity }
            });
            setItems((current) => current.map((entry) => (entry.id === item.id ? data.cartItem : entry)));
            notifyCart();
        } catch (error) {
            handleError(error);
        } finally {
            setBusyId(null);
        }
    }

    async function removeItem(item) {
        setBusyId(item.id);
        setCartError("");

        try {
            await apiFetch(`/cart/${item.id}`, { method: "DELETE" });
            setItems((current) => current.filter((entry) => entry.id !== item.id));
            notifyCart();
        } catch (error) {
            handleError(error);
        } finally {
            setBusyId(null);
        }
    }

    async function clearCart() {
        if (!window.confirm("Remove every item from your cart?")) return;

        setCartError("");

        try {
            await apiFetch("/cart", { method: "DELETE" });
            setItems([]);
            notifyCart();
        } catch (error) {
            handleError(error);
        }
    }

    function updateAddress(event) {
        const { name, value } = event.target;
        setAddress((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    }

    async function placeOrder() {
        setPlaceError("");

        if (problem) {
            setPlaceError("Remove the out-of-stock items or lower their quantity before ordering.");
            return;
        }

        const found = validateAddress(address);
        setErrors(found);

        const firstInvalid = Object.keys(found)[0];
        if (firstInvalid) {
            document.getElementById(`addr-${firstInvalid}`)?.focus();
            return;
        }

        setPlacing(true);

        const fullAddress = `${address.fullName.trim()}, ${address.line.trim()}, ${address.city.trim()}, ${address.state.trim()} - ${address.pincode.trim()}`;

        try {
            const data = await apiFetch("/orders/checkout", {
                method: "POST",
                body: { address: fullAddress, phone: address.phone.replace(/\s/g, "") }
            });

            try {
                localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
            } catch {
                // storage unavailable, the order still went through
            }

            setPlaced({ order: data.order, address: fullAddress });
            setItems([]);
            notifyCart();
            window.scrollTo({ top: 0 });
        } catch (error) {
            if (error.status === 401) {
                clearUser();
                setStatus("guest");
            } else {
                setPlaceError(error.message);
                // Stock may have changed, so show the latest cart
                try {
                    await refreshItems();
                } catch {
                    // ignore
                }
            }
        } finally {
            setPlacing(false);
        }
    }

    // ----- Totals -----
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);
    const problem = items.some((item) => item.product.stock <= 0 || item.quantity > item.product.stock);

    // ----- Screens -----
    if (status === "loading") {
        return <p className="cart-status">Loading your cart...</p>;
    }

    if (status === "guest") {
        return (
            <div className="empty">
                <h1 className="empty__title">Sign in to see your cart</h1>
                <p>Your cart is saved to your account, so you can pick up where you left off.</p>
                <div className="empty__action">
                    <Link href="/login" className="btn">
                        Sign in
                    </Link>
                </div>
                <div className="empty__action">
                    <Link href="/register" className="section__link">
                        Create an account
                    </Link>
                </div>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className="empty">
                <div className="notice" role="alert">
                    {cartError || "We could not load your cart."}
                </div>
                <div className="empty__action">
                    <button type="button" className="btn" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (placed) {
        const { order } = placed;

        return (
            <div className="done">
                <div className="done__mark" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                </div>
                <h1>Order placed</h1>
                <p className="done__lead">
                    Thank you. Your order number is <strong>#{order.id}</strong>. We will email you the
                    expected delivery date as soon as your order is confirmed.
                </p>

                <ul className="done__list">
                    {order.orderItems.map((line) => (
                        <li key={line.id}>
                            <span>
                                {line.product.name} × {line.quantity}
                            </span>
                            <span>{formatPrice(Number(line.price) * line.quantity)}</span>
                        </li>
                    ))}
                    <li className="done__total">
                        <span>Total to pay on delivery</span>
                        <span>{formatPrice(order.totalAmount)}</span>
                    </li>
                </ul>

                <div className="done__meta">
                    <div>
                        <h2>Delivery address</h2>
                        <p>{placed.address}</p>
                    </div>
                    <div>
                        <h2>Payment</h2>
                        <p>Cash on delivery</p>
                    </div>
                </div>

                <div className="done__actions">
                    <Link href="/" className="btn">
                        Continue shopping
                    </Link>
                    <Link href="/orders" className="section__link">
                        View your orders
                    </Link>
                </div>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="empty">
                <h1 className="empty__title">Your cart is empty</h1>
                <p>Add something you like and it will show up here.</p>
                <div className="empty__action">
                    <Link href="/products" className="btn">
                        Shop products
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="page-head">
                <h1 className="page-head__title">Your cart</h1>
                <p className="page-head__count">
                    {totalItems} {totalItems === 1 ? "item" : "items"}
                </p>
            </div>

            {cartError && (
                <div className="notice" role="alert">
                    {cartError}
                </div>
            )}

            <div className="cart-layout">
                <div className="cart-main">
                    {/* ---- Items ---- */}
                    <section className="panel" aria-labelledby="items-title">
                        <div className="panel__head">
                            <h2 className="panel__title" id="items-title">
                                Items in your cart
                            </h2>
                            <button type="button" className="linkbtn" onClick={clearCart}>
                                Clear cart
                            </button>
                        </div>

                        <ul className="clist">
                            {items.map((item) => {
                                const { product } = item;
                                const price = Number(product.price);
                                const busy = busyId === item.id;
                                const soldOut = product.stock <= 0;
                                const tooMany = !soldOut && item.quantity > product.stock;

                                return (
                                    <li className="citem" key={item.id}>
                                        <Link href={`/products/${product.id}`} className="citem__img" tabIndex={-1} aria-hidden="true">
                                            <ProductImage src={product.imageUrl} alt={product.name} />
                                        </Link>

                                        <div className="citem__info">
                                            <Link href={`/products/${product.id}`} className="citem__name">
                                                {product.name}
                                            </Link>
                                            <p className="citem__unit">{formatPrice(price)} each</p>

                                            {soldOut && (
                                                <p className="citem__warn">Out of stock. Remove it to continue.</p>
                                            )}
                                            {tooMany && (
                                                <p className="citem__warn">
                                                    Only {product.stock} in stock. Lower the quantity to continue.
                                                </p>
                                            )}
                                            {!soldOut && !tooMany && product.stock <= 5 && (
                                                <p className="citem__warn">Only {product.stock} left</p>
                                            )}

                                            <div className="citem__actions">
                                                <div className="qty" role="group" aria-label={`Quantity for ${product.name}`}>
                                                    <button
                                                        type="button"
                                                        aria-label="Decrease quantity"
                                                        onClick={() => changeQuantity(item, item.quantity - 1)}
                                                        disabled={busy || item.quantity <= 1}
                                                    >
                                                        −
                                                    </button>
                                                    <span aria-live="polite">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        aria-label="Increase quantity"
                                                        onClick={() => changeQuantity(item, item.quantity + 1)}
                                                        disabled={busy || item.quantity >= product.stock}
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="linkbtn"
                                                    onClick={() => removeItem(item)}
                                                    disabled={busy}
                                                    aria-label={`Remove ${product.name} from cart`}
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        </div>

                                        <p className="citem__total">{formatPrice(price * item.quantity)}</p>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    {/* ---- Delivery address ---- */}
                    <section className="panel" aria-labelledby="address-title">
                        <h2 className="panel__title" id="address-title">
                            Delivery address
                        </h2>

                        <div className="form-grid">
                            <Field
                                name="fullName"
                                label="Full name"
                                value={address.fullName}
                                onChange={updateAddress}
                                error={errors.fullName}
                                autoComplete="name"
                            />
                            <Field
                                name="phone"
                                label="Mobile number"
                                value={address.phone}
                                onChange={updateAddress}
                                error={errors.phone}
                                autoComplete="tel"
                                inputMode="numeric"
                                placeholder="10-digit number"
                            />
                            <Field
                                name="pincode"
                                label="PIN code"
                                value={address.pincode}
                                onChange={updateAddress}
                                error={errors.pincode}
                                autoComplete="postal-code"
                                inputMode="numeric"
                                placeholder="6 digits"
                            />
                            <Field
                                name="line"
                                label="House number, street and area"
                                value={address.line}
                                onChange={updateAddress}
                                error={errors.line}
                                autoComplete="street-address"
                                wide
                            />
                            <Field
                                name="city"
                                label="City"
                                value={address.city}
                                onChange={updateAddress}
                                error={errors.city}
                                autoComplete="address-level2"
                            />
                            <Field
                                name="state"
                                label="State"
                                value={address.state}
                                onChange={updateAddress}
                                error={errors.state}
                                autoComplete="address-level1"
                            />
                        </div>
                    </section>

                    {/* ---- Payment ---- */}
                    <section className="panel" aria-labelledby="payment-title">
                        <h2 className="panel__title" id="payment-title">
                            Payment method
                        </h2>

                        <fieldset className="pay">
                            <legend className="sr-only">Choose how you will pay</legend>

                            <label className="pay__opt pay__opt--on">
                                <input type="radio" name="payment" value="COD" defaultChecked />
                                <span>
                                    <span className="pay__label">Cash on delivery</span>
                                    <span className="pay__hint">Pay in cash when your order arrives.</span>
                                </span>
                            </label>

                            <label className="pay__opt pay__opt--off">
                                <input type="radio" name="payment" value="UPI" disabled />
                                <span>
                                    <span className="pay__label">UPI</span>
                                    <span className="pay__hint">Coming soon</span>
                                </span>
                            </label>

                            <label className="pay__opt pay__opt--off">
                                <input type="radio" name="payment" value="CARD" disabled />
                                <span>
                                    <span className="pay__label">Credit or debit card</span>
                                    <span className="pay__hint">Coming soon</span>
                                </span>
                            </label>
                        </fieldset>
                    </section>
                </div>

                {/* ---- Price details ---- */}
                <aside className="summary" aria-labelledby="summary-title">
                    <h2 id="summary-title">Price details</h2>

                    <dl>
                        <div>
                            <dt>
                                Price ({totalItems} {totalItems === 1 ? "item" : "items"})
                            </dt>
                            <dd>{formatPrice(subtotal)}</dd>
                        </div>
                        <div>
                            <dt>Delivery charges</dt>
                            <dd className="summary__free">Free</dd>
                        </div>
                        <div className="summary__total">
                            <dt>Total amount</dt>
                            <dd>{formatPrice(subtotal)}</dd>
                        </div>
                    </dl>

                    <p className="summary__pay">Payment: cash on delivery</p>

                    {placeError && (
                        <p className="summary__error" role="alert">
                            {placeError}
                        </p>
                    )}

                    <button type="button" className="summary__btn" onClick={placeOrder} disabled={placing}>
                        {placing ? "Placing order..." : "Place order"}
                    </button>

                    <p className="summary__note">
                        You will get an email with the expected delivery date once your order is confirmed.
                    </p>
                </aside>
            </div>
        </>
    );
}
