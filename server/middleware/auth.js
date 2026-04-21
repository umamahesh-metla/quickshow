import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || "quickshow_jwt_secret_key";

// Middleware to protect user routes
export const protectUser = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ success: false, message: "Not authenticated" });
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
};

// Middleware to protect admin routes
export const protectAdmin = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) {
            return res.status(401).json({ success: false, message: "Not authenticated" });
        }
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ success: false, message: "User not found" });
        }
        const adminEmail = (process.env.ADMIN_EMAIL || "yanamalatejaswaroop@gmail.com").toLowerCase().trim();
        if (user.email.toLowerCase().trim() !== adminEmail) {
            return res.status(403).json({ success: false, message: "Not authorized" });
        }
        req.userId = decoded.id;
        next();
    } catch (error) {
        return res.status(403).json({ success: false, message: "Not authorized" });
    }
};
