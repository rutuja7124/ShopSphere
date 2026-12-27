const prisma = require("./config/db");
const bcrypt = require("bcryptjs");

async function createAdmin() {
    try {
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;

        if (!email || !password || password.length < 12) {
            throw new Error(
                "Set ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in .env"
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const existingAdmin = await prisma.user.findUnique({
            where: { email: email.toLowerCase() }
        });

        if (existingAdmin) {
            await prisma.user.update({
                where: { email: email.toLowerCase() },
                data: { role: "ADMIN" }
            });

            console.log("Existing account promoted to ADMIN.");
        } else {
            await prisma.user.create({
                data: {
                    name: "Amazonclone Admin",
                    email: email.toLowerCase(),
                    password: hashedPassword,
                    role: "ADMIN"
                }
            });

            console.log("Admin account created successfully!");
        }

    } catch (error) {
        console.error("Admin creation failed:", error.message);
    } finally {
        await prisma.$disconnect();
    }
}

createAdmin();
