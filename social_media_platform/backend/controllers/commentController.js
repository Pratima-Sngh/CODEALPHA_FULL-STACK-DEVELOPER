/**
 * Comment Controller
 * Handles all comment-related operations
 */

const Comment = require('../models/Comment');
const Post = require('../models/Post');

/**
 * @route POST /api/comments
 * @desc Create a new comment
 * @access Private
 */
const createComment = async (req, res) => {
  try {
    const { postId, comment } = req.body;

    if (!comment || comment.trim() === '') {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    if (!postId) {
      return res.status(400).json({ message: 'Post ID is required' });
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Create comment
    const newComment = await Comment.create({
      postId,
      userId: req.user._id,
      comment
    });

    // Populate user details
    const populatedComment = await Comment.findById(newComment._id)
      .populate('userId', 'username profilePicture');

    res.status(201).json(populatedComment);
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route GET /api/comments/post/:postId
 * @desc Get all comments for a post
 * @access Public
 */
const getPostComments = async (req, res) => {
  try {
    const comments = await Comment.find({ postId: req.params.postId })
      .populate('userId', 'username profilePicture')
      .sort({ createdAt: 1 });

    res.json(comments);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route PUT /api/comments/:id
 * @desc Update a comment
 * @access Private
 */
const updateComment = async (req, res) => {
  try {
    const { comment } = req.body;

    const existingComment = await Comment.findById(req.params.id);

    if (!existingComment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user owns the comment
    if (existingComment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this comment' });
    }

    // Update comment
    existingComment.comment = comment || existingComment.comment;
    await existingComment.save();

    const populatedComment = await Comment.findById(existingComment._id)
      .populate('userId', 'username profilePicture');

    res.json(populatedComment);
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route DELETE /api/comments/:id
 * @desc Delete a comment
 * @access Private
 */
const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    // Check if user owns the comment
    if (comment.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this comment' });
    }

    await comment.deleteOne();

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createComment,
  getPostComments,
  updateComment,
  deleteComment
};
