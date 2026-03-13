const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = (io) => {
  // Store online users
  const onlineUsers = new Map();

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
      const user = await User.findById(decoded.userId).select('username email avatar');

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.user.username}`);

    // Add user to online users
    onlineUsers.set(socket.user._id.toString(), {
      socketId: socket.id,
      user: socket.user
    });

    // Broadcast online users
    io.emit('users:online', Array.from(onlineUsers.values()).map(u => u.user));

    // Join user's personal room
    socket.join(`user:${socket.user._id}`);

    // Handle joining project rooms
    socket.on('project:join', (projectId) => {
      socket.join(`project:${projectId}`);
      console.log(`${socket.user.username} joined project: ${projectId}`);
    });

    // Handle leaving project rooms
    socket.on('project:leave', (projectId) => {
      socket.leave(`project:${projectId}`);
      console.log(`${socket.user.username} left project: ${projectId}`);
    });

    // Handle typing indicators
    socket.on('typing:start', ({ taskId, projectId }) => {
      socket.to(`project:${projectId}`).emit('typing:indicator', {
        user: socket.user,
        taskId,
        isTyping: true
      });
    });

    socket.on('typing:stop', ({ taskId, projectId }) => {
      socket.to(`project:${projectId}`).emit('typing:indicator', {
        user: socket.user,
        taskId,
        isTyping: false
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.user.username}`);
      
      // Remove from online users
      onlineUsers.delete(socket.user._id.toString());
      
      // Broadcast updated online users
      io.emit('users:online', Array.from(onlineUsers.values()).map(u => u.user));
    });
  });

  return io;
};
