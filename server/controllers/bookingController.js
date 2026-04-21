import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import SeatLock from "../models/SeatLock.js";

const LOCK_DURATION_MS = 2 * 60 * 1000; // 2 minutes

// Check if selected seats are available (not occupied or locked by another user)
const checkSeatsAvailability = async (showId, selectedSeats, userId) => {
    try {
        const showData = await Show.findById(showId);
        if (!showData) return { available: false, reason: "Show not found" };

        const occupiedSeats = showData.occupiedSeats;
        const takenByBooking = selectedSeats.some(seat => occupiedSeats[seat]);
        if (takenByBooking) return { available: false, reason: "One or more seats already booked" };

        // Check active locks from OTHER users
        const now = new Date();
        const conflictingLock = await SeatLock.findOne({
            showId,
            userId: { $ne: userId },
            seats: { $in: selectedSeats },
            expiresAt: { $gt: now }
        });
        if (conflictingLock) return { available: false, reason: "One or more seats are temporarily locked by another user" };

        return { available: true };
    } catch (error) {
        console.log(error.message);
        return { available: false, reason: error.message };
    }
};

// Lock seats when user clicks Proceed to Checkout
export const lockSeats = async (req, res) => {
    try {
        const userId = req.userId;
        const { showId, selectedSeats } = req.body;

        if (!showId || !selectedSeats || !selectedSeats.length) {
            return res.json({ success: false, message: "Show and seats are required" });
        }

        // Check availability
        const { available, reason } = await checkSeatsAvailability(showId, selectedSeats, userId);
        if (!available) {
            return res.json({ success: false, message: reason });
        }

        // Remove any existing lock by this user for this show
        await SeatLock.deleteOne({ showId, userId });

        // Create new lock expiring in 2 minutes
        const expiresAt = new Date(Date.now() + LOCK_DURATION_MS);
        const lock = await SeatLock.create({ showId, userId, seats: selectedSeats, expiresAt });

        res.json({ success: true, lockId: lock._id, expiresAt });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Confirm booking after payment (mock payment)
export const createBooking = async (req, res) => {
    try {
        const userId = req.userId;
        const { showId, selectedSeats, lockId } = req.body;

        // Verify lock exists and belongs to this user and hasn't expired
        const lock = await SeatLock.findOne({
            _id: lockId,
            showId,
            userId,
            seats: { $all: selectedSeats },
            expiresAt: { $gt: new Date() }
        });

        if (!lock) {
            return res.json({ success: false, message: "Seat lock expired or invalid. Please select seats again." });
        }

        // Double-check availability in Show to prevent race conditions
        const showData = await Show.findById(showId).populate('movie');
        if (!showData) return res.json({ success: false, message: "Show not found" });

        const takenByBooking = selectedSeats.some(seat => showData.occupiedSeats[seat]);
        if (takenByBooking) {
            await SeatLock.deleteOne({ _id: lockId });
            return res.json({ success: false, message: "Some seats were just booked. Please try again." });
        }

        // Mark seats as occupied
        selectedSeats.forEach(seat => {
            showData.occupiedSeats[seat] = userId.toString();
        });
        showData.markModified('occupiedSeats');
        await showData.save();

        // Create confirmed booking
        const booking = await Booking.create({
            user: userId,
            show: showId,
            amount: showData.showPrice * selectedSeats.length,
            bookedSeats: selectedSeats,
            isPaid: true,
            status: 'BOOKED'
        });

        // Release the seat lock
        await SeatLock.deleteOne({ _id: lockId });

        res.json({ success: true, booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Release lock (on cancel or timeout)
export const releaseLock = async (req, res) => {
    try {
        const userId = req.userId;
        const { lockId } = req.body;
        await SeatLock.deleteOne({ _id: lockId, userId });
        res.json({ success: true, message: "Lock released" });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// Get occupied + locked seats for a show
export const getOccupiedSeats = async (req, res) => {
    try {
        const { showId } = req.params;
        const showData = await Show.findById(showId);
        if (!showData) return res.json({ success: false, message: "Show not found" });

        const occupiedSeats = Object.keys(showData.occupiedSeats);

        // Also include currently locked seats from ALL active locks
        const now = new Date();
        const activeLocks = await SeatLock.find({ showId, expiresAt: { $gt: now } });
        const lockedSeats = activeLocks.flatMap(lock => lock.seats);

        // Merge and deduplicate
        const allUnavailable = [...new Set([...occupiedSeats, ...lockedSeats])];

        res.json({ success: true, occupiedSeats: allUnavailable });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
