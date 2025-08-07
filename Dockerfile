FROM alpine:latest
WORKDIR /app
COPY stremio-addon ./  # ← Must exist and be built for Linux
RUN chmod +x stremio-addon
CMD ["./stremio-addon"]