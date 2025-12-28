const Booking = require('../models/Booking');
const Destination = require('../models/Destination');

async function createBooking(req, res, next) {
  try {
    const { destinationId, date, guests = 1 } = req.body;
    
    // Validation
    if (!destinationId || !date) {
      return res.status(400).json({ error: 'destinationId and date required' });
    }

    const bookingDate = new Date(date);
    if (bookingDate <= new Date()) {
      return res.status(400).json({ error: 'Travel date must be in the future' });
    }

    // Check if destination exists
    const destination = await Destination.findOne({ destinationId });
    if (!destination) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    // Create booking
    const newBooking = new Booking({
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      destinationId,
      destinationName: destination.name,
      date: bookingDate,
      guests: Number(guests) || 1,
      status: 'upcoming'
    });

    await newBooking.save();
    
    res.status(201).json({
      id: newBooking._id,
      userId: newBooking.userId,
      userName: newBooking.userName,
      userEmail: newBooking.userEmail,
      destinationId: newBooking.destinationId,
      destinationName: newBooking.destinationName,
      date: newBooking.date,
      guests: newBooking.guests,
      status: newBooking.status,
      destination: {
        id: destination.destinationId,
        name: destination.name,
        image: destination.image,
        price: destination.price
      },
      createdAt: newBooking.createdAt
    });
  } catch (err) { 
    next(err); 
  }
}
// DASHBOARD
async function getUserBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .sort({ createdAt: -1 });

    // Get destination details for each booking
    const bookingsWithDestinations = [];
    for (const booking of bookings) {
      const destinationDetails = await Destination.findOne({ destinationId: booking.destinationId });
      bookingsWithDestinations.push({
        id: booking._id,
        userId: booking.userId,
        userName: booking.userName || 'Anonymous',
        userEmail: booking.userEmail || '',
        destinationId: booking.destinationId,
        destinationName: booking.destinationName || 'Unknown',
        date: booking.date,
        guests: booking.guests,
        status: booking.status,
        destination: destinationDetails ? {
          id: destinationDetails.destinationId,
          name: destinationDetails.name,
          image: destinationDetails.image,
          price: destinationDetails.price
        } : null,
        createdAt: booking.createdAt
      });
    }

    res.json(bookingsWithDestinations);
  } catch (err) { 
    next(err); 
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['upcoming', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const booking = await Booking.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { status },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    const destinationDetails = await Destination.findOne({ destinationId: booking.destinationId });

    res.json({
      id: booking._id,
      userId: booking.userId,
      userName: booking.userName || 'Anonymous',
      userEmail: booking.userEmail || '',
      destinationId: booking.destinationId,
      destinationName: booking.destinationName || 'Unknown',
      date: booking.date,
      guests: booking.guests,
      status: booking.status,
      destination: destinationDetails ? {
        id: destinationDetails.destinationId,
        name: destinationDetails.name,
        image: destinationDetails.image,
        price: destinationDetails.price
      } : null,
      updatedAt: booking.updatedAt
    });
  } catch (err) {
    next(err);
  }
}

// Admin function to get all bookings with user details
async function getAllBookings(req, res, next) {
  try {
    const bookings = await Booking.find({})
      .sort({ createdAt: -1 });

    const bookingsWithDetails = [];
    for (const booking of bookings) {
      const destinationDetails = await Destination.findOne({ destinationId: booking.destinationId });
      bookingsWithDetails.push({
        id: booking._id,
        userId: booking.userId,
        userName: booking.userName || 'Anonymous',
        userEmail: booking.userEmail || '',
        destinationId: booking.destinationId,
        destinationName: booking.destinationName || 'Unknown',
        date: booking.date,
        guests: booking.guests,
        status: booking.status,
        destination: destinationDetails ? {
          id: destinationDetails.destinationId,
          name: destinationDetails.name,
          image: destinationDetails.image,
          price: destinationDetails.price
        } : null,
        createdAt: booking.createdAt
      });
    }

    res.json(bookingsWithDetails);
  } catch (err) { 
    next(err); 
  }
}

module.exports = { createBooking, getUserBookings, updateBookingStatus, getAllBookings };
