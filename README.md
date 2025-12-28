# 🌍 Travel Explorer

A modern, full-stack travel website built with Node.js, Express, EJS, JWT authentication, and MongoDB Atlas. Features stunning UI, complete booking system, and comprehensive travel destination management with cloud database storage.

![Travel Explorer](https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&h=300&fit=crop)

## ✨ Features

### 🔐 Authentication System
- **User Registration** with password hashing (bcrypt)
- **JWT-based Login** with secure token management
- **Protected Routes** for bookings and reviews
- **Session Management** with localStorage

### 🏞️ Destinations Management
- **6 Featured Destinations** with rich details
- **Category Filtering** (Beach, Cultural, Adventure, Urban, Luxury)
- **Search Functionality** with real-time filtering
- **Detailed Destination Pages** with highlights and pricing
- **High-quality Images** from Unsplash

### 📅 Booking System
- **Quick Booking** from destination pages
- **Dashboard Management** with booking history
- **Date Validation** (no past dates)
- **Booking Status** tracking (Upcoming/Completed/Cancelled)
- **User Statistics** dashboard

### ⭐ Review System
- **Star Ratings** (1-5 stars)
- **User Comments** with timestamps
- **Review Display** on destination pages
- **Protected Review Submission** (JWT required)

### 🎨 Modern UI/UX
- **Responsive Design** with Bootstrap 5
- **Gradient Backgrounds** and smooth animations
- **Font Awesome Icons** throughout
- **Professional Cards** with hover effects
- **Toast Notifications** for user feedback
- **Loading States** and error handling

### �️ Database Integration
- **MongoDB Atlas** cloud database
- **User names** visible in database records
- **Scalable data storage** with proper relationships
- **Data validation** and indexing

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **EJS + EJS-Mate** - Templating engine with layouts
- **JWT** - Authentication tokens
- **bcrypt** - Password hashing
- **Morgan** - HTTP request logger

### Database
- **MongoDB Atlas** - Cloud database
- **Mongoose** - MongoDB object modeling
- **Database Indexes** - Optimized queries
- **Data Validation** - Schema validation

### Frontend
- **Bootstrap 5** - CSS framework
- **Font Awesome** - Icon library
- **Vanilla JavaScript** - Client-side interactions
- **Fetch API** - HTTP requests

## 📁 Project Structure

```
travel-website/
├── 📁 config/              # Database configuration
├── 📁 controllers/         # Request handlers
├── 📁 routes/              # Express routes
├── 📁 middleware/          # Auth middleware
├── 📁 models/              # MongoDB schemas
├── 📁 views/               # EJS templates
├── 📁 public/              # Static assets
│   ├── 📁 css/            # Custom styles
│   └── 📁 js/             # Client scripts
├── � server.js            # Main server file
├── � .env                 # Environment variables
├── 📦 package.json         # Dependencies
└── 📖 README.md            # Documentation
```

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ installed
- PowerShell or Command Prompt

### Installation

1. **Clone & Navigate**
   ```powershell
   cd "path/to/travel-website"
   ```

2. **Install Dependencies**
   ```powershell
   npm install
   ```

3. **Database Setup**
   - Create a free MongoDB Atlas account
   - Create a new cluster
   - Get your connection string
   - Update `MONGODB_URI` in `.env` file

4. **Environment Setup**
   ```powershell
   Copy-Item .env.example .env
   # Edit .env with your MongoDB connection string and JWT secret
   ```

5. **Start Application**
   ```powershell
   npm start
   ```

5. **Open Browser**
   Navigate to `http://localhost:3000`

   ## 🐳 Docker + Redis Setup

   Run the full stack (app, MongoDB, Redis) with Docker Compose:

   1. Build and start services (production)
      ```powershell
      docker compose up -d --build
      ```

   2. Check service status
      ```powershell
      docker compose ps
      ```

   3. Logs (follow app)
      ```powershell
      docker compose logs -f app
      ```

   4. Verify health endpoints
      - App: http://localhost:3000/
      - Redis: http://localhost:3000/health/redis (returns `{ redis: "ok" }` if connected or `disabled` if not configured)

   Environment for Compose (Atlas):
   - `MONGODB_URI` is read from your `.env` (Atlas connection string)
   - `REDIS_URL=redis://redis:6379`
   - `PORT=3000`

   To stop and remove containers:
   ```powershell
   docker compose down -v
   ```

   ### 🛠️ Developer Mode (live reload in Docker)

   Use the provided override to bind-mount your project and run `nodemon` inside the container:

   ```powershell
   docker compose -f docker-compose.yml -f docker-compose.override.yml up -d --build
   docker compose logs -f app
   ```

   This connects your local project to the Docker app: code edits reflect immediately without rebuilding.

   If you encounter image pull problems (corporate proxy/TLS inspection):
   - Configure Docker Desktop → Settings → Resources → Proxies → Use system proxy or set proxy URLs, Apply & Restart.
   - Or set Engine JSON proxies and a registry mirror, then retry `docker compose up -d --build`.

## 🐳 Full Docker & Redis Guide

### Prerequisites (Windows)
- Docker Desktop installed and running (Windows 10/11). Enable WSL2 backend if available.
- A `.env` file with your `MONGODB_URI`, `JWT_SECRET`, and optional `SUPPORT_AGENT_EMAIL`.
- Optional: PowerShell 7, but Windows PowerShell works too.

Verify Docker installation:
```powershell
docker version
docker info
```

### How this project is containerized
- Image: built from `Dockerfile` using `node:20-slim`.
- App service: `app` container exposes port 3000, mapped to host `3000:3000`.
- Redis service: `redis` container uses `redis:7-alpine` with append-only persistence.
- Health: `redis` has a healthcheck; `app` waits until Redis is healthy.
- Volumes: named volume `redis_data` stores Redis data across restarts.

Compose topology:
```
app (Node/Express)  --->  redis (Redis 7)  [bridge network]
```

### Environment variables
- `PORT=3000`: App port inside container.
- `REDIS_URL=redis://redis:6379`: Service name `redis` resolves inside the Compose network.
- `MONGODB_URI`: Your Atlas connection string (comes from `.env`).
- `NODE_ENV`: Set automatically per Compose file (production in `docker-compose.yml`, development in `docker-compose.override.yml`).

### Run modes
- Production-like: fast, no bind mounts.
```powershell
docker compose up -d --build
```

- Developer mode: live reload with bind mount and dev dependencies.
```powershell
docker compose -f docker-compose.yml -f docker-compose.override.yml up -d --build
```

### Essential Docker commands
- Build image: `docker compose build`
- Start services: `docker compose up -d`
- Stop services: `docker compose down`
- Stop and remove volumes: `docker compose down -v`  # removes `redis_data` persistence
- View containers: `docker compose ps`
- Tail logs: `docker compose logs -f app` (or `redis`)
- Exec shell in app: `docker compose exec app sh`
- Prune unused images/containers: `docker system prune -f`

### Redis operations (inside container)
Open `redis-cli`:
```powershell
docker compose exec redis redis-cli
```

Useful commands:
```text
PING                 # health check → PONG
SET mykey "hello"    # write value
GET mykey            # read value
EXPIRE mykey 60      # set TTL in seconds
TTL mykey            # view remaining TTL
KEYS *               # list keys (avoid in production)
INFO                 # server info and stats
FLUSHDB              # clear current database
FLUSHALL             # clear all databases
```

Persistence:
- Enabled via `--appendonly yes` in Compose. Data persists in named volume `redis_data`.
- To reset Redis completely: `docker compose down -v` (removes the volume).

### App ↔ Redis wiring
- The app builds the Redis URL from environment. In Docker Compose, `REDIS_URL=redis://redis:6379` ensures the app connects to the Redis service.
- Health endpoint: visit `http://localhost:3000/health/redis` → `{ redis: "ok" }` when connected, `{ redis: "disabled" }` if Redis isn’t configured.

### Troubleshooting
- Port in use: If `3000` is taken, change the host mapping in `docker-compose.yml` from `3000:3000` to `3001:3000` and browse `http://localhost:3001`.
- Redis connection failures: Confirm `redis` container is healthy (`docker compose ps`). Inside `app`, never use `localhost:6379`; use `redis:6379` (service name).
- Environment not loaded: Ensure `.env` exists and is referenced by Compose (`env_file: .env`).
- Clean state: Use `docker compose down -v` to remove containers and the Redis volume.

### Quick verification
```powershell
# Start services
docker compose up -d --build

# Check redis health via web
Invoke-WebRequest http://localhost:3000/health/redis | Select-Object -ExpandProperty Content

# Write/read a test key
docker compose exec redis redis-cli SET app:status "healthy"
docker compose exec redis redis-cli GET app:status

# Follow app logs
docker compose logs -f app
```

### Moving between dev and prod modes
- Dev (override): bind-mounts your source, runs `npm ci` for dev deps, and starts `npm run dev` for live reload.
- Prod (base): installs production deps only and starts `node server.js`.

If something behaves oddly, switch modes and compare logs; dev mode is noisier (good for debugging).

## 🌐 API Endpoints

### Authentication
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/register` | Register new user | ❌ |
| POST | `/api/login` | User login | ❌ |

### Destinations
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/destinations` | List all destinations | ❌ |
| GET | `/api/destinations/:id` | Get destination details | ❌ |

### Bookings
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/bookings` | Create new booking | ✅ |
| GET | `/api/bookings` | Get user bookings | ✅ |

### Reviews
| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/reviews/:destinationId` | Add review | ✅ |
| GET | `/api/reviews/:destinationId` | Get reviews | ❌ |

### 🔑 Authentication Headers
```javascript
Authorization: Bearer <jwt_token>
```

## 🎯 Usage Examples

### Register a New User
```bash
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"password123"}'
```

### Login
```bash
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}'
```

### Create Booking (with JWT)
```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"destinationId":"dest1","date":"2025-12-25"}'
```

## 🖥️ CLI Usage

List all available destinations:
```powershell
node cli/cli.js list
```

Output:
```
Available Destinations:
- Paris, France (dest1)
- Tokyo, Japan (dest2)
- Bali, Indonesia (dest3)
- New York City, USA (dest4)
- Santorini, Greece (dest5)
- Dubai, UAE (dest6)
```

## 📊 Sample Data

The application comes with pre-populated data:

### Destinations (6 locations)
- **Paris, France** - Cultural experience
- **Tokyo, Japan** - Adventure & technology
- **Bali, Indonesia** - Beach paradise
- **New York City, USA** - Urban exploration
- **Santorini, Greece** - Romantic getaway
- **Dubai, UAE** - Luxury destination

### Sample Reviews
- Multiple user reviews with ratings
- Realistic comments and timestamps

## 🔧 Development

### Scripts
```powershell
npm start          # Production server
npm run dev        # Development with nodemon
```

### File Structure
- **JSON Data Storage** - All data in `/data` folder
- **Modular Architecture** - Separated controllers, routes, middleware
- **Error Handling** - Comprehensive error middleware
- **Input Validation** - Form validation on both client and server

## 🎨 Customization

### Styling
- Edit `/public/css/style.css` for custom styles
- Bootstrap classes available throughout
- Gradient themes and animations included

### Adding Destinations
Edit `/data/destinations.json`:
```json
{
  "id": "dest7",
  "name": "New Destination",
  "image": "image_url",
  "description": "Description text",
  "price": "$999",
  "duration": "5 days",
  "highlights": ["Feature 1", "Feature 2"],
  "category": "Beach",
  "rating": 4.5
}
```

## 🔒 Security Features

- **Password Hashing** with bcrypt
- **JWT Token Authentication**
- **Input Validation** and sanitization
- **CORS Protection** ready
- **Error Handling** without sensitive info exposure

## 📱 Responsive Design

- **Mobile-First** approach
- **Bootstrap Grid System**
- **Responsive Images** and cards
- **Touch-Friendly** interface
- **Cross-browser** compatibility

## 🚧 Future Enhancements

- **Database Integration** (MongoDB/PostgreSQL)
- **Image Upload** functionality
- **Email Notifications** for bookings
- **Payment Integration** (Stripe/PayPal)
- **Admin Dashboard** for content management
- **Social Login** (Google/Facebook)
- **Real-time Chat** support
- **PWA Features** (offline support)

## 📄 License

This project is created for educational purposes as part of a Node.js curriculum covering:
- ✅ Node.js basics and modules
- ✅ Express.js framework
- ✅ JWT authentication
- ✅ File handling
- ✅ Async programming
- ✅ REST API development
- ✅ EJS templating
- ✅ Bootstrap styling
- ✅ CLI applications

---

**Happy Coding! 🎉** Visit `http://localhost:3000` to explore the application.
