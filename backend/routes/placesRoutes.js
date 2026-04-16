const express = require('express');
const router = express.Router();
const {
  getNearbyPlaces,
  getPlaceDetails,
  createUserPlace,
  getUserAddedPlaces,
  getPendingPlaces,
  approveUserPlace,
  rejectUserPlace,
} = require('../controllers/placesController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Google Places API – POST nearby search
router.post('/', protect, getNearbyPlaces);

// ⚠️  These MUST come before /:id or Express will swallow them
// User-added places routes
router.post('/user/add', protect, upload.array('images', 5), createUserPlace);
router.get('/user/my-places', protect, getUserAddedPlaces);

// Admin routes – must be logged in AND isAdmin = true
router.get('/admin/pending', protect, adminOnly, getPendingPlaces);
router.put('/admin/approve/:id', protect, adminOnly, approveUserPlace);
router.delete('/admin/reject/:id', protect, adminOnly, rejectUserPlace);

// Dynamic place detail – always last among GETs
router.get('/:id', protect, getPlaceDetails);

module.exports = router;

