FROM golang:1.27.4-alpine AS builder

WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd

FROM alpine:3.25
RUN adduser -D -H -u 10001 appuser
COPY --from=builder /out/api /api
USER appuser
EXPOSE 8080
CMD ["/api"]
