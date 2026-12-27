import Link from "next/link";

export default function Footer({ categories = [] }) {
    return (
        <footer className="footer">
            <div className="footer__top">
                <a href="#top">Back to top</a>
            </div>

            <div className="footer__inner">
                <div>
                    <h2>ShopSphere</h2>
                    <p>Simple online shopping with cash on delivery and an email for every order update.</p>
                </div>

                <div>
                    <h2>Shop</h2>
                    <ul>
                        <li>
                            <Link href="/products">All products</Link>
                        </li>
                        {categories.slice(0, 5).map((category) => (
                            <li key={category.id}>
                                <Link href={`/products?categoryId=${category.id}`}>{category.categoryName}</Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h2>Your account</h2>
                    <ul>
                        <li>
                            <Link href="/login">Sign in</Link>
                        </li>
                        <li>
                            <Link href="/register">Create account</Link>
                        </li>
                        <li>
                            <Link href="/orders">Your orders</Link>
                        </li>
                        <li>
                            <Link href="/cart">Cart</Link>
                        </li>
                    </ul>
                </div>
            </div>

            <p className="footer__copy">© 2026 ShopSphere</p>
        </footer>
    );
}
