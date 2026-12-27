const prisma = require("./config/db");

async function testConnection() {
    try {
        await prisma.$connect();

        console.log("MySQL Connected Successfully!");
        console.log("ShopSphere Database is Ready!");

    } catch (error) {
        console.error("Database Connection Failed:", error.message);

    } finally {
        await prisma.$disconnect();
    }
}

testConnection();