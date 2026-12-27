import Link from "next/link";
import ProductCard from "../../components/ProductCard";
import ProductImage from "../../components/ProductImage";
import { API_URL } from "../../lib/api";
import { formatPrice } from "../../lib/Format";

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

export default async function HomePage() {
    const [categoryData, latestData] = await Promise.all([
        getJson("/categories"),
        getJson("/products")
    ]);

    const categories = categoryData?.categories || [];
    const latest = latestData?.products || [];
    const backendDown = !categoryData && !latestData;

    // "Popular in ..." rows for up to 3 categories that have products
    const featured = categories.filter((category) => category.productCount > 0).slice(0, 3);
    const rows = await Promise.all(
        featured.map(async (category) => {
            const data = await getJson(`/products?categoryId=${category.id}&limit=4`);
            return { category, products: data?.products || [] };
        })
    );

    const tiles = latest.slice(0, 4);

    return (
        <>
            {backendDown && (
                <div className="notice" role="alert">
                    We couldn&apos;t load the store. Check that the backend is running on port 5000.
                </div>
            )}

            <section className={`hero${tiles.length ? "" : " hero--solo"}`}>
                <div>
                    <h1>Find what you need. Get it delivered.</h1>
                    <p>Pay cash on delivery and get your expected delivery date by email.</p>

                    <div className="hero__actions">
                        <a href="/products" className="btn">
                            Shop all products
                        </a>
                        {categories.length > 0 && (
                            <a href="#categories" className="btn btn--ghost">
                                Browse categories
                            </a>
                        )}
                    </div>
                </div>

                {tiles.length > 0 && (
                    <div className="hero__mosaic">
                        {tiles.map((product) => (
                            <Link key={product.id} href={`/products/${product.id}`} className="hero__tile">
                                <ProductImage src={product.imageUrl} alt={product.name} />
                                <span className="hero__tile-label">
                                    <span>{product.name}</span>
                                    <span>{formatPrice(product.price)}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </section>

            <ul className="perks">
                <li>
                    <strong>Cash on delivery</strong>
                    Pay when your order arrives.
                </li>
                <li>
                    <strong>Delivery date by email</strong>
                    We email you once your order is confirmed.
                </li>
                <li>
                    <strong>All orders in one place</strong>
                    Check the status of every order from your account.
                </li>
            </ul>

            {categories.length > 0 && (
                <section className="section" id="categories">
                    <div className="section__head">
                        <h2 className="section__title">Shop by category</h2>
                    </div>

                    <div className="cat-strip">
                        {categories.map((category) => (
                            <Link
                                key={category.id}
                                href={`/products?categoryId=${category.id}`}
                                className="cat-tile"
                            >
                                <span className="cat-tile__img">
                                    <ProductImage src={category.imageUrl} alt={category.categoryName} />
                                </span>
                                <span className="cat-tile__name">{category.categoryName}</span>
                                <span className="cat-tile__count">
                                    {category.productCount} {category.productCount === 1 ? "item" : "items"}
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section className="section">
                <div className="section__head">
                    <h2 className="section__title">New arrivals</h2>
                    {latest.length > 0 && (
                        <Link href="/products" className="section__link">
                            See all products
                        </Link>
                    )}
                </div>

                {latest.length > 0 ? (
                    <div className="grid">
                        {latest.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                ) : (
                    !backendDown && (
                        <div className="empty">
                            No products yet. Sign in as admin and add the first products.
                        </div>
                    )
                )}
            </section>

            {rows
                .filter((row) => row.products.length > 0)
                .map(({ category, products }) => (
                    <section className="section" key={category.id}>
                        <div className="section__head">
                            <h2 className="section__title">Popular in {category.categoryName}</h2>
                            <Link href={`/products?categoryId=${category.id}`} className="section__link">
                                See all
                            </Link>
                        </div>

                        <div className="grid">
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    </section>
                ))}
        </>
    );
}
