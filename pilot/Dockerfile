FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY app.js styles.css ./
COPY assets/pursuitdesk-mark.svg assets/pursuitdesk-logo-3d.svg ./assets/
COPY pilot/cli.mjs pilot/server.mjs pilot/workspace.mjs pilot/csv.mjs ./pilot/
COPY pilot/workspace.html pilot/workspace-loader.js pilot/workspace-bridge.js pilot/connected.css ./pilot/
RUN install -d -m 0700 -o node -g node /var/lib/pursuitdesk
USER node
ENV PILOT_DATA_DIR=/var/lib/pursuitdesk PILOT_HOST=0.0.0.0 PILOT_PORT=4180 PILOT_SECURE_COOKIES=1
CMD ["node", "pilot/cli.mjs", "start"]
