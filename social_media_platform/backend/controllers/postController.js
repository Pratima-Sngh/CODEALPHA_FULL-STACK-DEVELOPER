/**
 * Post Controller
 * Handles all post-related operations
 */

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

/**
 * @route POST /api/posts
 * @desc Create a new post
 * @access Private
 */
const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const post = await Post.create({
      userId: req.user._id,
      content,
      image: image || ''
    });

    // Populate user details for the created post
    const populatedPost = await Post.findById(post._id)
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username');

    res.status(201).json(populatedPost);
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route GET /api/posts
 * @desc Get all posts (feed)
 * @access Public
 */
const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username')
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route GET /api/posts/feed
 * @desc Get posts from followed users
 * @access Private
 */
const getFeed = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id);
    
    // Get posts from users that current user follows
    const posts = await Post.find({
      userId: { $in: currentUser.following }
    })
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username')
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route GET /api/posts/user/:userId
 * @desc Get posts by user
 * @access Public
 */
const getUserPosts = async (req, res) => {
  try {
    const posts = await Post.find({ userId: req.params.userId })
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username')
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route GET /api/posts/:id
 * @desc Get single post by ID
 * @access Public
 */
const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username')
      .populate({
        path: 'comments',
        populate: { path: 'userId', select: 'username profilePicture' }
      });

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    res.json(post);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route PUT /api/posts/:id
 * @desc Update a post
 * @access Private
 */
const updatePost = async (req, res) => {
  try {
    const { content, image } = req.body;

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user owns the post
    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this post' });
    }

    // Update post
    post.content = content || post.content;
    post.image = image !== undefined ? image : post.image;

    const updatedPost = await post.save();

    const populatedPost = await Post.findById(updatedPost._id)
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username');

    res.json(populatedPost);
  } catch (error) {
    console.error('Update post error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route DELETE /api/posts/:id
 * @desc Delete a post
 * @access Private
 */
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if user owns the post
    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    // Delete all comments on this post
    await Comment.deleteMany({ postId: post._id });

    // Delete the post
    await post.deleteOne();

    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route PUT /api/posts/:id/like
 * @desc Like a post
 * @access Private
 */
const likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if already liked
    if (post.likes.includes(req.user._id)) {
      return res.status(400).json({ message: 'Post already liked' });
    }

    // Add user to likes array
    post.likes.push(req.user._id);
    await post.save();

    const populatedPost = await Post.findById(post._id)
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username');

    res.json(populatedPost);
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @route PUT /api/posts/:id/unlike
 * @desc Unlike a post
 * @access Private
 */
const unlikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Check if not liked
    if (!post.likes.includes(req.user._id)) {
      return res.status(400).json({ message: 'Post not liked yet' });
    }

    // Remove user from likes array
    post.likes = post.likes.filter(
      like => like.toString() !== req.user._id.toString()
    );
    await post.save();

    const populatedPost = await Post.findById(post._id)
      .populate('userId', 'username profilePicture')
      .populate('likes', 'username');

    res.json(populatedPost);
  } catch (error) {
    console.error('Unlike post error:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createPost,
  getAllPosts,
  getFeed,
  getUserPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  unlikePost
};
