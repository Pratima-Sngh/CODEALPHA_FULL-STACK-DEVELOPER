const express = require('express');
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const User = require('../models/User');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/tasks/:taskId/comments - Get comments for a task
router.get('/task/:taskId', auth, async (req, res) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to view comments' });
    }

    const comments = await Comment.find({ taskId })
      .populate('author', 'username email avatar')
      .sort({ createdAt: -1 });

    res.json({ comments });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Error fetching comments' });
  }
});

// POST /api/tasks/:taskId/comments - Add comment to task
router.post('/task/:taskId', auth, async (req, res) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to comment on this task' });
    }

    const comment = new Comment({
      taskId,
      author: req.user._id,
      content: content.trim()
    });

    await comment.save();
    await comment.populate('author', 'username email avatar');

    // Extract mentions from content (@username)
    const mentionRegex = /@(\w+)/g;
    const mentions = content.match(mentionRegex);

    if (mentions) {
      const usernames = mentions.map(m => m.substring(1));
      const mentionedUsers = await User.find({ username: { $in: usernames } });

      for (const user of mentionedUsers) {
        if (user._id.toString() !== req.user._id.toString()) {
          const notification = new Notification({
            recipient: user._id,
            type: 'mention',
            message: `${req.user.username} mentioned you in a comment: "${content.substring(0, 50)}..."`,
            taskId: task._id,
            projectId: task.projectId,
            sender: req.user._id
          });
          await notification.save();

          const io = req.app.get('io');
          if (io) {
            io.to(`user:${user._id}`).emit('notification:new', { notification });
          }
        }
      }
    }

    // Notify assignees (except comment author)
    const assignees = task.assignees.filter(
      a => a.toString() !== req.user._id.toString()
    );

    for (const assigneeId of assignees) {
      const notification = new Notification({
        recipient: assigneeId,
        type: 'comment',
        message: `${req.user.username} commented on task "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        sender: req.user._id
      });
      await notification.save();

      const io = req.app.get('io');
      if (io) {
        io.to(`user:${assigneeId}`).emit('notification:new', { notification });
      }
    }

    // Emit socket event for real-time comment
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('comment:created', { 
        comment,
        taskId
      });
    }

    res.status(201).json({
      message: 'Comment added successfully',
      comment
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Error adding comment' });
  }
});

// PUT /api/comments/:commentId - Edit comment
router.put('/:commentId', auth, async (req, res) => {
  try {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to edit this comment' });
    }

    comment.content = content.trim();
    await comment.save();
    await comment.populate('author', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${comment.taskId}`).emit('comment:updated', { comment });
    }

    res.json({
      message: 'Comment updated successfully',
      comment
    });
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(500).json({ error: 'Error updating comment' });
  }
});

// DELETE /api/comments/:commentId - Delete comment
router.delete('/:commentId', auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    const taskId = comment.taskId;
    await Comment.findByIdAndDelete(req.params.commentId);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${taskId}`).emit('comment:deleted', { 
        commentId: req.params.commentId,
        taskId
      });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Error deleting comment' });
  }
});

module.exports = router;
