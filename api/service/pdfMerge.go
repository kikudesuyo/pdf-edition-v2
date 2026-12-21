package service

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"

	"github.com/pdfcpu/pdfcpu/pkg/api"
	"github.com/pdfcpu/pdfcpu/pkg/pdfcpu/model"
)

// ErrInvalidPDF は入力が PDF として読めないことを表す。
var ErrInvalidPDF = errors.New("invalid PDF")

func init() {
	// pdfcpu がホームディレクトリに設定ファイルを作らないようにする。
	api.DisableConfigDir()
}

func newConfig() *model.Configuration {
	conf := model.NewDefaultConfiguration()
	conf.ValidationMode = model.ValidationRelaxed
	return conf
}

func validate(ctx context.Context, file []byte) error {
	if _, err := api.PageCount(ctx, bytes.NewReader(file), newConfig()); err != nil {
		return fmt.Errorf("%w: %v", ErrInvalidPDF, err)
	}
	return nil
}

// MergePDF は複数の PDF を指定順に 1 つへ結合する。
func MergePDF(ctx context.Context, files [][]byte) ([]byte, error) {
	readers := make([]io.ReadSeeker, 0, len(files))
	for i, file := range files {
		if err := validate(ctx, file); err != nil {
			return nil, fmt.Errorf("file %d: %w", i+1, err)
		}
		readers = append(readers, bytes.NewReader(file))
	}

	var merged bytes.Buffer
	if err := api.MergeRaw(ctx, readers, &merged, false, newConfig()); err != nil {
		return nil, fmt.Errorf("merge PDF: %w", err)
	}
	return merged.Bytes(), nil
}
