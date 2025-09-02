# Base image - same
FROM node:18-alpine

# Working directory - same
WORKDIR /app

# Dependencies - same
COPY package*.json ./
RUN npm install

# Copy code - same
COPY . .

# <<< YEH ALAG HAI >>>
# Iska public gate number 4000 hai
EXPOSE 4000

# Chalu karne ka command
CMD ["node", "server.js"]