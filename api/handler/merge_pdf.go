package handler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kikudesuyo/pdf-edition-v2/backend/service"
)

func MergePDFHandler(c *gin.Context) {
	form, err := c.MultipartForm()
	if err != nil {
		failForm(c, err)
		return
	}
	headers := form.File["files"]
	if len(headers) < 2 {
		fail(c, http.StatusBadRequest, "at least two files are required", errors.New("too few files"))
		return
	}

	files := make([][]byte, 0, len(headers))
	for _, header := range headers {
		data, err := readFile(header)
		if err != nil {
			fail(c, http.StatusInternalServerError, "fail to read files", err)
			return
		}
		files = append(files, data)
	}

	merged, err := service.MergePDF(c.Request.Context(), files)
	if err != nil {
		failPDF(c, "fail to merge pdf", err)
		return
	}
	c.Data(http.StatusOK, "application/pdf", merged)
}
