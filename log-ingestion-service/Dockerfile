# Base image
FROM node:18-alpine

# Working directory
WORKDIR /app

# Dependencies
COPY package*.json ./
RUN npm install

# Copy code
COPY . .

# Public gate number
EXPOSE 3001

# Chalu karne ka command
CMD ["node", "server.js"]