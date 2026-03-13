/**
 * Comment Model
 * Represents a comment on a post in the social media platform
 */

const mongoose = require('mongoose');

// Comment Schema Definition
const commentSchema = new mongoose.Schema({
  // Reference to the post this comment belongs to
  postId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Post ID is required'],
    ref: 'Post'
  },
  
  // Reference to the user who created the comment
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'User ID is required'],
    ref: 'User'
  },
  
  // The comment text
  comment: {
    type: String,
    required: [true, 'Comment text is required'],
    maxlength: [500, 'Comment cannot exceed 500 characters']
  }
}, {
  // Add timestamps for created and updated dates
  timestamps: true
});

// Create and export the Comment model
module.exports = mongoose.model('Comment', commentSchema);
