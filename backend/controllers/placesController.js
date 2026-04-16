const axios = require('axios');
const UserPlace = require('../models/UserPlace');

// @desc    Get nearby places
// @route   POST /api/places
// @access  Private
exports.getNearbyPlaces = async (req, res) => {
  try {
    const { latitude, longitude, keyword } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Please provide latitude and longitude' });
    }

    const radius = 5000; // 5 km
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;

    // Construct URL conditionally based on keyword
    let url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&key=${apiKey}`;
    
    // The strict types supported by Google Places Legacy
    const strictLegacyTypes = ['restaurant', 'hindu_temple', 'park', 'cafe', 'shopping_mall', 'hospital', 'gas_station', 'tourist_attraction'];

    if (keyword) {
      if (strictLegacyTypes.includes(keyword)) {
        // Safe to use distance ranking with valid legacy types
        url += `&type=${encodeURIComponent(keyword)}&rankby=distance`;
      } else {
        // For non-legacy types (like EV Charging), fallback to keyword text search with radius
        url += `&keyword=${encodeURIComponent(keyword)}&radius=5000`;
      }
    } else {
      // For "All", we must provide a radius (5km)
      url += `&radius=5000`; 
    }

    // Call Google Places API
    const response = await axios.get(url);

    res.json(response.data.results);
  } catch (error) {
    console.error('Error fetching places:', error.message);
    res.status(500).json({ message: 'Failed to fetch nearby places' });
  }
};

// @desc    Get place details
// @route   GET /api/places/:id
// @access  Private
exports.getPlaceDetails = async (req, res) => {
  try {
    const placeId = req.params.id;
    const apiKey = process.env.GOOGLE_PLACES_API_KEY;

    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&key=${apiKey}`
    );

    res.json(response.data.result);
  } catch (error) {
    console.error('Error fetching place details:', error.message);
    res.status(500).json({ message: 'Failed to fetch place details' });
  }
};

// @desc    Create a new user-added place
// @route   POST /api/places/user/add
// @access  Private
exports.createUserPlace = async (req, res) => {
  try {
    const { name, category, address, latitude, longitude } = req.body;
    const userId = req.user.id;

    // Validation
    if (!name || !category || !address || !latitude || !longitude) {
      return res.status(400).json({ 
        message: 'Please provide all required fields: name, category, address, latitude, longitude' 
      });
    }

    // Check for duplicate places by the same user in the same location (within 100m)
    const existingPlace = await UserPlace.findOne({
      userId,
      category,
      location: {
        latitude: { $gte: latitude - 0.001, $lte: latitude + 0.001 },
        longitude: { $gte: longitude - 0.001, $lte: longitude + 0.001 },
      },
    });

    if (existingPlace) {
      return res.status(400).json({ 
        message: 'You already added a place very close to this location' 
      });
    }

    // Prepare images array
    const images = [];
    if (req.files && Array.isArray(req.files)) {
      req.files.forEach((file) => {
        images.push(`/uploads/${file.filename}`);
      });
    }

    // Create new place
    const userPlace = new UserPlace({
      userId,
      name,
      category,
      address,
      location: {
        latitude,
        longitude,
      },
      images,
      approved: false,
    });

    await userPlace.save();

    res.status(201).json({
      message: 'Place submitted successfully. Awaiting admin approval.',
      place: userPlace,
    });
  } catch (error) {
    console.error('Error creating user place:', error.message);
    res.status(500).json({ message: 'Failed to create place', error: error.message });
  }
};

// @desc    Get user's added places (pending and approved)
// @route   GET /api/places/user/my-places
// @access  Private
exports.getUserAddedPlaces = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query; // 'approved', 'pending', or undefined for all

    let query = { userId };

    if (status === 'approved') {
      query.approved = true;
    } else if (status === 'pending') {
      query.approved = false;
    }

    const places = await UserPlace.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      message: 'User places retrieved successfully',
      places,
    });
  } catch (error) {
    console.error('Error fetching user places:', error.message);
    res.status(500).json({ message: 'Failed to fetch places', error: error.message });
  }
};

// @desc    Get all pending places (for admin approval)
// @route   GET /api/places/admin/pending
// @access  Private (Admin only)
exports.getPendingPlaces = async (req, res) => {
  try {
    // In a real app, you'd check if user is admin
    const places = await UserPlace.find({ approved: false })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.json({
      message: 'Pending places retrieved successfully',
      places,
      count: places.length,
    });
  } catch (error) {
    console.error('Error fetching pending places:', error.message);
    res.status(500).json({ message: 'Failed to fetch pending places', error: error.message });
  }
};

// @desc    Approve a user-added place (Admin)
// @route   PUT /api/places/admin/approve/:id
// @access  Private (Admin only)
exports.approveUserPlace = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    const place = await UserPlace.findById(id);

    if (!place) {
      return res.status(404).json({ message: 'Place not found' });
    }

    if (place.approved) {
      return res.status(400).json({ message: 'Place is already approved' });
    }

    place.approved = true;
    place.approvedBy = adminId;
    place.approvalDate = new Date();
    await place.save();

    res.json({
      message: 'Place approved successfully',
      place,
    });
  } catch (error) {
    console.error('Error approving place:', error.message);
    res.status(500).json({ message: 'Failed to approve place', error: error.message });
  }
};

// @desc    Reject a user-added place (Admin)
// @route   DELETE /api/places/admin/reject/:id
// @access  Private (Admin only)
exports.rejectUserPlace = async (req, res) => {
  try {
    const { id } = req.params;

    const place = await UserPlace.findByIdAndDelete(id);

    if (!place) {
      return res.status(404).json({ message: 'Place not found' });
    }

    res.json({
      message: 'Place rejected and deleted successfully',
    });
  } catch (error) {
    console.error('Error rejecting place:', error.message);
    res.status(500).json({ message: 'Failed to reject place', error: error.message });
  }
};
