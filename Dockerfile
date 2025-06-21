# Use an official Node.js runtime as a parent image
FROM node:20-alpine

# Set the working directory to /app INSIDE the container
WORKDIR /app

# Install Java, which the Firebase Emulators need
RUN apk add --no-cache openjdk17-jre

# Copy package.json and package-lock.json first to leverage Docker's layer cache
# This is a key optimization step.
COPY package*.json ./

# Install app dependencies using the clean and reliable 'ci' command.
# This installs all dependencies, including firebase-tools, into ./node_modules
RUN npm ci

# Copy the rest of your application's source code into the container
COPY . .

# Expose the ports for documentation purposes. The actual mapping is in docker-compose.yml.
EXPOSE 4000 5000 8080 9099

# The default command to run when the container starts.
# It will use the 'firebase-tools' installed in ./node_modules/.bin
CMD ["firebase", "emulators:start"]