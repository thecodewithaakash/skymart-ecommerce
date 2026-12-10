import jwt from "jsonwebtoken";
import config from "../config/config.js";

const ACCESS_OPTIONS = {
  expiresIn: "60m",
  algorithm: "HS256",
};

const REFRESH_OPTIONS = {
  expiresIn: "7d",
  algorithm: "HS256",
};

export const createAccessToken = (userId, role) => jwt.sign({ userId, role }, config.ACCESS_JWT_SECRET, ACCESS_OPTIONS);

export const createRefreshToken = (userId, role) => jwt.sign({ userId, role }, config.REFRESH_JWT_SECRET, REFRESH_OPTIONS);

export const verifyAccessToken = (token) =>
  jwt.verify(token, config.ACCESS_JWT_SECRET, {
    algorithms: ["HS256"],
  });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, config.REFRESH_JWT_SECRET, {
    algorithms: ["HS256"],
  });
