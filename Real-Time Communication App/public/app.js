// Video Conferencing App - WebRTC Implementation

class VideoConferenceApp {
  constructor() {
    this.socket = null;
    this.localStream = null;
    this.screenStream = null;
    this.peerConnections = new Map();
    this.currentRoomId = null;
    this.isAudioEnabled = true;
    this.isVideoEnabled = true;
    this.isScreenSharing = false;

    // ICE servers configuration (using STUN servers)
    this.iceServers = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    this.initializeApp();
  }

  initializeApp() {
    this.socket = io();

    // DOM Elements
    this.elements = {
      landingPage: document.getElementById('landing-page'),
      meetingPage: document.getElementById('meeting-page'),
      createRoomBtn: document.getElementById('create-room-btn'),
      joinRoomBtn: document.getElementById('join-room-btn'),
      roomInput: document.getElementById('room-input'),
      roomLink: document.getElementById('room-link'),
      meetingLink: document.getElementById('meeting-link'),
      copyLinkBtn: document.getElementById('copy-link-btn'),
      meetingIdDisplay: document.getElementById('meeting-id-display'),
      participantCount: document.getElementById('count'),
      videoGrid: document.getElementById('video-grid'),
      localVideo: document.getElementById('local-video'),
      localVideoContainer: document.getElementById('local-video-container'),
      toggleMicBtn: document.getElementById('toggle-mic-btn'),
      toggleCameraBtn: document.getElementById('toggle-camera-btn'),
      screenShareBtn: document.getElementById('screen-share-btn'),
      micBtn: document.getElementById('mic-btn'),
      cameraBtn: document.getElementById('camera-btn'),
      shareScreenBtn: document.getElementById('share-screen-btn'),
      leaveBtn: document.getElementById('leave-btn'),
      leaveMeetingBtn: document.getElementById('leave-meeting-btn'),
      chatBtn: document.getElementById('chat-btn'),
      chatPanel: document.getElementById('chat-panel'),
      closeChat: document.getElementById('close-chat'),
      participantsBtn: document.getElementById('participants-btn'),
      participantsPanel: document.getElementById('participants-panel'),
      closeParticipants: document.getElementById('close-participants'),
      chatInput: document.getElementById('chat-input'),
      sendChatBtn: document.getElementById('send-chat-btn'),
      chatMessages: document.getElementById('chat-messages'),
      participantsList: document.getElementById('participants-list'),
      participantsListCount: document.getElementById('participants-list-count')
    };

    this.setupEventListeners();
    this.setupSocketListeners();
  }

  setupEventListeners() {
    // Create room
    this.elements.createRoomBtn.addEventListener('click', () => this.createRoom());

    // Join room
    this.elements.joinRoomBtn.addEventListener('click', () => this.joinRoom());
    this.elements.roomInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.joinRoom();
    });

    // Copy link
    this.elements.copyLinkBtn.addEventListener('click', () => this.copyMeetingLink());

    // Media controls
    this.elements.toggleMicBtn.addEventListener('click', () => this.toggleAudio());
    this.elements.toggleCameraBtn.addEventListener('click', () => this.toggleVideo());
    this.elements.screenShareBtn.addEventListener('click', () => this.toggleScreenShare());

    this.elements.micBtn.addEventListener('click', () => this.toggleAudio());
    this.elements.cameraBtn.addEventListener('click', () => this.toggleVideo());
    this.elements.shareScreenBtn.addEventListener('click', () => this.toggleScreenShare());

    // Leave meeting
    this.elements.leaveBtn.addEventListener('click', () => this.leaveMeeting());
    this.elements.leaveMeetingBtn.addEventListener('click', () => this.leaveMeeting());

    // Chat
    this.elements.chatBtn.addEventListener('click', () => this.toggleChat());
    this.elements.closeChat.addEventListener('click', () => this.toggleChat());
    this.elements.sendChatBtn.addEventListener('click', () => this.sendChatMessage());
    this.elements.chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendChatMessage();
    });

    // Participants
    this.elements.participantsBtn.addEventListener('click', () => this.toggleParticipants());
    this.elements.closeParticipants.addEventListener('click', () => this.toggleParticipants());

    // Handle window close
    window.addEventListener('beforeunload', () => {
      this.leaveMeeting();
    });
  }

  setupSocketListeners() {
    // User joined
    this.socket.on('user-joined', async (userId) => {
      console.log('User joined:', userId);
      this.updateParticipantCount();
      await this.createPeerConnection(userId, true);
    });

    // User left
    this.socket.on('user-left', (userId) => {
      console.log('User left:', userId);
      this.removePeerConnection(userId);
      this.updateParticipantCount();
    });

    // Offer received
    this.socket.on('offer', async (payload) => {
      console.log('Received offer from:', payload.senderId);
      const pc = await this.createPeerConnection(payload.senderId, false);
      await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.socket.emit('answer', {
        targetId: payload.senderId,
        sdp: answer
      });
    });

    // Answer received
    this.socket.on('answer', async (payload) => {
      console.log('Received answer from:', payload.senderId);
      const pc = this.peerConnections.get(payload.senderId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
      }
    });

    // ICE candidate received
    this.socket.on('ice-candidate', async (payload) => {
      console.log('Received ICE candidate from:', payload.senderId);
      const pc = this.peerConnections.get(payload.senderId);
      if (pc && payload.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    });
  }

  async createRoom() {
    try {
      // Get local media
      await this.getLocalMedia();

      // Create room on server
      this.socket.emit('create-room', (response) => {
        if (response.roomId) {
          this.currentRoomId = response.roomId;
          this.showMeetingPage(response.roomId);
          this.showMeetingLink(response.roomId);
        }
      });
    } catch (err) {
      console.error('Error creating room:', err);
      alert('Failed to access camera/microphone. Please check permissions.');
    }
  }

  async joinRoom() {
    const roomId = this.elements.roomInput.value.trim();
    if (!roomId) {
      alert('Please enter a meeting code');
      return;
    }

    try {
      // Get local media
      await this.getLocalMedia();

      // Join room on server
      this.socket.emit('join-room', roomId, async (response) => {
        if (response.error) {
          alert(response.error);
          return;
        }

        this.currentRoomId = roomId;
        this.showMeetingPage(roomId);

        // Connect to existing participants
        if (response.participants && response.participants.length > 0) {
          for (const participantId of response.participants) {
            await this.createPeerConnection(participantId, true);
          }
        }
      });
    } catch (err) {
      console.error('Error joining room:', err);
      alert('Failed to access camera/microphone. Please check permissions.');
    }
  }

  async getLocalMedia() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      const localVideo = this.elements.localVideo;
      localVideo.srcObject = this.localStream;
    } catch (err) {
      console.error('Error getting local media:', err);
      throw err;
    }
  }

  async createPeerConnection(peerId, createOffer) {
    console.log('Creating peer connection with:', peerId);

    const pc = new RTCPeerConnection(this.iceServers);
    this.peerConnections.set(peerId, pc);

    // Add local tracks to the connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        pc.addTrack(track, this.localStream);
      });
    }

    // Handle incoming tracks
    pc.ontrack = (event) => {
      console.log('Received remote track from:', peerId);
      this.handleRemoteStream(peerId, event.streams[0]);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('ice-candidate', {
          targetId: peerId,
          candidate: event.candidate
        });
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log('Connection state with', peerId, ':', pc.connectionState);
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        this.removePeerConnection(peerId);
      }
    };

    // Create and send offer if needed
    if (createOffer) {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.socket.emit('offer', {
          targetId: peerId,
          sdp: offer
        });
      } catch (err) {
        console.error('Error creating offer:', err);
      }
    }

    // Create video element for this peer
    this.createPeerVideoElement(peerId);

    return pc;
  }

  createPeerVideoElement(peerId) {
    const videoGrid = this.elements.videoGrid;
    
    // Check if element already exists
    let videoContainer = document.getElementById(`peer-${peerId}`);
    if (videoContainer) return;

    videoContainer = document.createElement('div');
    videoContainer.className = 'video-container';
    videoContainer.id = `peer-${peerId}`;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;

    const overlay = document.createElement('div');
    overlay.className = 'video-overlay';
    overlay.innerHTML = `<span class="participant-name">Participant ${peerId.substring(0, 6)}</span>`;

    videoContainer.appendChild(video);
    videoContainer.appendChild(overlay);
    videoGrid.appendChild(videoContainer);
  }

  handleRemoteStream(peerId, stream) {
    const videoContainer = document.getElementById(`peer-${peerId}`);
    if (videoContainer) {
      const video = videoContainer.querySelector('video');
      if (video) {
        video.srcObject = stream;
      }
    }
  }

  removePeerConnection(peerId) {
    const pc = this.peerConnections.get(peerId);
    if (pc) {
      pc.close();
      this.peerConnections.delete(peerId);
    }

    // Remove video element
    const videoContainer = document.getElementById(`peer-${peerId}`);
    if (videoContainer) {
      videoContainer.remove();
    }
  }

  // Media Controls
  toggleAudio() {
    this.isAudioEnabled = !this.isAudioEnabled;
    
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach(track => {
        track.enabled = this.isAudioEnabled;
      });
    }

    // Update UI
    this.updateControlButton('mic', this.isAudioEnabled);
  }

  toggleVideo() {
    this.isVideoEnabled = !this.isVideoEnabled;
    
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach(track => {
        track.enabled = this.isVideoEnabled;
      });
    }

    // Update UI
    this.updateControlButton('camera', this.isVideoEnabled);
  }

  async toggleScreenShare() {
    if (this.isScreenSharing) {
      // Stop screen sharing
      this.stopScreenShare();
    } else {
      // Start screen sharing
      await this.startScreenShare();
    }
  }

  async startScreenShare() {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false
      });

      // Replace video track in all peer connections
      const videoTrack = this.screenStream.getVideoTracks()[0];
      
      this.peerConnections.forEach((pc, peerId) => {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });

      // Handle screen share stop (when user clicks browser's stop button)
      videoTrack.onended = () => {
        this.stopScreenShare();
      };

      // Show screen share indicator on local video
      this.elements.localVideoContainer.classList.add('screen-sharing');
      
      this.isScreenSharing = true;
      this.updateControlButton('screenShare', true);
      
      console.log('Screen sharing started');
    } catch (err) {
      console.error('Error starting screen share:', err);
    }
  }

  stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // Replace with camera video in all peer connections
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      
      this.peerConnections.forEach((pc, peerId) => {
        const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }
      });
    }

    this.elements.localVideoContainer.classList.remove('screen-sharing');
    this.isScreenSharing = false;
    this.updateControlButton('screenShare', false);
    
    console.log('Screen sharing stopped');
  }

  updateControlButton(type, isActive) {
    const buttons = {
      mic: [this.elements.toggleMicBtn, this.elements.micBtn],
      camera: [this.elements.toggleCameraBtn, this.elements.cameraBtn],
      screenShare: [this.elements.screenShareBtn, this.elements.shareScreenBtn]
    };

    const btns = buttons[type];
    if (!btns) return;

    btns.forEach(btn => {
      if (!btn) return;
      
      if (isActive) {
        btn.classList.add('active');
        btn.classList.remove('inactive');
        
        // Update icon
        const icon = btn.querySelector('i');
        if (icon) {
          if (type === 'mic') icon.className = 'fas fa-microphone';
          if (type === 'camera') icon.className = 'fas fa-video';
          if (type === 'screenShare') icon.className = 'fas fa-desktop';
        }
        
        // Update text for footer buttons
        const span = btn.querySelector('span');
        if (span) {
          if (type === 'mic') span.textContent = 'Mute';
          if (type === 'camera') span.textContent = 'Stop Video';
          if (type === 'screenShare') span.textContent = 'Share Screen';
        }
      } else {
        btn.classList.remove('active');
        btn.classList.add('inactive');
        
        const icon = btn.querySelector('i');
        if (icon) {
          if (type === 'mic') icon.className = 'fas fa-microphone-slash';
          if (type === 'camera') icon.className = 'fas fa-video-slash';
          if (type === 'screenShare') icon.className = 'fas fa-desktop';
        }
        
        const span = btn.querySelector('span');
        if (span) {
          if (type === 'mic') span.textContent = 'Unmute';
          if (type === 'camera') span.textContent = 'Start Video';
          if (type === 'screenShare') span.textContent = 'Stop Sharing';
        }
      }
    });
  }

  // UI Functions
  showMeetingPage(roomId) {
    this.elements.landingPage.classList.remove('active');
    this.elements.meetingPage.classList.add('active');
    this.elements.meetingIdDisplay.textContent = `Meeting: ${roomId}`;
  }

  showMeetingLink(roomId) {
    const link = `${window.location.origin}?room=${roomId}`;
    this.elements.meetingLink.value = link;
    this.elements.roomLink.classList.remove('hidden');
  }

  copyMeetingLink() {
    const linkInput = this.elements.meetingLink;
    linkInput.select();
    document.execCommand('copy');
    
    const btn = this.elements.copyLinkBtn;
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> Copied';
    setTimeout(() => {
      btn.innerHTML = originalText;
    }, 2000);
  }

  updateParticipantCount() {
    const count = this.peerConnections.size + 1;
    this.elements.participantCount.textContent = count;
    this.elements.participantsListCount.textContent = count;
  }

  toggleChat() {
    this.elements.chatPanel.classList.toggle('hidden');
    this.elements.participantsPanel.classList.add('hidden');
  }

  toggleParticipants() {
    this.elements.participantsPanel.classList.toggle('hidden');
    this.elements.chatPanel.classList.add('hidden');
  }

  sendChatMessage() {
    const message = this.elements.chatInput.value.trim();
    if (!message) return;

    // Add message to chat
    this.addChatMessage('You', message);
    this.elements.chatInput.value = '';
  }

  addChatMessage(sender, message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'chat-message self';
    messageDiv.innerHTML = `
      <div class="sender">${sender}</div>
      <div class="message">${message}</div>
    `;
    this.elements.chatMessages.appendChild(messageDiv);
    this.elements.chatMessages.scrollTop = this.elements.chatMessages.scrollHeight;
  }

  async leaveMeeting() {
    // Stop all media tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
    }

    // Close all peer connections
    this.peerConnections.forEach((pc, peerId) => {
      pc.close();
    });
    this.peerConnections.clear();

    // Leave room on server
    if (this.currentRoomId) {
      this.socket.emit('leave-room', this.currentRoomId);
    }

    // Reset UI
    this.elements.meetingPage.classList.remove('active');
    this.elements.landingPage.classList.add('active');
    this.elements.roomLink.classList.add('hidden');
    this.elements.roomInput.value = '';
    
    // Clear video grid
    const videoGrid = this.elements.videoGrid;
    while (videoGrid.children.length > 1) {
      videoGrid.removeChild(videoGrid.lastChild);
    }

    this.currentRoomId = null;
  }
}

// Initialize the app
const app = new VideoConferenceApp();

// Check for room ID in URL
const urlParams = new URLSearchParams(window.location.search);
const roomIdFromUrl = urlParams.get('room');
if (roomIdFromUrl) {
  document.getElementById('room-input').value = roomIdFromUrl;
}
