package service

import (
	"bytes"
	"context"
	"fmt"
	"io"

	"github.com/pdfcpu/pdfcpu/pkg/api"
)

// SplitPDF は PDF を 1 ページずつに分割する。
func SplitPDF(ctx context.Context, file []byte) ([][]byte, error) {
	if err := validate(ctx, file); err != nil {
		return nil, err
	}
	spans, err := api.SplitRaw(ctx, bytes.NewReader(file), 1, newConfig())
	if err != nil {
		return nil, fmt.Errorf("split PDF: %w", err)
	}

	pages := make([][]byte, 0, len(spans))
	for _, span := range spans {
		page, err := io.ReadAll(span.Reader)
		if err != nil {
			return nil, fmt.Errorf("read page %d: %w", span.From, err)
		}
		pages = append(pages, page)
	}
	return pages, nil
}
