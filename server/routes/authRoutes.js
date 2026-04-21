import express from "express";
import { register, login, getProfile } from "../controllers/authController.js";
import { protectUser } from "../middleware/auth.js";

const authRouter = express.Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.get('/profile', protectUser, getProfile);

export default authRouter;
