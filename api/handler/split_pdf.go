package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kikudesuyo/pdf-edition-v2/backend/service"
)

func SplitPDFHandler(c *gin.Context) {
	header, err := c.FormFile("file")
	if err != nil {
		failForm(c, err)
		return
	}
	data, err := readFile(header)
	if err != nil {
		fail(c, http.StatusInternalServerError, "fail to read file", err)
		return
	}
	pages, err := service.SplitPDF(c.Request.Context(), data)
	if err != nil {
		failPDF(c, "fail to split pdf", err)
		return
	}
	zipfile, err := service.CreateZip(pages, "pdf")
	if err != nil {
		fail(c, http.StatusInternalServerError, "fail to create zip file", err)
		return
	}
	c.Header("Content-Disposition", "attachment; filename=split_pdf.zip")
	c.Data(http.StatusOK, "application/zip", zipfile)
}
