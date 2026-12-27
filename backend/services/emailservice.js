const transporter = require("../config/email");
const prisma = require("../config/db");

// Escape dynamic values before inserting into HTML
//?? checks value is null or undefined
const escapeHtml = (value) => {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
};

// Common email sender with MySQL email logging
const sendOrderEmail = async ({ to, subject, html, orderId }) => {
    let status = "FAILED";
    let errorMessage = null;

    try {
        await transporter.sendMail({
            from: `"ShopSphere" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            html
        });

        status = "SENT";
        console.log(`Email sent successfully to ${to}`);

    } catch (error) {
        errorMessage = error.message;
        console.error("Email sending failed:", error.message);

    } finally {
        try {
            await prisma.emailLog.create({
                data: {
                    recipient: to,
                    subject,
                    status,
                    error: errorMessage,
                    sentAt: status === "SENT" ? new Date() : null,
                    orderId
                }
            });
        } catch (logError) {
            console.error("Email log failed:", logError.message);
        }
    }

    return status === "SENT";
};

// ==========================================
// 1. ADMIN: NEW ORDER EMAIL
// ==========================================
const sendAdminNewOrderEmail = async (order, customer) => {

    const productList = order.orderItems.map((item) => `
        <li>
            ${escapeHtml(item.product.name)}
            - Quantity: ${item.quantity}
            - Price: ₹${Number(item.price).toFixed(2)}
        </li>
    `).join("");

    const emailSent = await sendOrderEmail({
        to: process.env.ADMIN_EMAIL,
        subject: "New Order Received",
        orderId: order.id,

        html: `
            <h2>New Order Received!</h2>

            <p>Order ID: ${order.id}</p>
            <p>Customer Name: ${escapeHtml(customer.name)}</p>
            <p>Customer Email: ${escapeHtml(customer.email)}</p>

            <h3>Products:</h3>
            <ul>${productList}</ul>

            <p>Total Amount:
                ₹${Number(order.totalAmount).toFixed(2)}
            </p>

            <p>Delivery Address:
                ${escapeHtml(order.address)}
            </p>

            <p>Order Date:
                ${new Date(order.createdAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata"
                })}
            </p>
        `
    });

    return emailSent;
};

// ==========================================
// 2. CUSTOMER: DELIVERY CONFIRMATION EMAIL
// ==========================================
const sendCustomerDeliveryEmail = async (order, customer) => {

    const productList = order.orderItems.map((item) => `
        <li>
            ${escapeHtml(item.product.name)}
            - Quantity: ${item.quantity}
        </li>
    `).join("");

    const deliveryDate = order.deliveredAt
        ? new Date(order.deliveredAt).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata"
        })
        : "Not available";

    const emailSent = await sendOrderEmail({
        to: customer.email,
        subject: "Your Order Has Been Delivered!",
        orderId: order.id,

        html: `
            <h2>Your Order Has Been Delivered!</h2>

            <p>Hello ${escapeHtml(customer.name)},</p>

            <p>Great news! Your ShopSphere order
               has been delivered successfully.</p>

            <p>Order ID: ${order.id}</p>

            <h3>Products Delivered:</h3>
            <ul>${productList}</ul>

            <p>Delivery Date: ${deliveryDate}</p>

            <p>Thank you for shopping with ShopSphere!</p>
        `
    });

    return emailSent;
};

// ==========================================
// 3. CUSTOMER: ORDER CONFIRMED / SHIPPED WITH EXPECTED DATE
// ==========================================
const sendCustomerExpectedDateEmail = async (order, customer) => {

    const productList = order.orderItems.map((item) => `
        <li>
            ${escapeHtml(item.product.name)}
            - Quantity: ${item.quantity}
        </li>
    `).join("");

    const expectedDate = new Date(order.deliveryDate).toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    const isShipped = order.status === "SHIPPED";

    return sendOrderEmail({
        to: customer.email,
        subject: isShipped
            ? "Your Order Has Been Shipped"
            : "Your Order Is Confirmed",
        orderId: order.id,

        html: `
            <h2>${isShipped ? "Your order is on its way!" : "Your order is confirmed!"}</h2>

            <p>Hello ${escapeHtml(customer.name)},</p>

            <p>Order ID: ${order.id}</p>

            <h3>Products:</h3>
            <ul>${productList}</ul>

            <p><strong>Expected delivery date: ${expectedDate}</strong></p>

            <p>Delivery address: ${escapeHtml(order.address)}</p>

            <p>Payment: Cash on Delivery
               (₹${Number(order.totalAmount).toFixed(2)})</p>

            <p>Thank you for shopping with ShopSphere!</p>
        `
    });
};

module.exports = {
    sendOrderEmail,
    sendAdminNewOrderEmail,
    sendCustomerExpectedDateEmail,
    sendCustomerDeliveryEmail
};
