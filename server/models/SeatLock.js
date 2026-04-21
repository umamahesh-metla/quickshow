import mongoose from "mongoose";

const seatLockSchema = new mongoose.Schema({
    showId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    seats: { type: [String], required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }
}, { timestamps: true });

// Compound index to prevent double-locking same seat on same show
seatLockSchema.index({ showId: 1, seats: 1 });

const SeatLock = mongoose.model("SeatLock", seatLockSchema);

export default SeatLock;
