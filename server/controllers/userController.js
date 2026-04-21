import Booking from "../models/Booking.js";
import Movie from "../models/Movie.js";
import User from "../models/User.js";

// Get user bookings
export const getUserBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.userId }).populate({
            path: "show",
            populate: { path: "movie" }
        }).sort({ createdAt: -1 });
        res.json({ success: true, bookings });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Toggle favorite movie
export const updateFavorite = async (req, res) => {
    try {
        const { movieId } = req.body;
        const user = await User.findById(req.userId);
        if (!user) return res.json({ success: false, message: "User not found" });

        const idx = user.favorites.indexOf(movieId);
        if (idx === -1) {
            user.favorites.push(movieId);
        } else {
            user.favorites.splice(idx, 1);
        }
        await user.save();
        res.json({ success: true, message: "Favorites updated" });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Get favorite movies
export const getFavorites = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.json({ success: false, message: "User not found" });
        const movies = await Movie.find({ _id: { $in: user.favorites } });
        res.json({ success: true, movies });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};
