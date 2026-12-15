FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y python3-openpyxl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
ENV HOST_PUBLIC=1 PYTHON=python3 PORT=3000
EXPOSE 3000
CMD ["node","backend/server.js"]
