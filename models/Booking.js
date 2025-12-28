const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userEmail: {
    type: String,
    required: true
  },
  destinationId: {
    type: String,
    required: true
  },
  destinationName: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    required: true,
    validate: {
      validator: function(value) {
        return value >= new Date();
      },
      message: 'Travel date must be in the future'
    }
  },
  status: {
    type: String,
    enum: ['upcoming', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  guests: {
    type: Number,
    default: 1,
    min: 1,
    max: 10
  }
}, {
  timestamps: true
});

// Indexes for faster queries
bookingSchema.index({ userId: 1 });
bookingSchema.index({ destinationId: 1 });
bookingSchema.index({ date: 1 });

// Virtual to populate destination details
bookingSchema.virtual('destination', {
  ref: 'Destination',
  localField: 'destinationId',
  foreignField: 'destinationId',
  justOne: true
});

module.exports = mongoose.model('Booking', bookingSchema);