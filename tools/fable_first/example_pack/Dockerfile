FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium && rm -rf /var/lib/apt/lists/*
RUN npm install --prefix /opt/verify --ignore-scripts --no-package-lock playwright-core@1.62.1
ENV NODE_PATH=/opt/verify/node_modules HOME=/tmp
COPY checks/ /checks/
RUN chmod 0555 /checks/math /checks/program /checks/browser
USER 65534:65534
