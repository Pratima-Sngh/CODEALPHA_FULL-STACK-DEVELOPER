# Social Media Platform

A full-stack mini social media platform built with Node.js, Express, MongoDB, and vanilla HTML/CSS/JS.

## Features

- **User Authentication**: Register and login with JWT tokens
- **User Profiles**: View and edit profile information
- **Posts**: Create, edit, delete posts with optional images
- **Like System**: Like and unlike posts
- **Comments**: Comment on posts
- **Follow System**: Follow and unfollow other users
- **Feed**: View posts from followed users

## Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT Authentication
- bcryptjs for password hashing

### Frontend
- HTML5
- CSS3 (Responsive design)
- Vanilla JavaScript
- Font Awesome icons

## Project Structure

```
social_media_platform/
├── backend/
│   ├── config/
│   │   └── db.js              # Database connection
│   ├── controllers/
│   │   ├── userController.js  # User logic
│   │   ├── postController.js  # Post logic
│   │   └── commentController.js # Comment logic
│   ├── middleware/
│   │   └── auth.js            # JWT authentication
│   ├── models/
│   │   ├── User.js            # User model
│   │   ├── Post.js            # Post model
│   │   └── Comment.js         # Comment model
│   ├── routes/
│   │   ├── userRoutes.js      # User API routes
│   │   ├── postRoutes.js      # Post API routes
│   │   └── commentRoutes.js    # Comment API routes
│   ├── package.json
│   └── server.js               # Server entry point
├── frontend/
│   ├── css/
│   │   └── style.css          # Styles
│   ├── js/
│   │   ├── api.js             # API utilities
│   │   ├── auth.js            # Authentication
│   │   └── app.js             # Main app logic
│   ├── images/
│   │   └── default-avatar.png # Default avatar
│   └── index.html             # Main HTML file
├── README.md
└── .gitignore
```

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)

## Installation & Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd social_media_platform
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Server Configuration
PORT=5000

# MongoDB Connection (use your MongoDB URI)
MONGODB_URI=mongodb://localhost:27017/socialmedia

# JWT Secret Key (change this in production)
JWT_SECRET=your_super_secret_jwt_key_2024
```

### 4. Start MongoDB

If using local MongoDB:

```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows (PowerShell)
net start MongoDB
```

Or use MongoDB Atlas (cloud) by updating the MONGODB_URI in .env

### 5. Start the Backend Server

```bash
cd backend
npm start
```

You should see:
```
Server running on port 5000
MongoDB Connected: localhost
```

### 6. Open the Frontend

Open `frontend/index.html` in your browser, or serve it using a local server:

```bash
# Using Python
cd frontend
python3 -m http.server 8000

# Using Node.js (npx)
npx serve .
```

Then navigate to `http://localhost:8000` (or whatever port you used)

## API Endpoints

### Users
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/users/register | Register new user | No |
| POST | /api/users/login | Login user | No |
| GET | /api/users/profile | Get current user | Yes |
| PUT | /api/users/profile | Update profile | Yes |
| GET | /api/users/:id | Get user by ID | No |
| GET | /api/users | Get all users | No |
| POST | /api/users/follow/:id | Follow user | Yes |
| POST | /api/users/unfollow/:id | Unfollow user | Yes |

### Posts
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/posts | Create post | Yes |
| GET | /api/posts | Get all posts | No |
| GET | /api/posts/feed | Get feed (followed users) | Yes |
| GET | /api/posts/user/:userId | Get user posts | No |
| GET | /api/posts/:id | Get single post | No |
| PUT | /api/posts/:id | Update post | Yes |
| DELETE | /api/posts/:id | Delete post | Yes |
| PUT | /api/posts/:id/like | Like post | Yes |
| PUT | /api/posts/:id/unlike | Unlike post | Yes |

### Comments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/comments | Create comment | Yes |
| GET | /api/comments/post/:postId | Get post comments | No |
| PUT | /api/comments/:id | Update comment | Yes |
| DELETE | /api/comments/:id | Delete comment | Yes |

## Sample Data

The database starts empty. To test the application:

1. Register a new account through the UI
2. Register another account in an incognito window
3. Follow the second user from the first account
4. Create posts and test likes/comments

## Development

### Running in Development Mode

```bash
cd backend
npm run dev
```

This uses nodemon for auto-restart on file changes.

## Screenshots

The application includes:
- Clean login/registration forms
- Modern post creation interface
- Post feed with like and comment features
- User profile pages with follower/following stats
- Responsive design for mobile devices

## Security Notes

- Passwords are hashed using bcryptjs
- JWT tokens expire in 30 days
- API routes are protected with authentication middleware
- Input validation is performed on all endpoints

## License

MIT License
