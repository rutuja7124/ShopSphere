const prisma = require("../config/db");

// GET /api/categories  (public)
// Returns every category with its number of active products and one product image
const getCategories = async (req, res) => {
    try {
        const categories = await prisma.category.findMany({
            orderBy: { categoryName: "asc" },
            include: {
                products: {
                    where: { isActive: true, imageUrl: { not: null } },
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    select: { imageUrl: true }
                },
                _count: {
                    select: { products: { where: { isActive: true } } }
                }
            }
        });

        return res.json({
            success: true,
            categories: categories.map((category) => ({
                id: category.id,
                categoryName: category.categoryName,
                productCount: category._count.products,
                imageUrl: category.products[0]?.imageUrl || null
            }))
        });

    } catch (error) {
        console.error("Get categories error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch categories"
        });
    }
};

// POST /api/categories  (admin only)
const createCategory = async (req, res) => {
    try {
        const name = String(req.body?.categoryName || "").trim();

        if (name.length < 2 || name.length > 60) {
            return res.status(400).json({
                success: false,
                message: "Category name must be 2 to 60 characters"
            });
        }

        const existing = await prisma.category.findUnique({
            where: { categoryName: name }
        });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This category already exists"
            });
        }

        const category = await prisma.category.create({
            data: { categoryName: name }
        });

        return res.status(201).json({
            success: true,
            message: "Category created",
            category
        });

    } catch (error) {
        console.error("Create category error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not create category"
        });
    }
};

module.exports = { getCategories, createCategory };
