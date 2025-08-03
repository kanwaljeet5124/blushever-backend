const {NotificationTopics} = require('../../models');

exports.createTopic = async (req, res) => {
  try {
    const { name } = req.body;
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
      return res.status(400).json({ 
        status: false,
        message: "Topic name can only contain letters, numbers, underscores and hyphens",
        error: 'Topic name can only contain letters, numbers, underscores and hyphens' });
    }

    const topic = await NotificationTopics.create({ name });
    
    res.status(201).json({
        status: true,
        data: topic,
        message: "Topic created"
    });
  } catch (error) {
    res.status(500).json({
        status: false,
        message: "Something went wrong while creating topic",
        error: error.message 
    });
  }
};

exports.getAllTopics = async (req, res) => {
  try {
    const topics = await NotificationTopics.find({ isActive: true });
    res.status(200).json({
        status: true,
        data: topics
    });
  } catch (error) {
    res.status(500).json({ 
        status: false,
        error: error.message 
    });
  }
};

exports.getSingleTopics = async (req, res) => {
  try {
    const id = req.params.id;
    const topics = await NotificationTopics.find({ _id: id, isActive: true });
    res.status(200).json({
        status: true,
        data: topics
    });
  } catch (error) {
    res.status(500).json({ 
        status: false,
        error: error.message 
    });
  }
};