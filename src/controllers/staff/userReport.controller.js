const { userReportService } = require('../../services');
const {Workouts, Recipes, Playlist, Blogs, User} = require('../../models')

async function getUserRegistrationChart(req, res) {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return res.status(400).json({ status: false, message: 'Both startDate and endDate are required' });
    }
    const chartData = await userReportService.getUserRegistrationStats(startDate, endDate);
    res.status(200).json({
        status: true, 
        data:chartData
    });
  } catch (error) {
    console.error('Error in getUserRegistrationChart:', error);
    res.status(500).json({ status: false, message: 'Failed to generate user registration chart' });
  }
}

async function getMatrices(req, res) {
  try {
    const [
      publishedWorkouts,
      unpublishedWorkouts,
      publishedRecipes,
      unpublishedRecipes,
      publishedPlaylists,
      unpublishedPlaylists,
      publishedBlogs,
      unpublishedBlogs,
      totalUsers,
      totalInactiveUsers
    ] = await Promise.all([
      Workouts.countDocuments({ isPublished: true, isDeleted: false }),
      Workouts.countDocuments({ isPublished: false, isDeleted: false }),
      Recipes.countDocuments({ isPublished: true, isDeleted: false }),
      Recipes.countDocuments({ isPublished: false, isDeleted: false }),
      Playlist.countDocuments({ isActive: true, isDeleted: false }),
      Playlist.countDocuments({ isActive: false, isDeleted: false }),
      Blogs.countDocuments({ isPublished: true, isDeleted: false }),
      Blogs.countDocuments({ isPublished: false, isDeleted: false }),
      User.countDocuments({ isDeleted: false, isActive: false }),
      User.countDocuments({ isDeleted: false, isActive: true })
    ]);

    // Format the response
    const formattedMetrics = {
      workouts: {
        published: publishedWorkouts,
        unpublished: unpublishedWorkouts
      },
      recipes: {
        published: publishedRecipes,
        unpublished: unpublishedRecipes
      },
      playlists: {
        published: publishedPlaylists,
        unpublished: unpublishedPlaylists
      },
      blogs: {
        published: publishedBlogs,
        unpublished: unpublishedBlogs
      },
      users: {
        activeUsers: totalUsers,
        inActiveUsers: totalInactiveUsers
      }
    };

    res.status(200).json({
      status: true,
      data: formattedMetrics
    });
  } catch (error) {
    console.error('Error in getMatrics:', error);
    res.status(500).json({ 
      status: false, 
      message: 'Failed to fetch metrics data' 
    });
  }
}

module.exports = {
    getUserRegistrationChart,
    getMatrices
};