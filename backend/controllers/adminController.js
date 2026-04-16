const User = require('../models/User');
const UserPlace = require('../models/UserPlace');

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (Admin only)
exports.getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const weekStart = new Date(new Date().setDate(now.getDate() - 7));

    // Stats calculations
    const [
      totalUsers,
      usersToday,
      usersThisWeek,
      totalPlaces,
      pendingPlaces,
      approvedPlaces,
      recentUsers
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: todayStart } }),
      User.countDocuments({ createdAt: { $gte: weekStart } }),
      UserPlace.countDocuments(),
      UserPlace.countDocuments({ approved: false }),
      UserPlace.countDocuments({ approved: true }),
      User.find().sort({ createdAt: -1 }).limit(5).select('name email createdAt')
    ]);

    res.json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          newToday: usersToday,
          newThisWeek: usersThisWeek,
          growthRate: totalUsers > 0 ? ((usersThisWeek / totalUsers) * 100).toFixed(1) : 0
        },
        places: {
          total: totalPlaces,
          pending: pendingPlaces,
          approved: approvedPlaces,
          approvalRate: totalPlaces > 0 ? ((approvedPlaces / totalPlaces) * 100).toFixed(1) : 0
        },
        recentUsers
      }
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch statistics' });
  }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private (Admin only)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).select('-password');
    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error('Error fetching users:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
};
