# Stage 1: Builder React application base image
FROM node:22-alpine AS builder

WORKDIR /app

#Copy dependency files
COPY package*.json ./

#Install dependencies
RUN npm ci --legacy-peer-deps

# Copy application source code
COPY . .

#Build production application
RUN npm run build


#Stage 2 : Production Server
FROM nginx:alpine AS production

#Copy React production build into Nginx
COPY --from=builder /app/dist /usr/share/nginx/html

#Expose HTTP port

EXPOSE 80

CMD ["nginx","-g","daemon off;"]


