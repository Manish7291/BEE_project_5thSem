const express = require('express');
const router = express.Router();
const { getAllDestinations, getDestinationById } = require('../controllers/destinationController');
const { cache } = require('../middleware/cache');

router.get('/destinations', cache(60), getAllDestinations);
router.get('/destinations/:id', cache(120), getDestinationById);

module.exports = router;
