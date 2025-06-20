# Use official Node.js image
FROM node:20-alpine

# Set the working directory
WORKDIR /app

# Install Java - REQUIRED by Firestore Auth Emulators
RUN apk add --no-cache openjdk17-jre

# Copy package files and install Node.js dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application code
COPY . .

# Install Firebase tools globally inside the container to execute the CMD and run application
RUN npm install -g firebase-tools

# Expose the ports used by the emulators
EXPOSE 5000 8080 9099

# Command to start the Firebase emulators when the container starts
CMD ["firebase", "emulators:start"]