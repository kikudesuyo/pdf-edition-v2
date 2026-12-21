package service

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"fmt"
	"testing"

	"github.com/pdfcpu/pdfcpu/pkg/api"
)

// minimalPDF は指定ページ数の空白 PDF を組み立てる。
func minimalPDF(pages int) []byte {
	var b bytes.Buffer
	var offsets []int
	obj := func(body string) {
		offsets = append(offsets, b.Len())
		fmt.Fprintf(&b, "%d 0 obj\n%s\nendobj\n", len(offsets), body)
	}
	b.WriteString("%PDF-1.7\n")
	obj("<< /Type /Catalog /Pages 2 0 R >>")
	kids := ""
	for i := range pages {
		kids += fmt.Sprintf("%d 0 R ", 3+i)
	}
	obj(fmt.Sprintf("<< /Type /Pages /Kids [%s] /Count %d >>", kids, pages))
	for range pages {
		obj("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>")
	}
	xref := b.Len()
	fmt.Fprintf(&b, "xref\n0 %d\n0000000000 65535 f \n", len(offsets)+1)
	for _, off := range offsets {
		fmt.Fprintf(&b, "%010d 00000 n \n", off)
	}
	fmt.Fprintf(&b, "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n", len(offsets)+1, xref)
	return b.Bytes()
}

func pageCount(t *testing.T, pdf []byte) int {
	t.Helper()
	n, err := api.PageCount(context.Background(), bytes.NewReader(pdf), newConfig())
	if err != nil {
		t.Fatalf("PageCount: %v", err)
	}
	return n
}

func TestMergePDF(t *testing.T) {
	merged, err := MergePDF(context.Background(), [][]byte{minimalPDF(1), minimalPDF(2)})
	if err != nil {
		t.Fatal(err)
	}
	if got := pageCount(t, merged); got != 3 {
		t.Errorf("pages = %d, want 3", got)
	}
}

func TestSplitPDFAndZip(t *testing.T) {
	pages, err := SplitPDF(context.Background(), minimalPDF(3))
	if err != nil {
		t.Fatal(err)
	}
	if len(pages) != 3 {
		t.Fatalf("len = %d, want 3", len(pages))
	}
	for _, p := range pages {
		if got := pageCount(t, p); got != 1 {
			t.Errorf("pages = %d, want 1", got)
		}
	}
	data, err := CreateZip(pages, "pdf")
	if err != nil {
		t.Fatal(err)
	}
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		t.Fatal(err)
	}
	if len(zr.File) != 3 || zr.File[0].Name != "page_1.pdf" {
		t.Errorf("unexpected zip entries: %d", len(zr.File))
	}
}

func TestInvalidPDF(t *testing.T) {
	if _, err := SplitPDF(context.Background(), []byte("not a pdf")); !errors.Is(err, ErrInvalidPDF) {
		t.Errorf("split err = %v", err)
	}
	if _, err := MergePDF(context.Background(), [][]byte{minimalPDF(1), []byte("x")}); !errors.Is(err, ErrInvalidPDF) {
		t.Errorf("merge err = %v", err)
	}
}
