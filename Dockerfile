# Use an official Node.js runtime as a parent image
FROM node:20-alpine

# Set the working directory to /app INSIDE the container
WORKDIR /app

# Install Java, which the Firebase Emulators need
RUN apk add --no-cache openjdk17-jre

# Copy package.json and package-lock.json first to leverage Docker's layer cache
COPY package*.json ./

# Install app dependencies using the clean and reliable 'ci' command
RUN npm ci

# Copy the rest of your application's source code into the container
COPY . .

# Copy the entrypoint script into the container
COPY entrypoint.sh .

# Make the entrypoint script executable
RUN chmod +x ./entrypoint.sh

# Expose the ports for documentation purposes.
EXPOSE 4000 5000 8080 9099

# Set the entrypoint script as the command to run, using the recommended "exec form".
CMD ["./entrypoint.sh"]