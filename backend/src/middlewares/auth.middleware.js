const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

// 10-second in-memory user auth cache to eliminate ~300ms MongoDB Atlas round-trip on every API request
const userAuthCache = new Map();
const USER_AUTH_TTL_MS = 10 * 1000;

const getCachedAuthUser = async (userId) => {
  const key = String(userId);
  const hit = userAuthCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.user;
  }
  const user = await User.findById(userId);
  if (user) {
    userAuthCache.set(key, {
      user,
      expiresAt: Date.now() + USER_AUTH_TTL_MS,
    });
  } else {
    userAuthCache.delete(key);
  }
  return user;
};

const invalidateUserAuthCache = (userId) => {
  if (!userId) {
    userAuthCache.clear();
    return;
  }
  userAuthCache.delete(String(userId));
};

const extractToken = (req) => {
  if (req.cookies && req.cookies.accessToken) {
    return req.cookies.accessToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }
  return null;
};

const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);

  if (!token) {
    throw new AppError("Authentication required. Please sign in.", 401);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Access token expired", 401);
    }
    throw new AppError("Invalid authentication token", 401);
  }

  const user = await getCachedAuthUser(decoded.sub);
  if (!user) {
    throw new AppError("User belonging to this token no longer exists", 401);
  }
  if (user.isBlocked) {
    throw new AppError(
      "Your account has been blocked by administrator. Please contact support.",
      403
    );
  }

  req.user = user;
  next();
});

const optionalProtect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await getCachedAuthUser(decoded.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Proceed as unauthenticated guest
  }
  return next();
});

const authorize = (...roles) => {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to perform this action", 403)
      );
    }
    return next();
  };
};

module.exports = {
  protect,
  optionalProtect,
  authorize,
  invalidateUserAuthCache,
};
