const express = require('express');
const path = require('path');
const morgan = require('morgan');
const dotenv = require('dotenv');
const http = require('http');
const jwt = require('jsonwebtoken');
const { connectRedis, pingRedis, isEnabled: redisEnabled } = require('./config/redis');

// Load environment variables
dotenv.config();

// Import database connection
const connectDB = require('./config/database');
const Destination = require('./models/Destination');
const Review = require('./models/Review');
const User = require('./models/User'); // moved above support elevation logic

const engine = require('ejs-mate');
const app = express();
const server = http.createServer(app);
let io; // will initialize after app setup
const PORT = process.env.PORT || 3000;
// Support registry
const { addSupportAgent, removeSupportAgent, pickSupportAgent, listSupportAgents } = require('./supportRegistry');

// Connect to MongoDB then ensure fixed support agent role
connectDB().then(async () => {
  try {
    const supportEmail = (process.env.SUPPORT_AGENT_EMAIL || '').toLowerCase().trim();
    if (!supportEmail) return; // not configured
    const existing = await User.findOne({ email: supportEmail });
    if (!existing) {
      console.warn('[Support] SUPPORT_AGENT_EMAIL configured but user not found. Register this user manually.');
      return;
    }
    if (existing.role !== 'support') {
      existing.role = 'support';
      await existing.save();
      console.log(`[Support] Elevated ${supportEmail} to support role.`);
    } else {
      console.log(`[Support] ${supportEmail} already has support role.`);
    }
  } catch (e) {
    console.warn('[Support] Failed to ensure support agent role:', e.message);
  }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.engine('ejs', engine); 
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));



// Routers
const authRoutes = require('./routes/authRoutes');
const destinationRoutes = require('./routes/destinationRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
let supportRoutes;

app.use('/api', authRoutes);
app.use('/api', destinationRoutes);
app.use('/api', bookingRoutes);
app.use('/api/reviews', reviewRoutes);

try {
  const chatRoutes = require('./routes/chatRoutes');
  app.use('/api/chat', chatRoutes);
  supportRoutes = require('./routes/supportRoutes');
  app.use('/api/support', supportRoutes);
} catch(e) {
  
}

// Pages
app.get('/', async (req, res, next) => {
  try {
    const destinations = await Destination.find().sort({ rating: -1 });
    // Transform for frontend compatibility
    const transformedDestinations = destinations.map(dest => ({
      id: dest.destinationId,
      name: dest.name,
      image: dest.image,
      description: dest.description,
      price: dest.price,
      duration: dest.duration,
      highlights: dest.highlights,
      category: dest.category,
      rating: dest.rating
    }));
    res.render('home', { destinations: transformedDestinations });
  } catch (err) { next(err); }
});

app.get('/login', (req, res) => res.render('login'));
app.get('/register', (req, res) => res.render('register'));

// Destination detail page
app.get('/destination/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const destination = await Destination.findOne({ destinationId: id });
    if (!destination) {
      return res.status(404).render('error', { message: 'Destination not found' });
    }
    
    const reviews = await Review.find({ destinationId: id })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    // Transform destination for frontend compatibility
    const transformedDestination = {
      id: destination.destinationId,
      name: destination.name,
      image: destination.image,
      description: destination.description,
      price: destination.price,
      duration: destination.duration,
      highlights: destination.highlights,
      category: destination.category,
      rating: destination.rating
    };

    // Transform reviews for frontend compatibility
    const transformedReviews = reviews.map(review => ({
      id: review._id,
      destinationId: review.destinationId,
      userId: review.userId,
      rating: review.rating,
      comment: review.comment,
      userName: review.user?.name || 'Anonymous',
      createdAt: review.createdAt
    }));

    res.render('destination', { 
      destination: transformedDestination, 
      reviews: transformedReviews 
    });
  } catch (err) { next(err); }
});


app.get('/dashboard', (req, res) => {
  res.render('dashboard');
});


app.get('/support', (req, res) => {
  res.render('support_dashboard');
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (req.originalUrl.startsWith('/api')) {
    res.status(500).json({ error: err.message || 'Server error' });
  } else {
    res.status(500).render('error', { message: err.message || 'Server error' });
  }
});

// Health endpoints
app.get('/health/redis', async (req, res) => {
  try {
    if (!redisEnabled) return res.status(200).json({ redis: 'disabled' });
    const ok = await pingRedis();
    res.status(ok ? 200 : 500).json({ redis: ok ? 'ok' : 'down' });
  } catch (e) {
    res.status(500).json({ redis: 'down', error: e.message });
  }
});

// Initialize Socket.IO
try {
  const { Server } = require('socket.io');
  io = new Server(server);

  // JWT auth for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication token missing'));
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
      socket.user = { id: decoded.id, name: decoded.name, email: decoded.email, role: decoded.role || 'user' };
      return next();
    } catch (err) {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.user.id);
    socket.join(`user:${userId}`);
    if (socket.user.role === 'support') {
      addSupportAgent({ id: userId, name: socket.user.name, email: socket.user.email, socketId: socket.id });
    }

    socket.on('private_message', async (payload, ack) => {
      try {
        const { toUserId, toEmail, content } = payload || {};
        if ((!toUserId && !toEmail) || !content || !content.trim()) {
          if (ack) ack({ ok: false, error: 'Recipient and content required' });
          return;
        }
        // Resolve recipient by email if provided
        let targetUserId = toUserId;
        let targetName;
        let targetEmail;
        if (!targetUserId && toEmail) {
          try {
            const recipient = await User.findOne({ email: String(toEmail).toLowerCase().trim() }).select('_id name email');
            if (!recipient) {
              if (ack) ack({ ok: false, error: 'Recipient email not found' });
              return;
            }
            targetUserId = String(recipient._id);
            targetName = recipient.name;
            targetEmail = recipient.email;
          } catch (e) {
            if (ack) ack({ ok: false, error: 'Failed to resolve email' });
            return;
          }
        }
        // Persist message if model exists
        let saved = null;
        try {
          const ChatMessage = require('./models/ChatMessage');
          saved = await ChatMessage.create({
            fromUserId: socket.user.id,
            fromName: socket.user.name,
            fromEmail: socket.user.email,
            toUserId: targetUserId,
            toName: targetName,
            toEmail: targetEmail || toEmail,
            content: content.trim()
          });
        } catch (e) {
          // Model may not exist; proceed without persistence
        }

        const message = saved ? {
          id: saved._id,
          fromUserId: String(saved.fromUserId),
          fromName: saved.fromName,
          fromEmail: saved.fromEmail,
          toUserId: String(saved.toUserId),
          toName: saved.toName,
          toEmail: saved.toEmail,
          content: saved.content,
          createdAt: saved.createdAt
        } : {
          id: undefined,
          fromUserId: userId,
          fromName: socket.user.name,
          fromEmail: socket.user.email,
          toUserId: String(targetUserId),
          toName: targetName,
          toEmail: targetEmail || toEmail,
          content: content.trim(),
          createdAt: new Date().toISOString()
        };

        
        io.to(`user:${message.toUserId}`).emit('private_message', message);
        if (ack) ack({ ok: true, message });
      } catch (err) {
        if (ack) ack({ ok: false, error: err.message });
      }
    });

    socket.on('disconnect', () => {
      if (socket.user.role === 'support') {
        removeSupportAgent(userId);
      }
    });
  });
} catch (e) {
  console.warn('Socket.IO not initialized:', e.message);
}

server.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  try {
    await connectRedis();
  } catch (e) {
    console.warn('Redis not connected at startup:', e.message);
  }
});
