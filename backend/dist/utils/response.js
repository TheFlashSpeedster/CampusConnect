export function sendSuccess(res, data, message, statusCode = 200, meta) {
    const responseBody = {
        success: true,
        ...(message ? { message } : {}),
        ...(data !== undefined ? { data } : {}),
        ...(meta ? { meta } : {}),
    };
    return res.status(statusCode).json(responseBody);
}
export function sendError(res, message, statusCode = 400, code, details) {
    const responseBody = {
        success: false,
        error: {
            message,
            ...(code ? { code } : {}),
            ...(details !== undefined ? { details } : {}),
        },
    };
    return res.status(statusCode).json(responseBody);
}
