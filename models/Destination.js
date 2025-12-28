const mongoose = require('mongoose');

const destinationSchema = new mongoose.Schema({
  destinationId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  image: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  price: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  highlights: [{
    type: String,
    trim: true
  }],
  category: {
    type: String,
    required: true,
    enum: ['Beach', 'Cultural', 'Adventure', 'Urban', 'Luxury']
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: 4.0
  }
}, {
  timestamps: true
});

// Index for faster searches
destinationSchema.index({ category: 1 });
destinationSchema.index({ destinationId: 1 });

module.exports = mongoose.model('Destination', destinationSchema);