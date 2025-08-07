FROM ubuntu:22.04
WORKDIR /app
COPY stremio-addon .
RUN chmod +x stremio-addon
CMD ["/app/stremio-addon"]