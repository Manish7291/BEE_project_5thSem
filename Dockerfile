# syntax=docker/dockerfile:1

FROM node:20-slim AS base
WORKDIR /usr/src/app
ENV NODE_ENV=production

# Install app dependencies
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm install --omit=dev

# Copy app source
COPY . .

# Expose port
EXPOSE 3000

# Start the application
CMD ["node", "server.js"]
