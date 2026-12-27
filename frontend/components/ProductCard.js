"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductImage from "./ProductImage";
import { apiFetch } from "../lib/api";
import { getUser, clearUser } from "../lib/auth";
import { formatPrice } from "../lib/Format";

export default function ProductCard({ product }) {
    const router = useRouter();
    const [state, setState] = useState("idle"); // idle | adding | added
    const [error, setError] = useState("");

    const outOfStock = product.stock <= 0;
    const lowStock = product.stock > 0 && product.stock <= 5;

    async function handleAdd() {
        setError("");

        // Not logged in: send the visitor to the login page first
        if (!getUser()) {
            router.push("/login");
            return;
        }

        setState("adding");

        try {
            await apiFetch("/cart/add", {
                method: "POST",
                body: { productId: product.id, quantity: 1 }
            });

            setState("added");
            // Tells the Navbar to refresh the cart count
            window.dispatchEvent(new Event("cart-updated"));
            setTimeout(() => setState("idle"), 2000);
        } catch (err) {
            if (err.status === 401) {
                clearUser();
                router.push("/login");
                return;
            }
            setError(err.message);
            setState("idle");
        }
    }

    const label = outOfStock
        ? "Out of stock"
        : state === "adding"
          ? "Adding..."
          : state === "added"
            ? "Added to cart"
            : "Add to cart";

    return (
        <article className="pcard">
            <Link href={`/products/${product.id}`} className="pcard__media" tabIndex={-1} aria-hidden="true">
                <ProductImage src={product.imageUrl} alt={product.name} />
            </Link>

            <div className="pcard__body">
                {product.category && <span className="pcard__cat">{product.category.categoryName}</span>}

                <Link href={`/products/${product.id}`} className="pcard__name">
                    {product.name}
                </Link>

                <span className="pcard__price">{formatPrice(product.price)}</span>

                {lowStock && <span className="pcard__stock">Only {product.stock} left</span>}

                <div className="pcard__foot">
                    <button
                        type="button"
                        className="pcard__btn"
                        data-state={state}
                        onClick={handleAdd}
                        disabled={outOfStock || state === "adding"}
                    >
                        {label}
                    </button>

                    {error && (
                        <p className="pcard__error" role="alert">
                            {error}
                        </p>
                    )}

                    <p className="sr-only" aria-live="polite">
                        {state === "added" ? `${product.name} added to cart` : ""}
                    </p>
                </div>
            </div>
        </article>
    );
}
