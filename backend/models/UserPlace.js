const mongoose = require('mongoose');

const userPlaceSchema = new mongoose.Schema(
  {
    // User who added this place
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    
    // Place information
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'restaurant',
        'cafe',
        'park',
        'tourist_attraction',
        'temple',
        'gas_station',
        'ev_station',
        'mall',
        'hospital',
        'other',
      ],
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Location coordinates
    location: {
      latitude: {
        type: Number,
        required: true,
      },
      longitude: {
        type: Number,
        required: true,
      },
    },
    
    // Images (up to 5)
    images: [
      {
        type: String, // stored as /uploads/<filename>
        required: false,
      },
    ],
    
    // Approval status
    approved: {
      type: Boolean,
      default: false,
    },
    
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    
    approvalDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('UserPlace', userPlaceSchema);
