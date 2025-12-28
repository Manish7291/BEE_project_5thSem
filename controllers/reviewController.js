const Review = require('../models/Review');
const Destination = require('../models/Destination');
const { invalidateReviewCache } = require('../middleware/cache');

async function addReview(req, res, next) {
  try {
    const { destinationId } = req.params;
    const { rating, comment } = req.body;
    
    // Validation
    if (!rating || !comment) {
      return res.status(400).json({ error: 'rating and comment required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    if (comment.trim().length < 10) {
      return res.status(400).json({ error: 'Comment must be at least 10 characters long' });
    }

    // Check if destination exists
    const destination = await Destination.findOne({ destinationId });
    if (!destination) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    // Create review (duplicate prevention handled by unique index)
    const newReview = new Review({
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      destinationId,
      rating: Number(rating),
      comment: comment.trim()
    });

    await newReview.save();
    // Invalidate caches for this destination's reviews and stats
    try { await invalidateReviewCache(destinationId); } catch (_) {}

    res.status(201).json({
      id: newReview._id,
      destinationId: newReview.destinationId,
      userId: newReview.userId,
      rating: newReview.rating,
      comment: newReview.comment,
      userName: newReview.userName,
      userEmail: newReview.userEmail,
      createdAt: newReview.createdAt
    });
  } catch (err) { 
    if (err.code === 11000) {
      return res.status(400).json({ error: 'You have already reviewed this destination' });
    }
    next(err); 
  }
}

async function getReviews(req, res, next) {
  try {
    const { destinationId } = req.params;
    
    const reviews = await Review.find({ destinationId })
      .sort({ createdAt: -1 });

    // Transform reviews to match frontend expectations
    const transformedReviews = reviews.map(review => ({
      id: review._id,
      destinationId: review.destinationId,
      userId: review.userId,
      rating: review.rating,
      comment: review.comment,
      userName: review.userName || 'Anonymous',
      userEmail: review.userEmail || '',
      createdAt: review.createdAt
    }));

    res.json(transformedReviews);
  } catch (err) { 
    next(err); 
  }
}

async function getDestinationStats(req, res, next) {
  try {
    const { destinationId } = req.params;
    
    const stats = await Review.aggregate([
      { $match: { destinationId } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          ratingDistribution: {
            $push: '$rating'
          }
        }
      }
    ]);

    if (stats.length === 0) {
      return res.json({
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      });
    }

    const result = stats[0];
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    result.ratingDistribution.forEach(rating => {
      distribution[rating]++;
    });

    res.json({
      averageRating: Math.round(result.averageRating * 10) / 10,
      totalReviews: result.totalReviews,
      ratingDistribution: distribution
    });
  } catch (err) {
    next(err);
  }
}

// Admin function to get all reviews with user details
async function getAllReviews(req, res, next) {
  try {
    const reviews = await Review.find({})
      .sort({ createdAt: -1 });

    const transformedReviews = reviews.map(review => ({
      id: review._id,
      destinationId: review.destinationId,
      userId: review.userId,
      userName: review.userName || 'Anonymous',
      userEmail: review.userEmail || '',
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt
    }));

    res.json(transformedReviews);
  } catch (err) { 
    next(err); 
  }
}

module.exports = { addReview, getReviews, getDestinationStats, getAllReviews };
