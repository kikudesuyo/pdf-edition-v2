package handler

import (
	"errors"
	"io"
	"log"
	"mime/multipart"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kikudesuyo/pdf-edition-v2/backend/service"
)

// MaxUploadBytes はリクエスト全体の上限。Cloud Run の HTTP/1 の上限 (32MiB) に合わせる。
const MaxUploadBytes = 32 << 20

// fail は詳細をログにだけ残し、利用者には固定の文言を返す。
func fail(c *gin.Context, status int, message string, err error) {
	log.Printf("%s %s: %s: %v", c.Request.Method, c.Request.URL.Path, message, err)
	c.JSON(status, gin.H{"error": message})
}

func failForm(c *gin.Context, err error) {
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		fail(c, http.StatusRequestEntityTooLarge, "upload is too large", err)
		return
	}
	fail(c, http.StatusBadRequest, "files not uploaded", err)
}

func failPDF(c *gin.Context, message string, err error) {
	if errors.Is(err, service.ErrInvalidPDF) {
		fail(c, http.StatusBadRequest, "invalid PDF file", err)
		return
	}
	fail(c, http.StatusInternalServerError, message, err)
}

func readFile(header *multipart.FileHeader) ([]byte, error) {
	f, err := header.Open()
	if err != nil {
		return nil, err
	}
	defer func() { _ = f.Close() }()
	return io.ReadAll(f)
}
