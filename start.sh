#!/bin/sh

# Start the background sync script
# It waits 3 minutes initially to allow Next.js to populate the cache if needed,
# and then runs once an hour.
(
  while true; do
    sleep 180
    echo "[Background Sync] Running update-descriptions.js..."
    node /app/update-descriptions.js
    echo "[Background Sync] Finished. Sleeping for 1 hour..."
    sleep 3600
  done
) &

# Start the Next.js application
exec node server.js
