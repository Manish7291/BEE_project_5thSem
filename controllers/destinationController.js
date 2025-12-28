const Destination = require('../models/Destination');

async function getAllDestinations(req, res, next) {
  try {
    const { category, search } = req.query;
    let query = {};
    
    // Filter by category
    if (category && category !== 'all') {
      query.category = category;
    }
    
    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }

    const destinations = await Destination.find(query).sort({ rating: -1 });
    
    // Transform to match frontend expectations
    const transformedDestinations = destinations.map(dest => ({
      id: dest.destinationId,
      name: dest.name,
      image: dest.image,
      description: dest.description,
      price: dest.price,
      duration: dest.duration,
      highlights: dest.highlights,
      category: dest.category,
      rating: dest.rating
    }));
    
    res.json(transformedDestinations);
  } catch (err) { 
    next(err); 
  }
}

async function getDestinationById(req, res, next) {
  try {
    const { id } = req.params;
    const destination = await Destination.findOne({ destinationId: id });
    
    if (!destination) {
      return res.status(404).json({ error: 'Destination not found' });
    }

    // Transform to match frontend expectations
    const transformedDestination = {
      id: destination.destinationId,
      name: destination.name,
      image: destination.image,
      description: destination.description,
      price: destination.price,
      duration: destination.duration,
      highlights: destination.highlights,
      category: destination.category,
      rating: destination.rating
    };
    
    res.json(transformedDestination);
  } catch (err) { 
    next(err); 
  }
}

module.exports = { getAllDestinations, getDestinationById };
