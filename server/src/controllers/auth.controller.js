import bcrypt from "bcryptjs";
import crypto from "crypto";
import userDao from "../dao/user.dao.js";
import {
  createAccessToken,
  createRefreshToken,
  verifyRefreshToken,
} from "../utils/utils.js";

const isProduction = process.env.NODE_ENV === "production";
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const isUserExists = await userDao.findByEmail(email);

    if (isUserExists) {
      return res.status(409).json({
        success: false,
        message: "User already Exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await userDao.create({
      name,
      email,
      passwordHash,
      role: "user",
    });
    const accessToken = createAccessToken(user._id, user.role);
    const refreshToken = createRefreshToken(user._id, user.role);

    await userDao.updateById(user._id, { refreshToken: hashToken(refreshToken) });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_MAX_AGE,
      path: "/",
    });

    return res.status(201).json({
      success: true,
      message: "user registered successfully",
      data: {
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      accessToken,
    });
  } catch (error) {
    console.error("Registration Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to register user",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await userDao.findByEmail(email);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found!",
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        message: "Invalid crendentials",
      });
    }

    const accessToken = createAccessToken(user._id, user.role);
    const refreshToken = createRefreshToken(user._id, user.role);

    await userDao.updateById(user._id, { refreshToken: hashToken(refreshToken) });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_MAX_AGE,
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "user logged in successfully",
      data: {
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      accessToken,
    });
  } catch (error) {
    console.log("Login Error: ", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to login",
      error: error.message,
    });
  }
};

export const userInfo = async (req, res) => {
  try {
    const { userId } = req.user;

    const user = await userDao.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User info fetched successfully",
      data: {
        user: {
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    console.log("error while fetching user info: ", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user info",
      error: error.message,
    });
  }
};

export const logout = async (req, res) => {
  try {
    // 1. Extract refresh token
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not found.",
      });
    }

    // 2. Find authenticated user
    const { userId } = req.user;

    const user = await userDao.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    /* 
   3. Verify refresh token
    It's not strictly necessary for basic logout, but I recommend keeping it.
     - If the database token doesn't match the cookie token, the request shouldn't be allowed to revoke the stored session.
     - It prevents an old or invalid refresh token from triggering logout for a newer session.
     - It ensures the refresh token being revoked actually belongs to that session.
  */

    if (!user.refreshToken || user.refreshToken !== hashToken(refreshToken)) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }

    // 4. Clear refresh token
    await userDao.updateById(user._id, { refreshToken: null });

    // 5. Clear cookie
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("Logout Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to logout.",
      error: error.message,
    });
  }
};

export const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is required. Please login again.",
      });
    }

    const { userId } = verifyRefreshToken(refreshToken);

    const user = await userDao.findById(userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please login again.",
      });
    }

    if (!user.refreshToken || user.refreshToken !== hashToken(refreshToken)) {
      await userDao.updateById(user._id, { refreshToken: null });
      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid. Please login again.",
      });
    }

    const newRefreshToken = createRefreshToken(user._id, user.role);
    const accessToken = createAccessToken(user._id, user.role);

    await userDao.updateById(
      user._id,
      {
        refreshToken: hashToken(newRefreshToken),
      },
      { new: true },
    );

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_MAX_AGE,
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully.",
      accessToken,
    });
  } catch (error) {
    console.error("Refresh token error:", error);

    if (
      ["TokenExpiredError", "JsonWebTokenError", "NotBeforeError"].includes(
        error.name,
      )
    ) {
      return res.status(401).json({
        success: false,
        message: "Refresh token is invalid or expired. Please login again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error while refreshing token.",
    });
  }
};


