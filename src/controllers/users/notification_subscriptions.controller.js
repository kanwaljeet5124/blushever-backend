const admin = require('../../config/firebase.config');
const {NotificationTopics} = require('../../models');

exports.subscribeToActiveTopics = async (req, res) => {
  try {
    const { fcmToken } = req.body;
    
    if (!fcmToken) {
      return res.status(400).json({ error: 'FCM token is required' });
    }
    const activeTopics = await NotificationTopics.find({ isActive: true });
    console.log('Active Topics:', activeTopics);

    if (!activeTopics.length) {
      return res.status(200).json({ 
        status: true, 
        message: "No active topics found", 
        subscribedTopics: [] 
      });
    }

    // Format topics with required /topics/ prefix
    const formattedTopics = activeTopics.map(topic => `/topics/${topic.name}`);
    
    console.log('Formatted Topics:', formattedTopics);
    
    // Subscribe to each topic individually
    const results = await Promise.all(
      formattedTopics.map(topic => {
        return admin.messaging().subscribeToTopic(fcmToken, topic)
          .then(response => ({ 
            topic, 
            success: true, 
            response 
          }))
          .catch(error => ({ 
            topic, 
            success: false, 
            error: error.message || error.toString() 
          }));
      })
    );

    // Check for failures
    const failedSubscriptions = results.filter(result => !result.success);
    
    if (failedSubscriptions.length > 0) {
      console.error('Failed subscriptions:', failedSubscriptions);
      return res.status(207).json({
        status: true,
        message: "Partial success in subscriptions",
        successCount: results.length - failedSubscriptions.length,
        failures: failedSubscriptions.map(f => ({
          topic: f.topic.replace('/topics/', ''),
          error: f.error
        }))
      });
    }

    res.status(201).json({ 
      status: true,
      message: `Successfully subscribed to ${results.length} topics`,
      data:{subscribedTopics: formattedTopics.map(t => t.replace('/topics/', ''))}
    });
  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({ 
      status: false, 
      error: error.message,
      code: error.code || 'internal_error'
    });
  }
};

exports.unsubscribeFromTopic = async (req, res) => {
  try {
    const { topicId, fcmToken } = req.body;
    
    const topic = await NotificationTopics.findById(topicId);
    if (!topic) return res.status(404).json({ error: 'Topic not found' });

    await admin.messaging().unsubscribeFromTopic(fcmToken, topic.name);

    res.status(200).json({ status: true, message: "Topic unsubscribed successfully." });
  } catch (error) {
    res.status(500).json({ status: false, error: error.message });
  }
};