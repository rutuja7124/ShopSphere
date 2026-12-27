"use client";

import { useState } from "react";

// Shows the product photo, or a letter block when there is no image or it fails to load
export default function ProductImage({ src, alt, className = "" }) {
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        return (
            <div className={`pimg pimg--empty ${className}`} role="img" aria-label={alt}>
                {(alt || "?").charAt(0).toUpperCase()}
            </div>
        );
    }

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt={alt}
            className={`pimg ${className}`}
            loading="lazy"
            onError={() => setFailed(true)}
        />
    );
}
