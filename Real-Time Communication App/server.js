const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Store room information
const rooms = new Map();

// Socket.io signaling server
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Create a new room
  socket.on('create-room', (callback) => {
    const roomId = uuidv4().substring(0, 8);
    rooms.set(roomId, {
      id: roomId,
      participants: [],
      createdAt: new Date()
    });
    socket.join(roomId);
    console.log(`Room created: ${roomId}`);
    callback({ roomId });
  });

  // Join an existing room
  socket.on('join-room', (roomId, callback) => {
    const room = rooms.get(roomId);
    if (!room) {
      callback({ error: 'Room not found' });
      return;
    }

    socket.join(roomId);
    room.participants.push({
      id: socket.id,
      joinedAt: new Date()
    });

    // Notify others in the room
    socket.to(roomId).emit('user-joined', socket.id);

    // Send existing participants to the new user
    const participants = room.participants
      .filter(p => p.id !== socket.id)
      .map(p => p.id);
    
    callback({ 
      success: true, 
      participants,
      roomId 
    });

    console.log(`User ${socket.id} joined room ${roomId}`);
  });

  // Handle WebRTC signaling - offer
  socket.on('offer', (payload) => {
    console.log('Forwarding offer to:', payload.targetId);
    io.to(payload.targetId).emit('offer', {
      sdp: payload.sdp,
      senderId: socket.id
    });
  });

  // Handle WebRTC signaling - answer
  socket.on('answer', (payload) => {
    console.log('Forwarding answer to:', payload.targetId);
    io.to(payload.targetId).emit('answer', {
      sdp: payload.sdp,
      senderId: socket.id
    });
  });

  // Handle WebRTC signaling - ICE candidate
  socket.on('ice-candidate', (payload) => {
    io.to(payload.targetId).emit('ice-candidate', {
      candidate: payload.candidate,
      senderId: socket.id
    });
  });

  // Handle leaving room
  socket.on('leave-room', (roomId) => {
    handleLeaveRoom(socket, roomId);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    // Find and clean up rooms this user was in
    rooms.forEach((room, roomId) => {
      const participantIndex = room.participants.findIndex(p => p.id === socket.id);
      if (participantIndex !== -1) {
        room.participants.splice(participantIndex, 1);
        socket.to(roomId).emit('user-left', socket.id);
        
        // Clean up empty rooms
        if (room.participants.length === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted (empty)`);
        }
      }
    });
  });
});

function handleLeaveRoom(socket, roomId) {
  const room = rooms.get(roomId);
  if (room) {
    const participantIndex = room.participants.findIndex(p => p.id === socket.id);
    if (participantIndex !== -1) {
      room.participants.splice(participantIndex, 1);
      socket.to(roomId).emit('user-left', socket.id);
      socket.leave(roomId);
      
      // Clean up empty rooms
      if (room.participants.length === 0) {
        rooms.delete(roomId);
        console.log(`Room ${roomId} deleted (empty)`);
      }
    }
  }
}

// Get room info
app.get('/api/room/:roomId', (req, res) => {
  const room = rooms.get(req.params.roomId);
  if (room) {
    res.json({
      id: room.id,
      participantCount: room.participants.length,
      createdAt: room.createdAt
    });
  } else {
    res.status(404).json({ error: 'Room not found' });
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
