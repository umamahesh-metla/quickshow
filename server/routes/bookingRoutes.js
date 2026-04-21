import express from 'express';
import { protectUser } from '../middleware/auth.js';
import { createBooking, getOccupiedSeats, lockSeats, releaseLock } from '../controllers/bookingController.js';

const bookingRouter = express.Router();

bookingRouter.post('/lock', protectUser, lockSeats);
bookingRouter.post('/create', protectUser, createBooking);
bookingRouter.post('/release-lock', protectUser, releaseLock);
bookingRouter.get('/seats/:showId', getOccupiedSeats);

export default bookingRouter;
