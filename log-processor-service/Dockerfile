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
# Isko public gate (EXPOSE) ki zaroorat nahi. Yeh internal worker hai.

# <<< YEH BHI ALAG HAI >>>
# Iski main file ka naam worker.js hai
CMD ["node", "worker.js"]