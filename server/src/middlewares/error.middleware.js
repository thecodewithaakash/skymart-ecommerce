import config from "../config/config.js";

export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} was not found.`,
  });
}

export function errorHandler(error, _req, res, _next) {
  if (error.name === "MulterError") {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Each image must be 5 MB or smaller."
      : "Invalid image upload.";
    return res.status(400).json({ success: false, message });
  }

  if (error.message?.includes("Only JPEG, PNG, and WebP")) {
    return res.status(400).json({ success: false, message: error.message });
  }

  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid resource ID." });
  }

  if (error.name === "ValidationError") {
    const details = Object.values(error.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: details,
    });
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `A record with this ${field} already exists.`,
    });
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? "Internal server error." : error.message,
    ...(error.details ? { errors: error.details } : {}),
    ...(config.NODE_ENV === "development" && statusCode >= 500
      ? { error: error.message }
      : {}),
  });
}
