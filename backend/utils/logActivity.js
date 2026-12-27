const prisma = require("../config/db");

// Never let a failed log break the real action
const logActivity = async (userId, activity) => {
    try {
        await prisma.activityLog.create({
            data: { userId: userId ?? null, activity }
        });
    } catch (error) {
        console.error("Activity log failed:", error.message);
    }
};

module.exports = logActivity;