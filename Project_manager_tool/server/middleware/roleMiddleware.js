const Project = require('../models/Project');

// Middleware to check if user is a member of the project
const checkProjectMember = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const isMember = project.isMember(req.user._id);
    
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error('Error checking project membership:', error);
    res.status(500).json({ error: 'Error checking project membership' });
  }
};

// Middleware to check if user is the owner or admin of the project
const checkProjectAdmin = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const role = project.getUserRole(req.user._id);
    
    if (!role || (role !== 'owner' && role !== 'admin')) {
      return res.status(403).json({ error: 'You do not have admin privileges for this project' });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error('Error checking project admin:', error);
    res.status(500).json({ error: 'Error checking project admin' });
  }
};

// Middleware to check if user is the owner of the project
const checkProjectOwner = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const project = await Project.findById(projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const role = project.getUserRole(req.user._id);
    
    if (role !== 'owner') {
      return res.status(403).json({ error: 'Only the project owner can perform this action' });
    }

    req.project = project;
    next();
  } catch (error) {
    console.error('Error checking project owner:', error);
    res.status(500).json({ error: 'Error checking project owner' });
  }
};

module.exports = {
  checkProjectMember,
  checkProjectAdmin,
  checkProjectOwner
};
