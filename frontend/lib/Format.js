// Formats a price like ₹599 or ₹599.50 (Indian rupees)
export function formatPrice(value) {
    const amount = Number(value);
    const whole = Number.isInteger(amount);

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: whole ? 0 : 2,
        maximumFractionDigits: 2
    }).format(amount);
}
