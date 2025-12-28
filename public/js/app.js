// Enhanced Front-end script for Travel Explorer
let destinations = [];

// API Helper with better error handling
async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  
  try {
    const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (err) {
    console.error('API Error:', err);
    throw err;
  }
}

// Show toast notifications
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
  toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
  toast.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 5000);
}

// Check authentication status
function checkAuth() {
  const token = localStorage.getItem('token');
  const loginNav = document.getElementById('loginNav');
  const registerNav = document.getElementById('registerNav');
  const dashboardNav = document.getElementById('dashboardNav');
  const logoutNav = document.getElementById('logoutNav');
  
  if (token) {
    if (loginNav) loginNav.style.display = 'none';
    if (registerNav) registerNav.style.display = 'none';
    if (dashboardNav) dashboardNav.style.display = 'block';
    if (logoutNav) logoutNav.style.display = 'block';
  } else {
    if (loginNav) loginNav.style.display = 'block';
    if (registerNav) registerNav.style.display = 'block';
    if (dashboardNav) dashboardNav.style.display = 'none';
    if (logoutNav) logoutNav.style.display = 'none';
  }
}

// Logout function
function logout() {
  localStorage.removeItem('token');
  showToast('Logged out successfully!', 'info');
  setTimeout(() => window.location.href = '/', 1000);
}

// Load destinations data
async function loadDestinations() {
  try {
    destinations = await api('/api/destinations');
  } catch (err) {
    console.error('Failed to load destinations:', err);
  }
}

// Search destinations
function searchDestinations() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  const cards = document.querySelectorAll('.destination-card');
  
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.style.display = text.includes(query) ? 'block' : 'none';
  });
}

// Filter destinations by category
function filterDestinations(category) {
  const cards = document.querySelectorAll('.destination-card');
  const buttons = document.querySelectorAll('.filter-btn');
  
  // Update active button
  buttons.forEach(btn => btn.classList.remove('active'));
  document.querySelector(`[data-category="${category}"]`).classList.add('active');
  
  cards.forEach(card => {
    if (category === 'all' || card.dataset.category === category) {
      card.style.display = 'block';
    } else {
      card.style.display = 'none';
    }
  });
}

// Register form
const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(registerForm));
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Creating Account...';
      
      await api('/api/register', 'POST', formData);
      showToast('Account created successfully! Please login.', 'success');
      setTimeout(() => window.location.href = '/login', 2000);
    } catch (err) {
      showToast(err.message, 'danger');
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-user-plus me-2"></i>Create Account';
    }
  });
}

// Login form
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(loginForm));
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Signing In...';
      
      const data = await api('/api/login', 'POST', formData);
      localStorage.setItem('token', data.token);
      showToast('Welcome back! Redirecting to dashboard...', 'success');
      setTimeout(() => window.location.href = '/dashboard', 1500);
    } catch (err) {
      showToast(err.message, 'danger');
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-sign-in-alt me-2"></i>Sign In';
    }
  });
}

// Enhanced Dashboard bookings
async function loadBookings() {
  const container = document.getElementById('bookingsContainer');
  const tableContainer = document.getElementById('bookingsTableContainer');
  const emptyState = document.getElementById('emptyBookings');
  const table = document.querySelector('#bookingsTable tbody');
  
  if (!container) return;
  
  try {
    const bookings = await api('/api/bookings');
    await loadDestinations(); // Ensure destinations are loaded
    
    if (bookings.length === 0) {
      container.classList.add('d-none');
      if (tableContainer) tableContainer.classList.add('d-none');
      if (emptyState) emptyState.classList.remove('d-none');
    } else {
      container.classList.add('d-none');
      if (tableContainer) tableContainer.classList.remove('d-none');
      if (emptyState) emptyState.classList.add('d-none');
      
      if (table) {
        table.innerHTML = bookings.map((booking, i) => {
          const destination = destinations.find(d => d.id === booking.destinationId);
          const destName = destination ? destination.name : booking.destinationId;
          const bookingDate = new Date(booking.createdAt).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
          });
          const travelDate = new Date(booking.date).toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
          });
          const status = booking.status || 'upcoming';
          const statusClass = status === 'upcoming' ? 'bg-success' : 
                             status === 'completed' ? 'bg-primary' : 'bg-secondary';
          const statusText = status.charAt(0).toUpperCase() + status.slice(1);
          
          return `
            <tr>
              <td>${i + 1}</td>
              <td>
                <i class="fas fa-map-marker-alt text-primary me-1"></i>
                ${destName}
              </td>
              <td>${travelDate}</td>
              <td>${bookingDate}</td>
              <td>
                <span class="badge ${statusClass}">
                  ${statusText}
                </span>
              </td>
            </tr>
          `;
        }).join('');
      }
    }
    
    // Update stats
    updateDashboardStats(bookings);
    
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-danger">
        <i class="fas fa-exclamation-triangle me-2"></i>
        ${err.message}. Please <a href="/login">login</a> to view your bookings.
      </div>
    `;
  }
}

// --- Realtime Chat (Socket.IO) ---
(function initSocketChat(){
  try {
    const token = localStorage.getItem('token');
    if (!token || typeof io === 'undefined') return;
    // Decode once for consistent identity labeling
    let meId = null, myName = null, myEmail = null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      meId = String(payload.id);
      myName = payload.name;
      myEmail = payload.email;
    } catch {}

    const socket = io({ auth: { token } });
    window.__socket = socket; // Optional: expose for debugging

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.warn('Socket connect error:', err.message);
    });

    socket.on('private_message', (msg) => {
      console.log('Incoming message:', msg);
      const list = document.getElementById('chatMessages');
      if (list) {
        const li = document.createElement('li');
        const who = (meId && String(msg.fromUserId) === String(meId))
          ? 'You'
          : (msg.fromName || msg.fromEmail || 'User');
        li.textContent = `${who}: ${msg.content}`;
        list.appendChild(li);
        list.scrollTop = list.scrollHeight;
      }
    });

    // Optional simple form hooks if present in page
    const chatForm = document.getElementById('chatForm');
    const chatLoadBtn = document.getElementById('chatLoadBtn');
    if (chatForm) {
      const input = document.getElementById('chatInput');
      const toField = document.getElementById('chatToUserId');
      const sendBtn = chatForm.querySelector('button[type="submit"]');
      const chatWithLabel = document.getElementById('chatWithLabel');
      if (sendBtn) sendBtn.disabled = true;
      async function loadConversation(identifier){
        try {
          const isEmail = identifier.includes('@');
          const endpoint = isEmail ? `/api/chat/by-email/${encodeURIComponent(identifier)}` : `/api/chat/${identifier}`;
          const history = await api(endpoint);
          // meId already decoded above
          const listEl = document.getElementById('chatMessages');
          if (!listEl) return;
          listEl.innerHTML = '';
          history.forEach(m => {
            const li = document.createElement('li');
            const who = (meId && String(m.fromUserId) === String(meId))
              ? 'You'
              : (m.fromName || m.fromEmail || 'User');
            li.textContent = `${who}: ${m.content}`;
            listEl.appendChild(li);
          });
          listEl.scrollTop = listEl.scrollHeight;
          if (chatWithLabel) chatWithLabel.textContent = isEmail ? identifier : `User ${identifier}`;
          if (sendBtn) sendBtn.disabled = false;
        } catch (err) {
          showToast(err.message || 'Failed to load chat', 'danger');
          if (sendBtn) sendBtn.disabled = true;
        }
      }

      // Load recent chats list
      async function loadRecentChats(){
        try {
          const recent = await api('/api/chat/recent');
          const list = document.getElementById('recentChats');
          const empty = document.getElementById('recentEmpty');
          if (!list) return;
          list.innerHTML = '';
          if (!recent || recent.length === 0) {
            if (empty) empty.style.display = 'block';
            return;
          }
          if (empty) empty.style.display = 'none';
          recent.forEach(item => {
            const li = document.createElement('li');
            li.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
            const name = item.name || (item.email || item.userId);
            const preview = (item.lastContent || '').slice(0, 50);
            const when = new Date(item.lastMessageAt).toLocaleString();
            li.innerHTML = `
              <div>
                <div><strong>${name}</strong> <small class="text-muted">${item.email ? `(${item.email})` : ''}</small></div>
                <div class="text-muted small">${preview}</div>
              </div>
              <small class="text-muted">${when}</small>
            `;
            li.style.cursor = 'pointer';
            li.addEventListener('click', () => {
              const identifier = item.email || item.userId;
              if (toField) toField.value = identifier;
              const chatLoadBtn = document.getElementById('chatLoadBtn');
              if (chatLoadBtn) chatLoadBtn.click();
            });
            list.appendChild(li);
          });
        } catch (e) {
          console.warn('Failed to load recent chats:', e.message);
        }
      }

      // Hook refresh button for recent chats
      const refreshRecentBtn = document.getElementById('refreshRecentBtn');
      if (refreshRecentBtn) refreshRecentBtn.addEventListener('click', loadRecentChats);

      // Initial load of recent chats
      loadRecentChats();

      if (chatLoadBtn) {
        chatLoadBtn.addEventListener('click', () => {
          const identifier = toField && toField.value && toField.value.trim();
          if (!identifier) return;
          loadConversation(identifier);
        });
      }
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const identifier = toField && toField.value && toField.value.trim();
        const content = input && input.value && input.value.trim();
        if (!identifier) { showToast('Enter email or ID and click Start Chat', 'warning'); return; }
        if (!content) return;
        if (sendBtn && sendBtn.disabled) { showToast('Click Start Chat first', 'warning'); return; }
        const isEmail = identifier.includes('@');
        const payload = isEmail ? { toEmail: identifier, content } : { toUserId: identifier, content };
        socket.emit('private_message', payload, (ack) => {
          if (!ack || !ack.ok) {
            showToast(ack && ack.error ? ack.error : 'Failed to send', 'danger');
            return;
          }
          // Echo into UI
          const list = document.getElementById('chatMessages');
          if (list) {
            const li = document.createElement('li');
            li.textContent = `You: ${content}`;
            list.appendChild(li);
            list.scrollTop = list.scrollHeight;
          }
          if (input) input.value = '';
          // Ensure message list stays updated
          const listEl = document.getElementById('chatMessages');
          if (listEl) listEl.scrollTop = listEl.scrollHeight;
        });
      });
    }

    // Expose helper to send messages programmatically
      window.sendPrivateMessage = function(recipient, content, cb){
        const isEmail = recipient && String(recipient).includes('@');
        const payload = isEmail ? { toEmail: recipient, content } : { toUserId: recipient, content };
        socket.emit('private_message', payload, (ack) => cb && cb(ack));
    };
  } catch (e) {
    console.warn('Chat init failed:', e.message);
  }
})();

// Update dashboard statistics
function updateDashboardStats(bookings) {
  const totalBookings = document.getElementById('totalBookings');
  const upcomingTrips = document.getElementById('upcomingTrips');
  
  if (totalBookings) totalBookings.textContent = bookings.length;
  
  if (upcomingTrips) {
    const upcoming = bookings.filter(b => new Date(b.date) > new Date()).length;
    upcomingTrips.textContent = upcoming;
  }
}

// Load user profile information
async function loadUserProfile() {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token found');
      return;
    }

    // Decode JWT token to get user info
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.error('Invalid token format');
      return;
    }

    const payload = JSON.parse(atob(tokenParts[1]));
    console.log('User payload:', payload);
    
    const userNameElement = document.getElementById('userName');
    const userEmailElement = document.getElementById('userEmail');
    const userWelcomeElement = document.getElementById('userWelcome');
    const currentUserIdElement = document.getElementById('currentUserId');
    
    if (userNameElement) {
      userNameElement.textContent = payload.name || 'User';
      console.log('Updated userName to:', payload.name);
    }
    
    if (userEmailElement) {
      userEmailElement.textContent = payload.email || '';
      console.log('Updated userEmail to:', payload.email);
    }
    // Also set the chat panel email element if present
    const currentUserEmailElement = document.getElementById('currentUserEmail');
    if (currentUserEmailElement) currentUserEmailElement.textContent = payload.email || '';
    if (currentUserIdElement) {
      currentUserIdElement.textContent = payload.id || '';
    }
    
    if (userWelcomeElement) {
      userWelcomeElement.textContent = `Welcome back, ${payload.name || 'User'}!`;
      console.log('Updated welcome message');
    }
    
  } catch (error) {
    console.error('Error loading user profile:', error);
    
    // Fallback: Show default values
    const userNameElement = document.getElementById('userName');
    const userEmailElement = document.getElementById('userEmail');
    const userWelcomeElement = document.getElementById('userWelcome');
    
    if (userNameElement) userNameElement.textContent = 'User';
    if (userEmailElement) userEmailElement.textContent = '';
    if (userWelcomeElement) userWelcomeElement.textContent = 'Welcome back!';
  }
}

// Booking form
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(bookingForm));
    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Booking...';
      
      await api('/api/bookings', 'POST', formData);
      bookingForm.reset();
      loadBookings();
      showToast('Booking created successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-plane me-2"></i>Book Now';
    }
  });
}

// Quick booking form (on destination page)
const quickBookingForm = document.getElementById('quickBookingForm');
if (quickBookingForm) {
  quickBookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const destinationId = quickBookingForm.getAttribute('data-destination');
    const formData = Object.fromEntries(new FormData(quickBookingForm));
    formData.destinationId = destinationId;
    
    const submitBtn = quickBookingForm.querySelector('button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Booking...';
      
      await api('/api/bookings', 'POST', formData);
      showToast('Booking successful! Check your dashboard.', 'success');
      quickBookingForm.reset();
    } catch (err) {
      if (err.message.includes('Authorization')) {
        showToast('Please login to book this trip.', 'warning');
        setTimeout(() => window.location.href = '/login', 2000);
      } else {
        showToast(err.message, 'danger');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-plane me-2"></i>Book Now - ' + quickBookingForm.dataset.price;
    }
  });
}

// Review form
const reviewForm = document.getElementById('reviewForm');
if (reviewForm) {
  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const destinationId = reviewForm.getAttribute('data-destination');
    const formData = Object.fromEntries(new FormData(reviewForm));
    const submitBtn = reviewForm.querySelector('button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Submitting...';
      
      await api(`/api/reviews/${destinationId}`, 'POST', formData);
      showToast('Review submitted successfully!', 'success');
      reviewForm.reset();
      setTimeout(() => location.reload(), 2000);
    } catch (err) {
      if (err.message.includes('Authorization')) {
        showToast('Please login to submit a review.', 'warning');
        setTimeout(() => window.location.href = '/login', 2000);
      } else {
        showToast(err.message, 'danger');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-paper-plane me-2"></i>Submit Review';
    }
  });
}

// Initialize filter buttons on home page
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    filterDestinations(btn.dataset.category);
  });
});

// Initialize search input
const searchInput = document.getElementById('searchInput');
if (searchInput) {
  searchInput.addEventListener('input', searchDestinations);
}

// Initialize everything when page loads
document.addEventListener('DOMContentLoaded', () => {
  // Redirect support agents away from user dashboard to dedicated console
  const roleRedirectToken = localStorage.getItem('token');
  if (roleRedirectToken) {
    try {
      const payload = JSON.parse(atob(roleRedirectToken.split('.')[1]));
      if (payload.role === 'support' && window.location.pathname === '/dashboard') {
        window.location.replace('/support');
        return; // stop further dashboard init, support page has its own logic
      }
    } catch {}
  }

  checkAuth();
  loadDestinations();
  if (document.getElementById('bookingsContainer')) {
    loadBookings();
    loadUserProfile(); // Load user info on dashboard
  }

  // Copy helpers
  const copyUserIdBtn = document.getElementById('copyUserIdBtn');
  if (copyUserIdBtn) {
    copyUserIdBtn.addEventListener('click', async () => {
      const el = document.getElementById('currentUserId');
      const text = el && el.textContent ? el.textContent.trim() : '';
      if (!text) return;
      try { await navigator.clipboard.writeText(text); showToast('User ID copied to clipboard'); } catch {}
    });
  }
  const copyUserEmailBtn = document.getElementById('copyUserEmailBtn');
  if (copyUserEmailBtn) {
    copyUserEmailBtn.addEventListener('click', async () => {
      const token = localStorage.getItem('token');
      let email = '';
      try { email = token ? JSON.parse(atob(token.split('.')[1])).email : ''; } catch {}
      if (!email) return;
      try { await navigator.clipboard.writeText(email); showToast('Email copied to clipboard'); } catch {}
    });
  }

  // Support chat logic
  const startSupportBtn = document.getElementById('startSupportBtn');
  const supportAgentLabel = document.getElementById('supportAgentLabel');
  const supportMessages = document.getElementById('supportMessages');
  const supportForm = document.getElementById('supportForm');
  const supportInput = document.getElementById('supportInput');
  const supportSendBtn = document.getElementById('supportSendBtn');
  let supportAgent = null;

  async function startSupportChat(){
    try {
      const data = await api('/api/support/start');
      supportAgent = data.agent;
      if (supportAgentLabel) supportAgentLabel.textContent = supportAgent.name + ' (' + supportAgent.email + ')';
      if (supportInput) supportInput.disabled = false;
      if (supportSendBtn) supportSendBtn.disabled = false;
      showToast('Connected to support: ' + supportAgent.name, 'success');
      // Load existing history if any
      const history = await api('/api/chat/by-email/' + encodeURIComponent(supportAgent.email));
      if (supportMessages) {
        supportMessages.innerHTML = '';
        const token = localStorage.getItem('token');
        let meId = null; try { meId = token ? JSON.parse(atob(token.split('.')[1])).id : null; } catch {}
        history.forEach(m => {
          const li = document.createElement('li');
          const who = (meId && String(m.fromUserId) === String(meId)) ? 'You' : (m.fromName || m.fromEmail || 'Agent');
          li.textContent = who + ': ' + m.content;
          supportMessages.appendChild(li);
        });
      }
    } catch (e) {
      showToast(e.message || 'Support unavailable', 'danger');
    }
  }

  if (startSupportBtn) startSupportBtn.addEventListener('click', startSupportChat);
  if (supportForm) {
    supportForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!supportAgent) { showToast('Click Start Support Chat first', 'warning'); return; }
      const content = supportInput && supportInput.value && supportInput.value.trim();
      if (!content) return;
      // Reuse private_message with agent email
      if (window.__socket) {
        window.__socket.emit('private_message', { toEmail: supportAgent.email, content }, (ack) => {
          if (!ack || !ack.ok) {
            showToast(ack && ack.error ? ack.error : 'Failed to send', 'danger');
            return;
          }
          const li = document.createElement('li');
          li.textContent = 'You: ' + content;
          supportMessages.appendChild(li);
          supportMessages.scrollTop = supportMessages.scrollHeight;
          supportInput.value = '';
        });
      } else {
        showToast('Socket not connected', 'danger');
      }
    });
  }

  // Support agent console logic (support dashboard)
  const supportConversationsList = document.getElementById('supportConversations');
  const refreshConvosBtn = document.getElementById('refreshConvosBtn');
  const activeUserLabel = document.getElementById('activeUserLabel');
  const activeUserEmailEl = document.getElementById('activeUserEmail');
  const supportChatMessages = document.getElementById('supportChatMessages');
  const supportChatForm = document.getElementById('supportChatForm');
  const supportChatInput = document.getElementById('supportChatInput');
  const supportChatSend = document.getElementById('supportChatSend');
  const noConvos = document.getElementById('noConvos');
  let activeConversation = null; // { userId, email }

  async function ensureSupportRole(){
    const token = localStorage.getItem('token');
    if (!token) return false;
    try { const payload = JSON.parse(atob(token.split('.')[1])); return payload.role === 'support'; } catch { return false; }
  }

  async function loadSupportConversations(){
    if (!supportConversationsList) return;
    try {
      if (!(await ensureSupportRole())) {
        supportConversationsList.innerHTML = '<li class="list-group-item text-danger">Access denied (not support agent)</li>';
        return;
      }
      const convos = await api('/api/support/conversations');
      supportConversationsList.innerHTML = '';
      if (!convos.length) {
        if (noConvos) noConvos.style.display = 'block';
        return;
      }
      if (noConvos) noConvos.style.display = 'none';
      convos.forEach(c => {
        const li = document.createElement('li');
        li.className = 'list-group-item list-group-item-action';
        const when = new Date(c.lastMessageAt).toLocaleString();
        li.innerHTML = `<div class="d-flex justify-content-between"><div><strong>${c.name}</strong><br><small class="text-muted">${c.email || ''}</small></div><small class="text-muted">${when}</small></div><div class="small text-muted mt-1">${(c.lastContent||'').slice(0,60)}</div>`;
        li.addEventListener('click', () => selectConversation(c));
        supportConversationsList.appendChild(li);
      });
    } catch (e) {
      supportConversationsList.innerHTML = `<li class="list-group-item text-danger">Failed to load (${e.message})</li>`;
    }
  }

  async function selectConversation(c){
    activeConversation = c;
    if (activeUserLabel) activeUserLabel.textContent = c.name || 'User';
    if (activeUserEmailEl) activeUserEmailEl.textContent = c.email || '';
    if (supportChatInput) supportChatInput.disabled = false;
    if (supportChatSend) supportChatSend.disabled = false;
    await loadSupportChatHistory(c);
  }

  async function loadSupportChatHistory(c){
    if (!supportChatMessages) return;
    supportChatMessages.innerHTML = '<li class="text-muted">Loading...</li>';
    try {
      let history;
      if (c.email) history = await api('/api/chat/by-email/' + encodeURIComponent(c.email));
      else history = await api('/api/chat/' + c.userId);
      supportChatMessages.innerHTML = '';
      const token = localStorage.getItem('token');
      let meId = null; try { meId = token ? JSON.parse(atob(token.split('.')[1])).id : null; } catch {}
      history.forEach(m => {
        const li = document.createElement('li');
        const who = (meId && String(m.fromUserId) === String(meId)) ? 'You' : (m.fromName || m.fromEmail || 'User');
        li.textContent = `${who}: ${m.content}`;
        supportChatMessages.appendChild(li);
      });
      supportChatMessages.scrollTop = supportChatMessages.scrollHeight;
    } catch (e) {
      supportChatMessages.innerHTML = `<li class="text-danger">Failed to load: ${e.message}</li>`;
    }
  }

  if (refreshConvosBtn) refreshConvosBtn.addEventListener('click', loadSupportConversations);

  if (supportChatForm) {
    supportChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeConversation) { showToast('Select a conversation first', 'warning'); return; }
      const content = supportChatInput && supportChatInput.value && supportChatInput.value.trim();
      if (!content) return;
      const payload = activeConversation.email ? { toEmail: activeConversation.email, content } : { toUserId: activeConversation.userId, content };
      if (window.__socket) {
        window.__socket.emit('private_message', payload, (ack) => {
          if (!ack || !ack.ok) { showToast(ack && ack.error ? ack.error : 'Send failed', 'danger'); return; }
          const li = document.createElement('li');
          li.textContent = 'You: ' + content;
          supportChatMessages.appendChild(li);
          supportChatMessages.scrollTop = supportChatMessages.scrollHeight;
          supportChatInput.value = '';
        });
      }
    });
  }

  // Live incoming messages reflection in support dashboard
  if (window.__socket && supportChatMessages) {
    window.__socket.on('private_message', (msg) => {
      // Only display if message involves this support agent and matches active conversation (incoming from user)
      if (!activeConversation) return;
      const senderMatches = activeConversation.email
        ? (msg.fromEmail && msg.fromEmail === activeConversation.email) || (msg.toEmail && msg.toEmail === activeConversation.email)
        : (msg.fromUserId === activeConversation.userId || msg.toUserId === activeConversation.userId);
      if (!senderMatches) return;
      const token = localStorage.getItem('token');
      let meId = null; try { meId = token ? JSON.parse(atob(token.split('.')[1])).id : null; } catch {}
      const who = (meId && String(msg.fromUserId) === String(meId)) ? 'You' : (msg.fromName || msg.fromEmail || 'User');
      const li = document.createElement('li');
      li.textContent = `${who}: ${msg.content}`;
      supportChatMessages.appendChild(li);
      supportChatMessages.scrollTop = supportChatMessages.scrollHeight;
    });
  }

  // Initial load if on support dashboard
  if (supportConversationsList) {
    loadSupportConversations();
  }
});
