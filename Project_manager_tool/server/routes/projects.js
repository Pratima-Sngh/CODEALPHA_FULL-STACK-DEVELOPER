const express = require('express');
const Project = require('../models/Project');
const User = require('../models/User');
const Notification = require('../models/Notification');
const auth = require('../middleware/authMiddleware');
const { checkProjectMember, checkProjectAdmin } = require('../middleware/roleMiddleware');

const router = express.Router();

// GET /api/projects - Get all projects for user
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.find({
      'members.user': req.user._id
    })
    .populate('members.user', 'username email avatar')
    .populate('owner', 'username email avatar')
    .sort({ updatedAt: -1 });

    res.json({ projects });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Error fetching projects' });
  }
});

// POST /api/projects - Create new project
router.post('/', auth, async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Project title is required' });
    }

    const project = new Project({
      title,
      description: description || '',
      owner: req.user._id,
      members: [{
        user: req.user._id,
        role: 'owner'
      }]
    });

    await project.save();

    // Populate for response
    await project.populate('members.user', 'username email avatar');
    await project.populate('owner', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:created', { project });
    }

    res.status(201).json({
      message: 'Project created successfully',
      project
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Error creating project' });
  }
});

// GET /api/projects/:id - Get single project
router.get('/:id', auth, checkProjectMember, async (req, res) => {
  try {
    await req.project.populate('members.user', 'username email avatar');
    await req.project.populate('owner', 'username email avatar');

    res.json({ project: req.project });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Error fetching project' });
  }
});

// PUT /api/projects/:id - Update project
router.put('/:id', auth, checkProjectAdmin, async (req, res) => {
  try {
    const { title, description } = req.body;
    const updates = {};

    if (title) updates.title = title;
    if (description !== undefined) updates.description = description;

    const project = await Project.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true }
    )
    .populate('members.user', 'username email avatar')
    .populate('owner', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:updated', { project });
    }

    res.json({
      message: 'Project updated successfully',
      project
    });
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Error updating project' });
  }
});

// DELETE /api/projects/:id - Delete project
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found or you are not the owner' });
    }

    // Delete all related tasks
    const Task = require('../models/Task');
    await Task.deleteMany({ projectId: req.params.id });

    // Delete the project
    await Project.findByIdAndDelete(req.params.id);

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:deleted', { projectId: req.params.id });
    }

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Error deleting project' });
  }
});

// POST /api/projects/:id/invite - Add member to project
router.post('/:id/invite', auth, checkProjectAdmin, async (req, res) => {
  try {
    const { email, role = 'member' } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if user is already a member
    const existingMember = req.project.members.find(
      m => m.user.toString() === user._id.toString()
    );

    if (existingMember) {
      return res.status(400).json({ error: 'User is already a member of this project' });
    }

    // Add member
    req.project.members.push({
      user: user._id,
      role: role
    });

    await req.project.save();

    // Create notification
    const notification = new Notification({
      recipient: user._id,
      type: 'project_invite',
      message: `You have been invited to join "${req.project.title}" as a ${role}`,
      projectId: req.project._id,
      sender: req.user._id
    });

    await notification.save();

    // Populate for response
    await req.project.populate('members.user', 'username email avatar');
    await req.project.populate('owner', 'username email avatar');

    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.emit('project:memberAdded', { 
        project: req.project,
        newMember: user
      });
      
      // Send notification to specific user
      io.to(`user:${user._id}`).emit('notification:new', { notification });
    }

    res.json({
      message: 'Member added successfully',
      project: req.project
    });
  } catch (error) {
    console.error('Error adding member:', error);
    res.status(500).json({ error: 'Error adding member to project' });
  }
});

// PUT /api/projects/:id/members/:memberId - Update member role
router.put('/:id/members/:memberId', auth, checkProjectAdmin, async (req, res) => {
  try {
    const { role } = req.body;

    if (!role || !['admin', 'member'].includes(role)) {
      return res.status(400).json({ error: 'Valid role is required (admin or member)' });
    }

    const memberIndex = req.project.members.findIndex(
      m => m.user.toString() === req.params.memberId
    );

    if (memberIndex === -1) {
      return res.status(404).json({ error: 'Member not found' });
    }

    // Can't change owner's role
    if (req.project.members[memberIndex].role === 'owner') {
      return res.status(400).json({ error: 'Cannot change owner role' });
    }

    req.project.members[memberIndex].role = role;
    await req.project.save();

    await req.project.populate('members.user', 'username email avatar');
    await req.project.populate('owner', 'username email avatar');

    res.json({
      message: 'Member role updated',
      project: req.project
    });
  } catch (error) {
    console.error('Error updating member role:', error);
    res.status(500).json({ error: 'Error updating member role' });
  }
});

// DELETE /api/projects/:id/members/:memberId - Remove member
router.delete('/:id/members/:memberId', auth, async (req, res) => {
  try {
    const isOwner = req.project.owner.toString() === req.user._id.toString();
    const isAdmin = req.project.getUserRole(req.user._id) === 'admin';
    
    // Only owner or admin can remove members
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to remove members' });
    }

    // Can't remove owner
    if (req.params.memberId === req.project.owner.toString()) {
      return res.status(400).json({ error: 'Cannot remove project owner' });
    }

    req.project.members = req.project.members.filter(
      m => m.user.toString() !== req.params.memberId
    );

    await req.project.save();

    await req.project.populate('members.user', 'username email avatar');
    await req.project.populate('owner', 'username email avatar');

    res.json({
      message: 'Member removed',
      project: req.project
    });
  } catch (error) {
    console.error('Error removing member:', error);
    res.status(500).json({ error: 'Error removing member' });
  }
});

module.exports = router;
