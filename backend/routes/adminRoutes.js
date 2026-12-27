const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
const {
    getAllOrders,
    getAllUsers,
    getActivityLogs
} = require("../controllers/adminController");
const {
    updateOrderStatus
} = require("../controllers/adminOrderController");

// Protect all admin routes
router.use(authMiddleware);
router.use(adminMiddleware);
router.get("/orders", getAllOrders);
router.get("/users", getAllUsers);
router.get("/activity", getActivityLogs);

// Update order status
router.patch(
    "/orders/:id/status",
    updateOrderStatus
);

module.exports = router;
