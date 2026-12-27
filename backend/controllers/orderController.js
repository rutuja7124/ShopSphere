
const prisma = require("../config/db");
const { Prisma } = require("@prisma/client");
const { sendAdminNewOrderEmail } =
    require("../services/emailservice");
const logActivity = require("../utils/logActivity");
// ==========================================
// PLACE A NEW ORDER
// ==========================================
const placeOrder = async (req, res) => {
    try {
        const userId = req.user.id;
        const { address, phone } = req.body;

        // Validate checkout details
        if (
            !address ||
            typeof address !== "string" ||
            !address.trim() ||
            !phone ||
            typeof phone !== "string" ||
            !phone.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Delivery address and phone number are required"
            });
        }

        // Create order using Prisma transaction
        const order = await prisma.$transaction(async (tx) => {

            // Fetch customer's cart
            const cartItems = await tx.cartItem.findMany({
                where: { userId },
                include: {
                    product: true
                }
            });

            // Check empty cart
            if (cartItems.length === 0) {
                throw new Error("Your cart is empty");
            }

            // Calculate total amount
            let totalAmount = new Prisma.Decimal(0);

            for (const item of cartItems) {

                if (!item.product.isActive) {
                    throw new Error(
                        `${item.product.name} is no longer available`
                    );
                }

                if (item.quantity > item.product.stock) {
                    throw new Error(
                        `Insufficient stock for ${item.product.name}`
                    );
                }

                totalAmount = totalAmount.plus(
                    item.product.price.mul(item.quantity)
                );
            }

            // Reduce product stock safely
            for (const item of cartItems) {

                const stockUpdate = await tx.product.updateMany({
                    where: {
                        id: item.productId,
                        isActive: true,
                        stock: {
                            gte: item.quantity
                        }
                    },
                    data: {
                        stock: {
                            decrement: item.quantity
                        }
                    }
                });

                if (stockUpdate.count !== 1) {
                    throw new Error(
                        `Stock changed for ${item.product.name}. Please try again.`
                    );
                }
            }

            // Create order and order items
            const newOrder = await tx.order.create({
                data: {
                    userId,
                    totalAmount,
                    address: address.trim(),
                    phone: phone.trim(),
                    paymentMethod: "COD",
                    status: "PENDING",

                    orderItems: {
                        create: cartItems.map((item) => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            price: item.product.price
                        }))
                    }
                },
                include: {
                    orderItems: {
                        include: {
                            product: true
                        }
                    }
                }
            });

            // Clear customer's cart
            await tx.cartItem.deleteMany({
                where: { userId }
            });

            return newOrder;
        });
        await logActivity(
            userId,
            `Placed order #${order.id} (₹${Number(order.totalAmount).toFixed(2)})`
        );
        // ==========================================
// SEND ADMIN EMAIL AFTER ORDER CREATION
// ==========================================

        try {
            const customer = await prisma.user.findUnique({
                where: {
                    id: userId
                },
                select: {
                    name: true,
                    email: true
                }
            });

            if (customer) {
                const adminEmailSent =
                    await sendAdminNewOrderEmail(order, customer);

                console.log(
                    "Admin new order email:",
                    adminEmailSent ? "SENT" : "FAILED"
                );

            } else {
                console.error(
                    "Customer not found for admin notification"
                );
            }

        } catch (emailError) {
            console.error(
                "Admin order email failed:",
                emailError
            );
        }
        

        // Return successful order response
        return res.status(201).json({
            success: true,
            message: "Order placed successfully",
            order
        });

    } catch (error) {

        console.error("Place order error:", error);

        const clientErrors = [
            "Your cart is empty"
        ];

        if (
            clientErrors.includes(error.message) ||
            error.message.includes("Insufficient stock") ||
            error.message.includes("no longer available") ||
            error.message.includes("Stock changed")
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to place order. Please try again."
        });
    }
};


// ==========================================
// GET ALL ORDERS OF LOGGED-IN CUSTOMER
// ==========================================
const getMyOrders = async (req, res) => {
    try {

        const orders = await prisma.order.findMany({
            where: {
                userId: req.user.id
            },
            include: {
                orderItems: {
                    include: {
                        product: true
                    }
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {

        console.error("Get orders error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch orders"
        });
    }
};


// ==========================================
// GET SINGLE ORDER BY ID
// ==========================================
const getOrderById = async (req, res) => {
    try {

        const orderId = Number(req.params.id);

        // Validate order ID
        if (!Number.isInteger(orderId) || orderId < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        // Find order belonging to logged-in customer
        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                userId: req.user.id
            },
            include: {
                orderItems: {
                    include: {
                        product: true
                    }
                }
            }
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {

        console.error("Get order details error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch order details"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
    placeOrder,
    getMyOrders,
    getOrderById
};
