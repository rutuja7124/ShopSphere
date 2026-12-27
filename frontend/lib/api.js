// Shared helper for calling the Express backend.
// credentials: "include" makes the browser send and store the httpOnly login cookie.

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

export async function apiFetch(path, options = {}) {
    const { body, headers, ...rest } = options;

    let response;
    try {
        response = await fetch(`${API_URL}${path}`, {
            credentials: "include",
            ...rest,
            headers: { "Content-Type": "application/json", ...(headers || {}) },
            body: body !== undefined ? JSON.stringify(body) : undefined
        });
    } catch {
        throw new ApiError(
            "Cannot reach the server. Check that the backend is running on port 5000.",
            0
        );
    }

    let data = null;
    try {
        data = await response.json();
    } catch {
        // response had no JSON body
    }

    if (!response.ok || data?.success === false) {
        throw new ApiError(data?.message || "Something went wrong. Please try again.", response.status);
    }

    return data;
}
