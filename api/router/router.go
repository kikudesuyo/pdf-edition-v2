// Package router はルーティングとミドルウェアを組み立てる。
package router

import (
	_ "embed"
	"net/http"
	"os"
	"slices"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/kikudesuyo/pdf-edition-v2/backend/handler"
)

//go:embed openapi.yaml
var openAPISpec []byte

const docsHTML = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <title>pdf-edition-v2 API</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui.css">
</head>
<body>
  <div id="ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.17.14/swagger-ui-bundle.js" crossorigin></script>
  <script>SwaggerUIBundle({ url: "/openapi.yaml", dom_id: "#ui" })</script>
</body>
</html>`

var defaultOrigins = []string{"http://localhost:3000", "https://pdf-edition.kikudesuyo.dev"}

// allowedOrigins は ALLOWED_ORIGINS（カンマ区切り）があればそれを使う。
func allowedOrigins() []string {
	if v := os.Getenv("ALLOWED_ORIGINS"); v != "" {
		return strings.Split(v, ",")
	}
	return defaultOrigins
}

func cors(origins []string) gin.HandlerFunc {
	return func(c *gin.Context) {
		if origin := c.GetHeader("Origin"); slices.Contains(origins, origin) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			c.Header("Access-Control-Allow-Headers", "Content-Type")
			c.Header("Vary", "Origin")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}

func limitBody(limit int64) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, limit)
		c.Next()
	}
}

// New はアプリケーションのハンドラーを返す。
func New() *gin.Engine {
	r := gin.Default()
	r.Use(cors(allowedOrigins()), limitBody(handler.MaxUploadBytes))

	r.GET("/health", func(c *gin.Context) { c.JSON(http.StatusOK, gin.H{"status": "ok"}) })
	r.GET("/openapi.yaml", func(c *gin.Context) { c.Data(http.StatusOK, "application/yaml", openAPISpec) })
	r.GET("/docs", func(c *gin.Context) { c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(docsHTML)) })
	r.POST("/api/merge-pdf", handler.MergePDFHandler)
	r.POST("/api/split-pdf", handler.SplitPDFHandler)
	return r
}
