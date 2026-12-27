
const prisma = require("../config/db");

// ADD PRODUCT
const addProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            stock,
            imageUrl,
            categoryId
        } = req.body;

        if (!name || !description || price === undefined || stock === undefined || !categoryId) {
            return res.status(400).json({
                success: false,
                message: "All required product fields must be provided"
            });
        }

        const parsedPrice = Number(price);
        const parsedStock = Number(stock);
        const parsedCategoryId = Number(categoryId);

        if (
            !Number.isFinite(parsedPrice) ||
            parsedPrice <= 0 ||
            !Number.isInteger(parsedStock) ||
            parsedStock < 0 ||
            !Number.isInteger(parsedCategoryId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid price, stock or category"
            });
        }

        const category = await prisma.category.findUnique({
            where: { id: parsedCategoryId }
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        const product = await prisma.product.create({
            data: {
                name: name.trim(),
                description,
                price: parsedPrice,
                stock: parsedStock,
                imageUrl: imageUrl || null,
                categoryId: parsedCategoryId
            }
        });

        return res.status(201).json({
            success: true,
            message: "Product added successfully",
            product
        });

    } catch (error) {
        console.error("Add product error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not add product"
        });
    }
};

// GET ALL PRODUCTS
// GET ALL PRODUCTS (with search, category filter and pagination)
// Example: /api/products?search=mouse&categoryId=2&page=1&limit=12
const getProducts = async (req, res) => {
    try {
        const search = String(req.query.search || "").trim();
        const categoryId = Number(req.query.categoryId);
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));

        const where = { isActive: true };

        if (search) {
            where.OR = [
                { name: { contains: search } },
                { description: { contains: search } }
            ];
        }

        if (Number.isInteger(categoryId) && categoryId > 0) {
            where.categoryId = categoryId;
        }

        const [products, total] = await Promise.all([
            prisma.product.findMany({
                where,
                include: { category: true },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit
            }),
            prisma.product.count({ where })
        ]);

        return res.json({
            success: true,
            count: products.length,
            total,
            page,
            totalPages: Math.ceil(total / limit),
            products
        });

    } catch (error) {
        console.error("Get products error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch products"
        });
    }
};

// GET PRODUCT BY ID
const getProductById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await prisma.product.findFirst({
            where: {
                id,
                isActive: true
            },
            include: {
                category: true
            }
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.json({
            success: true,
            product
        });

    } catch (error) {
        console.error("Get product error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch product"
        });
    }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const {
            name,
            description,
            price,
            stock,
            imageUrl,
            categoryId
        } = req.body;

        const data = {};

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product name"
                });
            }
            data.name = name.trim();
        }

        if (description !== undefined) data.description = description;
        if (imageUrl !== undefined) data.imageUrl = imageUrl;

        if (price !== undefined) {
            const value = Number(price);
            if (!Number.isFinite(value) || value <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid price"
                });
            }
            data.price = value;
        }

        if (stock !== undefined) {
            const value = Number(stock);
            if (!Number.isInteger(value) || value < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid stock"
                });
            }
            data.stock = value;
        }

        if (categoryId !== undefined) {
            const value = Number(categoryId);

            if (!Number.isInteger(value) || value <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID"
                });
            }

            const category = await prisma.category.findUnique({
                where: { id: value }
            });

            if (!category) {
                return res.status(404).json({
                    success: false,
                    message: "Category not found"
                });
            }

            data.categoryId = value;
        }

        const existing = await prisma.product.findFirst({
            where: { id, isActive: true }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        const product = await prisma.product.update({
            where: { id },
            data
        });

        return res.json({
            success: true,
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        console.error("Update product error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not update product"
        });
    }
};

// DELETE PRODUCT (SOFT DELETE)
const deleteProduct = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const existing = await prisma.product.findFirst({
            where: { id, isActive: true }
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        await prisma.product.update({
            where: { id },
            data: { isActive: false }
        });

        return res.json({
            success: true,
            message: "Product removed successfully"
        });

    } catch (error) {
        console.error("Delete product error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not delete product"
        });
    }
};

module.exports = {
    addProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct
};
