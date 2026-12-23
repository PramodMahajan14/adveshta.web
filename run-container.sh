#!/bin/bash

# Stop and remove existing container if it exists
docker stop adveshta-web 2>/dev/null || true
docker rm adveshta-web 2>/dev/null || true

# Start the new container
docker run -d \
  --name adveshta-web \
  -p 8080:80 \
  --restart unless-stopped \
  adveshta.web:v1
