const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body; // role not accepted from client
    
    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields required' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const hash = await bcrypt.hash(password, 12);

    // Determine role server-side: only fixed support agent email gets 'support'
    const supportEmail = (process.env.SUPPORT_AGENT_EMAIL || '').toLowerCase().trim();
    const userEmail = email.toLowerCase().trim();
    const assignedRole = supportEmail && userEmail === supportEmail ? 'support' : 'user';

    const newUser = new User({
      name: name.trim(),
      email: userEmail,
      password: hash,
      role: assignedRole
    });

    await newUser.save();
    
    res.status(201).json({ 
      message: 'Registered successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      }
    });
  } catch (err) { 
    if (err.code === 11000) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    next(err); 
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    
    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check password
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Generate token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        name: user.name,
        role: user.role
      }, 
      process.env.JWT_SECRET || 'dev_secret', 
      { expiresIn: '24h' }
    );

    res.json({ 
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) { 
    next(err); 
  }
}

module.exports = { register, login };
