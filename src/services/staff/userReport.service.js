const { User } = require('../../models'); // Adjust path as needed

async function getUserRegistrationStats(startDate, endDate) {
  try {
    // Validate dates
    if (!startDate || !endDate) {
      throw new Error('Both startDate and endDate are required');
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new Error('Invalid date format');
    }

    const endOfRange = new Date(end);
    endOfRange.setDate(end.getDate() + 1);
    endOfRange.setHours(0, 0, 0, 0);

    const matchStage = {
      $match: {
        createdAt: {
          $gte: start,
          $lt: endOfRange 
        },
        isDeleted: false
      }
    };

    const groupStage = {
      $group: {
        _id: {
          date: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          platform: "$registeredFrom"
        },
        count: { $sum: 1 }
      }
    };

    // Sort by date
    const sortStage = {
      $sort: {
        "_id.date": 1
      }
    };

    const projectStage = {
      $project: {
        _id: 0,
        date: "$_id.date",
        platform: "$_id.platform",
        count: 1
      }
    };

    const pipeline = [
      matchStage,
      groupStage,
      sortStage,
      projectStage
    ];

    const rawData = await User.aggregate(pipeline);

    // Process the data into the requested format
    return formatChartData(rawData, start, end);
  } catch (error) {
    console.error('Error in getUserRegistrationStats:', error);
    throw error;
  }
}

function formatChartData(rawData, startDate, endDate) {
  const result = [];
  const dateMap = {};

  // Initialize dateMap with all dates in range
  const currentDate = new Date(startDate);
  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    dateMap[dateStr] = {
      date: dateStr,
      android: 0,
      ios: 0,
      web: 0,
      total: 0
    };
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Populate counts from raw data
  rawData.forEach(item => {
    const platform = item.platform ? item.platform.toLowerCase() : null;
    if (platform && dateMap[item.date]) {
      if (platform === 'android') {
        dateMap[item.date].android = item.count;
      } else if (platform === 'ios') {
        dateMap[item.date].ios = item.count;
      } else if (platform === 'web') {
        dateMap[item.date].web = item.count;
      }
      // Update total
      dateMap[item.date].total += item.count;
    }
  });

  // Convert to array
  for (const date in dateMap) {
    result.push(dateMap[date]);
  }

  return result;
}

module.exports = {
  getUserRegistrationStats
};