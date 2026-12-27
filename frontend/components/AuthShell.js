import Link from "next/link";
import "./auth.css";

function Logo() {
    return (
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="13" fill="none" stroke="#F4A300" strokeWidth="2.5" />
            <ellipse cx="16" cy="16" rx="13" ry="5.5" fill="none" stroke="#EAF3F4" strokeWidth="2" />
            <circle cx="16" cy="16" r="3.2" fill="#F4A300" />
        </svg>
    );
}

// Simple friendly shopping bag, drawn with plain SVG shapes
function BagIllustration() {
    return (
        <svg className="auth-art" viewBox="0 0 320 320" aria-hidden="true">
            <circle cx="160" cy="160" r="150" fill="#14586A" opacity="0.45" />
            <circle cx="160" cy="160" r="108" fill="#14586A" />

            <circle cx="58" cy="92" r="9" fill="#F4A300" />
            <circle cx="268" cy="70" r="6" fill="#EAF3F4" opacity="0.7" />
            <circle cx="276" cy="238" r="11" fill="#EAF3F4" opacity="0.22" />
            <circle cx="44" cy="226" r="6" fill="#F4A300" opacity="0.7" />

            <path
                d="M100 130h120l10 120a12 12 0 0 1-12 13H102a12 12 0 0 1-12-13z"
                fill="#F4A300"
            />
            <path
                d="M130 130v-14a30 30 0 0 1 60 0v14"
                fill="none"
                stroke="#EAF3F4"
                strokeWidth="9"
                strokeLinecap="round"
            />
            <circle cx="140" cy="190" r="6" fill="#0B3C49" />
            <circle cx="180" cy="190" r="6" fill="#0B3C49" />
            <path
                d="M138 212q22 20 44 0"
                fill="none"
                stroke="#0B3C49"
                strokeWidth="8"
                strokeLinecap="round"
            />
        </svg>
    );
}

export default function AuthShell({ children }) {
    return (
        <div className="auth-root">
            <aside className="auth-panel">
                <Link href="/" className="auth-brand">
                    <Logo />
                    ShopSphere
                </Link>

                <div className="auth-art-wrap">
                    <BagIllustration />
                </div>
            </aside>

            <main className="auth-main">
                <div className="auth-form-wrap">{children}</div>
            </main>
        </div>
    );
}
