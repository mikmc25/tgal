FROM alpine:3.18
RUN apk add --no-cache libstdc++
WORKDIR /app
COPY stremio-addon .
RUN chmod +x stremio-addon
CMD ["./stremio-addon"]