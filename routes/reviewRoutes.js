const express = require('express');
const router = express.Router();
const { addReview, getReviews, getDestinationStats, getAllReviews } = require('../controllers/reviewController');
const { cache } = require('../middleware/cache');
const auth = require('../middleware/authMiddleware');

// Admin route must come first (more specific)
router.get('/admin/all', cache(30), getAllReviews); // Admin route to see all reviews with user names
router.get('/stats/:destinationId', cache(60), getDestinationStats); // destination statistics

// Main review routes  
router.post('/:destinationId', auth, addReview); // Submit review for a destination
router.get('/:destinationId', cache(60), getReviews); // public view of reviews

module.exports = router;
