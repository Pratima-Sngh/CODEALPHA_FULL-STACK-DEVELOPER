/**
 * Seed Script
 * Populates the database with sample data for testing
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Post = require('./models/Post');
const Comment = require('./models/Comment');

// Sample users data
const sampleUsers = [
    {
        username: 'johndoe',
        email: 'john@example.com',
        password: 'password123',
        bio: 'Software developer passionate about coding',
        profilePicture: ''
    },
    {
        username: 'janedoe',
        email: 'jane@example.com',
        password: 'password123',
        bio: 'Designer and creative thinker',
        profilePicture: ''
    },
    {
        username: 'mikebrown',
        email: 'mike@example.com',
        password: 'password123',
        bio: 'Tech enthusiast and blogger',
        profilePicture: ''
    },
    {
        username: 'sarahsmith',
        email: 'sarah@example.com',
        password: 'password123',
        bio: 'Digital marketing specialist',
        profilePicture: ''
    },
    {
        username: 'alexwilson',
        email: 'alex@example.com',
        password: 'password123',
        bio: 'Photography and travel lover',
        profilePicture: ''
    }
];

// Sample posts content
const samplePosts = [
    'Just finished building my first web application! 🚀',
    'Beautiful sunset today. Nature is amazing! 🌅',
    'Coffee is the fuel that powers my coding sessions ☕',
    'Working on a new project. Excited to share it soon!',
    'Had a great meeting with the team today. Collaboration is key!',
    'Learning new technologies every day. Never stop growing!',
    'Weekend vibes. Time to relax and recharge 🔋',
    'Just read an amazing book about productivity 📚',
    'Grateful for all the support from the community! ❤️',
    'New challenges make us stronger. Bring it on! 💪'
];

// Connect to MongoDB and seed data
const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/socialmedia';
        await mongoose.connect(mongoURI);
        console.log('Connected to MongoDB');

        // Clear existing data
        await User.deleteMany({});
        await Post.deleteMany({});
        await Comment.deleteMany({});
        console.log('Cleared existing data');

        // Create users
        const users = [];
        for (const userData of sampleUsers) {
            const user = await User.create(userData);
            users.push(user);
            console.log(`Created user: ${user.username}`);
        }

        // Create posts
        const posts = [];
        for (let i = 0; i < 15; i++) {
            const randomUser = users[Math.floor(Math.random() * users.length)];
            const randomContent = samplePosts[Math.floor(Math.random() * samplePosts.length)];
            
            const post = await Post.create({
                userId: randomUser._id,
                content: randomContent,
                image: ''
            });
            posts.push(post);
            console.log(`Created post by ${randomUser.username}`);
        }

        // Create some follows
        await User.findByIdAndUpdate(users[0]._id, {
            $addToSet: { following: [users[1]._id, users[2]._id] }
        });
        await User.findByIdAndUpdate(users[1]._id, {
            $addToSet: { following: [users[0]._id] }
        });
        await User.findByIdAndUpdate(users[2]._id, {
            $addToSet: { following: [users[0]._id, users[1]._id, users[3]._id] }
        });

        // Update followers
        for (const user of users) {
            const following = user.following;
            for (const followId of following) {
                await User.findByIdAndUpdate(followId, {
                    $addToSet: { followers: user._id }
                });
            }
        }

        // Add some likes to posts
        for (const post of posts.slice(0, 10)) {
            const randomUser = users[Math.floor(Math.random() * users.length)];
            await Post.findByIdAndUpdate(post._id, {
                $addToSet: { likes: randomUser._id }
            });
        }

        // Add some comments
        const commentTexts = [
            'Great post! 👍',
            'Interesting perspective!',
            'Thanks for sharing!',
            'Well said!',
            'I totally agree!',
            'This is inspiring!',
            'Love this! ❤️'
        ];

        for (const post of posts.slice(0, 8)) {
            const randomUser = users[Math.floor(Math.random() * users.length)];
            const randomComment = commentTexts[Math.floor(Math.random() * commentTexts.length)];
            
            await Comment.create({
                postId: post._id,
                userId: randomUser._id,
                comment: randomComment
            });
            console.log(`Added comment to post by ${post.userId.username}`);
        }

        console.log('\n✅ Database seeded successfully!');
        console.log(`Created ${users.length} users`);
        console.log(`Created ${posts.length} posts`);
        
        // Print sample login credentials
        console.log('\n📝 Sample Login Credentials:');
        sampleUsers.forEach(user => {
            console.log(`  Email: ${user.email}, Password: ${user.password}`);
        });

    } catch (error) {
        console.error('Error seeding database:', error);
    } finally {
        mongoose.disconnect();
        console.log('Disconnected from MongoDB');
    }
};

// Run the seed function
seedDatabase();
