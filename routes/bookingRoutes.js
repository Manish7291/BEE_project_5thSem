const express = require('express');
const router = express.Router();
const { createBooking, getUserBookings, updateBookingStatus, getAllBookings } = require('../controllers/bookingController');
const auth = require('../middleware/authMiddleware');

router.post('/bookings', auth, createBooking);
router.get('/bookings', auth, getUserBookings);
router.put('/bookings/:id', auth, updateBookingStatus);
router.get('/admin/bookings', getAllBookings); // Admin route to see all bookings with user names

module.exports = router;
