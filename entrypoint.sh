#!/bin/sh
# The #!/bin/sh is required to tell the system this is a shell script.

# This command ensures that if any command fails, the script will exit immediately.
set -e

echo "Running build script to generate config..."
npm run build

echo "Starting Firebase emulators..."

# This is the magic line.
# 'exec' replaces the current shell process with the firebase process.
# This makes the 'firebase' process PID 1, allowing it to receive signals directly.
exec firebase emulators:start