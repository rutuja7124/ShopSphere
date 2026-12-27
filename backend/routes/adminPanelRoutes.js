const express = require("express");
const router = express.Router();
const {
    sendCustomerExpectedDateEmail,
    sendCustomerDeliveryEmail
} = require("../services/emailservice");
const prisma = require("../config/db");
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

router.use(authMiddleware, adminMiddleware);

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
const user = { select: { id: true, name: true, email: true, phone: true } }; // never send password
const product = { include: { category: true } };

// Products currently in customers' carts
router.get("/carts", async (req, res) => {
    try {
        const cartItems = await prisma.cartItem.findMany({
            include: { user, product },
            orderBy: { createdAt: "desc" }
        });
        res.json({ success: true, cartItems });
    } catch (error) {
        console.error("Admin carts error:", error);
        res.status(500).json({ success: false, message: "Could not fetch carts" });
    }
});

// Placed orders with user and product details
router.get("/orders", async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            include: { user, orderItems: { include: { product } } },
            orderBy: { createdAt: "desc" }
        });
        res.json({ success: true, orders });
    } catch (error) {
        console.error("Admin orders error:", error);
        res.status(500).json({ success: false, message: "Could not fetch orders" });
    }
});

// Change order status
router.patch("/orders/:id/status", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { status, deliveryDate } = req.body;

        if (!Number.isInteger(id) || id <= 0 || !STATUSES.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid order ID or status" });
        }

        const existing = await prisma.order.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        if (["DELIVERED", "CANCELLED"].includes(existing.status)) {
            return res.status(400).json({ success: false, message: "This order is already closed" });
        }

        const data = { status };
        const needsDate = ["CONFIRMED", "SHIPPED"].includes(status);

        if (deliveryDate) {
            data.deliveryDate = new Date(deliveryDate);
            if (Number.isNaN(data.deliveryDate.getTime())) {
                return res.status(400).json({ success: false, message: "Invalid delivery date" });
            }
        }
        if (needsDate && !data.deliveryDate && !existing.deliveryDate) {
            return res.status(400).json({ success: false, message: "Choose the expected delivery date first" });
        }

        const order = await prisma.order.update({
            where: { id },
            data,
            include: { user, orderItems: { include: { product } } }
        });

        // null means no email is needed for this change
        let emailSent = null;
        if (status !== existing.status) {
            if (needsDate) {
                emailSent = await sendCustomerExpectedDateEmail(order, order.user);
            } else if (status === "DELIVERED") {
                emailSent = await sendCustomerDeliveryEmail(
                    { ...order, deliveredAt: order.updatedAt },
                    order.user
                );
            }
        }

        res.json({ success: true, order, emailSent });
    } catch (error) {
        console.error("Update status error:", error);
        res.status(500).json({ success: false, message: "Could not update status" });
    }
});

module.exports = router;