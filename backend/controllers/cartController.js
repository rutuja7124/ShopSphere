
const prisma = require("../config/db");
const logActivity = require("../utils/logActivity");

// Add product to cart
const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;
        const userId = req.user.id;

        if (!productId || !Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Valid productId and quantity are required"
            });
        }

        const product = await prisma.product.findFirst({
            where: {
                id: Number(productId),
                isActive: true
            }
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        if (product.stock < quantity) {
            return res.status(400).json({
                success: false,
                message: "Insufficient stock"
            });
        }

        const existingItem = await prisma.cartItem.findUnique({
            where: {
                userId_productId: {
                    userId,
                    productId: Number(productId)
                }
            }
        });

        const newQuantity = (existingItem?.quantity || 0) + quantity;

        if (newQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: "Requested quantity exceeds available stock"
            });
        }

        const cartItem = await prisma.cartItem.upsert({
            where: {
                userId_productId: {
                    userId,
                    productId: Number(productId)
                }
            },
            update: {
                quantity: newQuantity
            },
            create: {
                userId,
                productId: Number(productId),
                quantity
            },
            include: {
                product: true
            }
        });
        await logActivity(
            userId,
            `Added "${product.name}" (qty ${quantity}) to cart`
        );
        res.status(200).json({
            success: true,
            message: "Product added to cart",
            cartItem
        });

    } catch (error) {
        console.error("Add to cart error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to add product to cart"
        });
    }
};

// View cart
const getCart = async (req, res) => {
    try {
        const userId = req.user.id;

        const cartItems = await prisma.cartItem.findMany({
            where: {
                userId,
                product: {
                    isActive: true
                }
            },
            include: {
                product: true
            }
        });

        const totalAmount = cartItems.reduce((total, item) => {
            return total + Number(item.product.price) * item.quantity;
        }, 0);

        res.status(200).json({
            success: true,
            cartItems,
            totalItems: cartItems.reduce(
                (total, item) => total + item.quantity, 0
            ),
            totalAmount: Number(totalAmount.toFixed(2))
        });

    } catch (error) {
        console.error("Get cart error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch cart"
        });
    }
};

// Update cart quantity
const updateCartItem = async (req, res) => {
    try {
        const userId = req.user.id;
        const cartItemId = Number(req.params.id);
        const { quantity } = req.body;

        if (!Number.isInteger(cartItemId) || cartItemId < 1 ||
            !Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Valid cart item ID and quantity are required"
            });
        }

        const item = await prisma.cartItem.findFirst({
            where: {
                id: cartItemId,
                userId
            },
            include: {
                product: true
            }
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        if (!item.product.isActive || quantity > item.product.stock) {
            return res.status(400).json({
                success: false,
                message: "Product is unavailable or stock is insufficient"
            });
        }

        const updatedItem = await prisma.cartItem.update({
            where: {
                id: cartItemId
            },
            data: {
                quantity
            },
            include: {
                product: true
            }
        });

        res.status(200).json({
            success: true,
            message: "Cart quantity updated",
            cartItem: updatedItem
        });

    } catch (error) {
        console.error("Update cart error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update cart"
        });
    }
};

// Remove one item
const removeCartItem = async (req, res) => {
    try {
        const userId = req.user.id;
        const cartItemId = Number(req.params.id);

        if (!Number.isInteger(cartItemId) || cartItemId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID"
            });
        }

        const item = await prisma.cartItem.findFirst({
            where: {
                id: cartItemId,
                userId
            }
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        await prisma.cartItem.delete({
            where: {
                id: cartItemId
            }
        });

        res.status(200).json({
            success: true,
            message: "Product removed from cart"
        });

    } catch (error) {
        console.error("Remove cart item error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to remove cart item"
        });
    }
};

// Clear entire cart
const clearCart = async (req, res) => {
    try {
        await prisma.cartItem.deleteMany({
            where: {
                userId: req.user.id
            }
        });

        res.status(200).json({
            success: true,
            message: "Cart cleared successfully"
        });

    } catch (error) {
        console.error("Clear cart error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to clear cart"
        });
    }
};

module.exports = {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart
};
