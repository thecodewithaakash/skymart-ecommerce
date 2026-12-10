import { verifyAccessToken } from "../utils/utils.js";

const authenticate = async (req, res,next) => {
  try {
    const authorization = req.headers.authorization;
    const [scheme, token] = authorization?.split(" ") ?? [];

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({
        success: false,
        message: "A bearer access token is required.",
      });
    }
    
    const decoded = verifyAccessToken(token);
    req.user = decoded;
   next();
  } catch (error) {
    console.log("Error: ", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired access token.",
      error: error.message,
    });
  }
};


export default authenticate;

export const isSeller = (req, res, next) => {
  try {
    const { role } = req.user || {};

    if (role !== "seller") {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${role || "unknown"}' is not authorized to perform this action.`,
      });
    }

    next();
  } catch (error) {
    console.error("isSeller middleware error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

