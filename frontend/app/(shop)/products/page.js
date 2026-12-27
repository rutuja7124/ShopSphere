import Link from "next/link";
import ProductCard from "../../../components/ProductCard";
import { API_URL } from "../../../lib/api";

export const metadata = { title: "Products" };

// Server-side fetch helper. Returns null if the backend is down.
async function getJson(path) {
    try {
        const response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
        if (!response.ok) return null;
        return await response.json();
    } catch {
        return null;
    }
}

// Builds /products links while keeping the current search and category
function productsUrl({ search, categoryId, page }) {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (categoryId) params.set("categoryId", String(categoryId));
    if (page > 1) params.set("page", String(page));

    const query = params.toString();
    return query ? `/products?${query}` : "/products";
}

export default async function ProductsPage({ searchParams }) {
    const params = await searchParams;
    const search = String(params.search || "").trim();
    const categoryId = Number(params.categoryId) || 0;
    const page = Math.max(1, parseInt(params.page, 10) || 1);

    const query = new URLSearchParams({ page: String(page), limit: "12" });
    if (search) query.set("search", search);
    if (categoryId) query.set("categoryId", String(categoryId));

    const [categoryData, productData] = await Promise.all([
        getJson("/categories"),
        getJson(`/products?${query}`)
    ]);

    const categories = categoryData?.categories || [];
    const products = productData?.products || [];
    const total = productData?.total || 0;
    const totalPages = productData?.totalPages || 0;

    const category = categories.find((item) => item.id === categoryId);

    let title = category ? category.categoryName : "All products";
    if (search) title = `Results for “${search}”`;

    return (
        <>
            <div className="page-head">
                <h1 className="page-head__title">{title}</h1>
                {productData && (
                    <p className="page-head__count">
                        {total} {total === 1 ? "product" : "products"}
                    </p>
                )}
            </div>

            {categories.length > 0 && (
                <nav className="filters" aria-label="Filter by category">
                    <Link
                        href={productsUrl({ search })}
                        className="chip"
                        aria-current={categoryId ? undefined : "page"}
                    >
                        All
                    </Link>
                    {categories.map((item) => (
                        <Link
                            key={item.id}
                            href={productsUrl({ search, categoryId: item.id })}
                            className="chip"
                            aria-current={item.id === categoryId ? "page" : undefined}
                        >
                            {item.categoryName}
                        </Link>
                    ))}
                </nav>
            )}

            {!productData ? (
                <div className="notice" role="alert">
                    We couldn&apos;t load the products. Check that the backend is running on port 5000.
                </div>
            ) : products.length > 0 ? (
                <div className="grid">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            ) : (
                <div className="empty">
                    <h2 className="empty__title">No products found</h2>
                    <p>Try a different word or choose another category.</p>
                    <div className="empty__action">
                        <Link href="/products" className="section__link">
                            See all products
                        </Link>
                    </div>
                </div>
            )}

            {totalPages > 1 && (
                <nav className="pager" aria-label="Pages">
                    {page > 1 && (
                        <Link href={productsUrl({ search, categoryId, page: page - 1 })} className="pager__btn">
                            Previous
                        </Link>
                    )}
                    {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                        <Link
                            key={number}
                            href={productsUrl({ search, categoryId, page: number })}
                            className="pager__btn"
                            aria-current={number === page ? "page" : undefined}
                        >
                            {number}
                        </Link>
                    ))}
                    {page < totalPages && (
                        <Link href={productsUrl({ search, categoryId, page: page + 1 })} className="pager__btn">
                            Next
                        </Link>
                    )}
                </nav>
            )}
        </>
    );
}
