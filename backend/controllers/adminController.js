const prisma = require("../config/db");

const ORDER_STATUSES = [
    "PENDING", "CONFIRMED", "PROCESSING",
    "SHIPPED", "DELIVERED", "CANCELLED"
];

// Reads ?page=1&limit=20 safely
const getPagination = (query) => {
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
    return { page, limit, skip: (page - 1) * limit };
};

// GET /api/admin/orders?status=PENDING&page=1&limit=20
const getAllOrders = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);
        const { status } = req.query;

        if (status && !ORDER_STATUSES.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status filter"
            });
        }

        const where = status ? { status } : {};

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where,
                include: {
                    user: { select: { id: true, name: true, email: true, phone: true } },
                    orderItems: { include: { product: true } }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.order.count({ where })
        ]);

        return res.json({
            success: true,
            page,
            totalPages: Math.ceil(total / limit),
            total,
            orders
        });

    } catch (error) {
        console.error("Admin get orders error:", error);
        return res.status(500).json({ success: false, message: "Could not fetch orders" });
    }
};

// GET /api/admin/users
const getAllUsers = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const [users, total] = await Promise.all([
            prisma.user.findMany({
                // select = whitelist, so the password hash is never returned
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    role: true,
                    createdAt: true,
                    _count: { select: { orders: true, cartItems: true } }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.user.count()
        ]);

        return res.json({
            success: true,
            page,
            totalPages: Math.ceil(total / limit),
            total,
            users
        });

    } catch (error) {
        console.error("Admin get users error:", error);
        return res.status(500).json({ success: false, message: "Could not fetch users" });
    }
};

// GET /api/admin/activity
const getActivityLogs = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const [logs, total] = await Promise.all([
            prisma.activityLog.findMany({
                include: {
                    user: { select: { id: true, name: true, email: true } }
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit
            }),
            prisma.activityLog.count()
        ]);

        return res.json({
            success: true,
            page,
            totalPages: Math.ceil(total / limit),
            total,
            logs
        });

    } catch (error) {
        console.error("Admin get activity error:", error);
        return res.status(500).json({ success: false, message: "Could not fetch activity" });
    }
};

module.exports = { getAllOrders, getAllUsers, getActivityLogs };