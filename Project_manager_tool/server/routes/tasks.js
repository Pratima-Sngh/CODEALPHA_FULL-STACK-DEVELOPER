const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const auth = require('../middleware/authMiddleware');
const { checkProjectMember } = require('../middleware/roleMiddleware');

const router = express.Router();

// GET /api/projects/:projectId/tasks - Get all tasks for a project
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { status, priority, assignee } = req.query;

    // Check project membership
    const project = await Project.findById(projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not a member of this project' });
    }

    let query = { projectId };

    // Add filters
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignee) query.assignees = assignee;

    const tasks = await Task.find(query)
      .populate('assignees', 'username email avatar')
      .populate('createdBy', 'username email avatar')
      .sort({ createdAt: -1 });

    res.json({ tasks });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Error fetching tasks' });
  }
});

// GET /api/tasks/my-tasks - Get tasks assigned to current user
router.get('/my-tasks', auth, async (req, res) => {
  try {
    const { status, priority } = req.query;

    let query = { assignees: req.user._id };

    if (status) query.status = status;
    if (priority) query.priority = priority;

    const tasks = await Task.find(query)
      .populate('projectId', 'title')
      .populate('assignees', 'username email avatar')
      .populate('createdBy', 'username email avatar')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json({ tasks });
  } catch (error) {
    console.error('Error fetching my tasks:', error);
    res.status(500).json({ error: 'Error fetching your tasks' });
  }
});

// POST /api/projects/:projectId/tasks - Create new task
router.post('/project/:projectId', auth, async (req, res) => {
  try {
    const { projectId } = req.params;
    const { title, description, status = 'todo', priority = 'medium', dueDate, assignees } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    // Check project membership
    const project = await Project.findById(projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not a member of this project' });
    }

    const task = new Task({
      title,
      description: description || '',
      projectId,
      status,
      priority,
      dueDate: dueDate || null,
      assignees: assignees || [],
      createdBy: req.user._id
    });

    await task.save();

    // Populate for response
    await task.populate('assignees', 'username email avatar');
    await task.populate('createdBy', 'username email avatar');

    // Create notifications for assignees
    if (assignees && assignees.length > 0) {
      for (const assigneeId of assignees) {
        if (assigneeId.toString() !== req.user._id.toString()) {
          const notification = new Notification({
            recipient: assigneeId,
            type: 'task_assigned',
            message: `You have been assigned to task "${title}"`,
            taskId: task._id,
            projectId: projectId,
            sender: req.user._id
          });
          await notification.save();

          // Emit socket event
          const io = req.app.get('io');
          if (io) {
            io.to(`user:${assigneeId}`).emit('notification:new', { notification });
            io.to(`project:${projectId}`).emit('task:created', { task });
          }
        }
      }
    }

    res.status(201).json({
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Error creating task' });
  }
});

// GET /api/tasks/:taskId - Get single task
router.get('/:taskId', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId)
      .populate('assignees', 'username email avatar')
      .populate('createdBy', 'username email avatar')
      .populate('projectId', 'title members');

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user is member of the project
    const project = await Project.findById(task.projectId._id);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to view this task' });
    }

    res.json({ task });
  } catch (error) {
    console.error('Error fetching task:', error);
    res.status(500).json({ error: 'Error fetching task' });
  }
});

// PUT /api/tasks/:taskId - Update task (including status for drag-drop)
router.put('/:taskId', auth, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, checklist } = req.body;

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to update this task' });
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (status !== undefined) updates.status = status;
    if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (checklist !== undefined) updates.checklist = checklist;

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.taskId,
      updates,
      { new: true }
    )
    .populate('assignees', 'username email avatar')
    .populate('createdBy', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('task:updated', { task: updatedTask });
    }

    res.json({
      message: 'Task updated successfully',
      task: updatedTask
    });
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Error updating task' });
  }
});

// DELETE /api/tasks/:taskId - Delete task
router.delete('/:taskId', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to delete this task' });
    }

    // Delete comments
    const Comment = require('../models/Comment');
    await Comment.deleteMany({ taskId: req.params.taskId });

    // Delete task
    await Task.findByIdAndDelete(req.params.taskId);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('task:deleted', { taskId: req.params.taskId });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Error deleting task' });
  }
});

// PATCH /api/tasks/:taskId/assign - Assign member(s) to task
router.patch('/:taskId/assign', auth, async (req, res) => {
  try {
    const { assignees } = req.body;

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to assign to this task' });
    }

    // Get previous assignees for notifications
    const previousAssignees = task.assignees.map(a => a.toString());

    // Update assignees
    task.assignees = assignees || [];
    await task.save();

    // Populate for response
    await task.populate('assignees', 'username email avatar');
    await task.populate('createdBy', 'username email avatar');

    // Create notifications for new assignees
    const newAssignees = task.assignees
      .map(a => a._id.toString())
      .filter(id => !previousAssignees.includes(id));

    for (const assigneeId of newAssignees) {
      const notification = new Notification({
        recipient: assigneeId,
        type: 'task_assigned',
        message: `You have been assigned to task "${task.title}"`,
        taskId: task._id,
        projectId: task.projectId,
        sender: req.user._id
      });
      await notification.save();

      // Emit socket event
      const io = req.app.get('io');
      if (io) {
        io.to(`user:${assigneeId}`).emit('notification:new', { notification });
        io.to(`project:${task.projectId}`).emit('task:updated', { task });
      }
    }

    res.json({
      message: 'Assignees updated',
      task
    });
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({ error: 'Error assigning task' });
  }
});

// PATCH /api/tasks/:taskId/status - Quick status update (for drag-drop)
router.patch('/:taskId/status', auth, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['todo', 'inprogress', 'inreview', 'done'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check project membership
    const project = await Project.findById(task.projectId);
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({ error: 'Not authorized to update this task' });
    }

    const previousStatus = task.status;
    task.status = status;
    await task.save();

    // Populate for response
    await task.populate('assignees', 'username email avatar');
    await task.populate('createdBy', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('task:moved', { 
        task,
        previousStatus,
        newStatus: status
      });
    }

    res.json({
      message: 'Task status updated',
      task
    });
  } catch (error) {
    console.error('Error updating task status:', error);
    res.status(500).json({ error: 'Error updating task status' });
  }
});

module.exports = router;
