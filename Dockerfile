FROM alpine:latest
WORKDIR /app
COPY stremio-addon .
RUN chmod +x stremio-addon
CMD ./stremio-addon