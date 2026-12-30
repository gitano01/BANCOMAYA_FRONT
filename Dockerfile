FROM node:22-slim AS compilar
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:stable
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=compilar /app/dist/banco-maya-front/browser /usr/share/nginx/html
