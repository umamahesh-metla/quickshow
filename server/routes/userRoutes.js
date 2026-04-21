import express from "express";
import { protectUser } from "../middleware/auth.js";
import { getFavorites, getUserBookings, updateFavorite } from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.get('/bookings', protectUser, getUserBookings);
userRouter.post('/update-favorite', protectUser, updateFavorite);
userRouter.get('/favorites', protectUser, getFavorites);

export default userRouter;
