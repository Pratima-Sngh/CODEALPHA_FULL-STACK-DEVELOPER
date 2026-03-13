/**
 * Post Model
 * Represents a post in the social media platform
 */

const mongoose = require('mongoose');

// Post Schema Definition
const postSchema = new mongoose.Schema({
  // Reference to the user who created the post
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'User ID is required'],
    ref: 'User'
  },
  
  // Content text of the post
  content: {
    type: String,
    required: [true, 'Post content is required'],
    maxlength: [1000, 'Post cannot exceed 1000 characters']
  },
  
  // Optional image URL for the post
  image: {
    type: String,
    default: ''
  },
  
  // Array of user IDs who liked this post
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  // Add timestamps for created and updated dates
  timestamps: true
});

// Virtual property for like count
postSchema.virtual('likeCount').get(function() {
  return this.likes.length;
});

// Ensure virtuals are included in JSON
postSchema.set('toJSON', { virtuals: true });
postSchema.set('toObject', { virtuals: true });

// Create and export the Post model
module.exports = mongoose.model('Post', postSchema);
