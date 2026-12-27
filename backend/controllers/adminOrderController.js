const prisma = require("../config/db");

const {
    sendCustomerExpectedDateEmail,
    sendCustomerDeliveryEmail
} = require("../services/emailservice");

const allowedStatuses = [
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED"
];

const updateOrderStatus = async (req, res) => {
    try {
        const orderId = Number(req.params.id);
        const { status, expectedDeliveryDate } = req.body;

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({ success: false, message: "Invalid order ID" });
        }

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid order status" });
        }

        const existing = await prisma.order.findUnique({ where: { id: orderId } });

        if (!existing) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        if (["DELIVERED", "CANCELLED"].includes(existing.status)) {
            return res.status(400).json({
                success: false,
                message: `A ${existing.status.toLowerCase()} order cannot be changed.`
            });
        }

        const data = { status };
        const needsDate = status === "CONFIRMED" || status === "SHIPPED";

        if (needsDate) {
            let date = null;

            if (expectedDeliveryDate) {
                date = new Date(expectedDeliveryDate);

                if (isNaN(date.getTime())) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid expected delivery date"
                    });
                }

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (date < today) {
                    return res.status(400).json({
                        success: false,
                        message: "Expected delivery date cannot be in the past"
                    });
                }
            } else if (existing.deliveryDate) {
                date = existing.deliveryDate;   // reuse the date set earlier
            }

            if (!date) {
                return res.status(400).json({
                    success: false,
                    message: "expectedDeliveryDate is required for CONFIRMED or SHIPPED"
                });
            }

            data.deliveryDate = date;
        }

        if (status === "DELIVERED") {
            data.deliveredAt = new Date();
        }

        // Atomic update: blocks double updates if two requests arrive together
        const updated = await prisma.order.updateMany({
            where: {
                id: orderId,
                status: { notIn: ["DELIVERED", "CANCELLED"] }
            },
            data
        });

        if (updated.count === 0) {
            return res.status(400).json({
                success: false,
                message: "Order could not be updated. It may already be completed."
            });
        }

        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: {
                user: { select: { name: true, email: true } },
                orderItems: { include: { product: true } }
            }
        });

        // Send the matching customer email
        let emailSent = null;

        try {
            if (needsDate) {
                emailSent = await sendCustomerExpectedDateEmail(order, order.user);
            } else if (status === "DELIVERED") {
                emailSent = await sendCustomerDeliveryEmail(order, order.user);
            }
        } catch (emailError) {
            console.error("Customer email error:", emailError);
            emailSent = false;
        }

        await prisma.activityLog.create({
            data: {
                userId: req.user.id,
                activity: `Admin changed order #${orderId} to ${status}`
            }
        });

        return res.status(200).json({
            success: true,
            message: emailSent === false
                ? "Order updated, but the email could not be sent."
                : "Order updated successfully.",
            emailSent,
            order
        });

    } catch (error) {
        console.error("Update order status error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update order status"
        });
    }
};

module.exports = { updateOrderStatus };