const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

const {
    getCategories,
    createCategory
} = require("../controllers/categoryController");

// Public: used by the home page and navbar
router.get("/", getCategories);

// Admin only
router.post("/", authMiddleware, adminMiddleware, createCategory);

module.exports = router;
