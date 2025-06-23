# Use an official Node.js runtime as a parent image
FROM node:20-alpine

# Set the working directory to /app INSIDE the container
WORKDIR /app

# Add node_modules/.bin to the system's PATH
# This allows scripts to find executables installed by npm, like 'firebase-tools'.
ENV PATH=/app/node_modules/.bin:$PATH

# Install Java for Firebase Emulators
RUN apk add --no-cache openjdk17-jre

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci

# Copy the rest of the application's source code & entrypoint script into the container
COPY . .
COPY entrypoint.sh .

# Make the entrypoint script executable
RUN chmod +x ./entrypoint.sh

# Expose the ports for documentation purposes. The actual mapping is in docker-compose.yml.
EXPOSE 4000 5000 8080 9099

# Set the entrypoint script as the command to run, using the recommended "exec form".
ENTRYPOINT ["sh", "./entrypoint.sh"]