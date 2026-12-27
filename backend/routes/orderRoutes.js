const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");

const {
    placeOrder,
    getMyOrders,
    getOrderById
} = require("../controllers/orderController");

router.use(authMiddleware);

router.post("/checkout", placeOrder);
router.get("/my-orders", getMyOrders);
router.get("/:id", getOrderById);

module.exports = router;
