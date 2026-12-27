import Navbar from "../../components/navbar";
import Footer from "../../components/Footer";
import "../../components/shop.css";
import { API_URL } from "../../lib/api";

// Runs on the server for every request, so the navbar always has fresh categories.
// For production you could cache it: { next: { revalidate: 60 } }
async function getCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`, { cache: "no-store" });
        if (!response.ok) return [];

        const data = await response.json();
        return data.categories || [];
    } catch {
        return [];
    }
}

export default async function ShopLayout({ children }) {
    const categories = await getCategories();

    return (
        <div className="shop-root" id="top">
            <Navbar categories={categories} />
            <main className="shop-main">{children}</main>
            <Footer categories={categories} />
        </div>
    );
}
