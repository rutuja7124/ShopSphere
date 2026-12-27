"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "../lib/api";
import { getUser, clearUser } from "../lib/auth";

function Logo() {
    return (
        <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="none" stroke="#F4A300" strokeWidth="2.5" />
            <ellipse cx="16" cy="16" rx="13" ry="5.5" fill="none" stroke="#EAF3F4" strokeWidth="2" />
            <circle cx="16" cy="16" r="3.2" fill="#F4A300" />
        </svg>
    );
}

function SearchIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
        </svg>
    );
}

function CartIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="20" r="1.5" />
            <circle cx="18" cy="20" r="1.5" />
            <path d="M2 3h3l2.6 12.4a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6" />
        </svg>
    );
}

export default function Navbar({ categories = [] }) {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [cartCount, setCartCount] = useState(0);
    const [query, setQuery] = useState("");
    const [categoryId, setCategoryId] = useState("");

    // Reads the cart size from the backend (only works when logged in)
    const loadCart = useCallback(async () => {
        if (!getUser()) {
            setCartCount(0);
            return;
        }

        try {
            const data = await apiFetch("/cart");
            setCartCount(data.totalItems || 0);
        } catch (error) {
            // Token expired: forget the stale user
            if (error.status === 401) {
                clearUser();
                setUser(null);
                setCartCount(0);
            }
        }
    }, []);

    useEffect(() => {
        setUser(getUser());
        loadCart();

        // ProductCard fires this event after "Add to cart"
        window.addEventListener("cart-updated", loadCart);
        return () => window.removeEventListener("cart-updated", loadCart);
    }, [loadCart]);

    function handleSearch(event) {
        event.preventDefault();

        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (categoryId) params.set("categoryId", categoryId);

        const text = params.toString();
        router.push(text ? `/products?${text}` : "/products");
    }

    async function handleLogout() {
        try {
            await apiFetch("/auth/logout", { method: "POST" });
        } catch {
            // even if the request fails, clear the local copy
        }

        clearUser();
        setUser(null);
        setCartCount(0);
        router.push("/login");
        router.refresh();
    }

    const firstName = user?.name ? user.name.split(" ")[0] : "";

    return (
        <header className="nav">
            <div className="nav__top">
                <Link href="/" className="nav__brand">
                    <Logo />
                    ShopSphere
                </Link>

                <form className="nav__search" onSubmit={handleSearch} role="search">
                    <label htmlFor="nav-category" className="sr-only">
                        Category
                    </label>
                    <select
                        id="nav-category"
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                    >
                        <option value="">All</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.categoryName}
                            </option>
                        ))}
                    </select>

                    <label htmlFor="nav-search" className="sr-only">
                        Search products
                    </label>
                    <input
                        id="nav-search"
                        type="search"
                        placeholder="Search products"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />

                    <button type="submit" aria-label="Search">
                        <SearchIcon />
                    </button>
                </form>

                <nav className="nav__actions" aria-label="Account">
                    {user ? (
                        <div className="nav__user">
                            <span className="nav__hello">Hello, {firstName}</span>
                            <button type="button" className="nav__btn" onClick={handleLogout}>
                                Sign out
                            </button>
                        </div>
                    ) : (
                        <Link href="/login" className="nav__link">
                            Sign in
                        </Link>
                    )}

                    <Link href="/orders" className="nav__link nav__link--orders">
                        Orders
                    </Link>

                    <Link
                        href="/cart"
                        className="nav__link nav__cart"
                        aria-label={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                    >
                        <CartIcon />
                        {cartCount > 0 && <span className="nav__badge">{cartCount}</span>}
                        <span className="nav__cart-label">Cart</span>
                    </Link>
                </nav>
            </div>

            <nav className="nav__cats" aria-label="Categories">
                <div className="nav__cats-inner">
                    <Link href="/products">All products</Link>
                    {categories.map((category) => (
                        <Link key={category.id} href={`/products?categoryId=${category.id}`}>
                            {category.categoryName}
                        </Link>
                    ))}
                    {user?.role === "ADMIN" && (
                        <Link href="/admin" className="nav__admin">
                            Admin panel
                        </Link>
                    )}
                </div>
            </nav>
        </header>
    );
}
