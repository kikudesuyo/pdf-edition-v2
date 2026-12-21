package router

import (
	"bytes"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"
)

func serve(req *http.Request) *httptest.ResponseRecorder {
	rec := httptest.NewRecorder()
	New().ServeHTTP(rec, req)
	return rec
}

func upload(field, content string) *http.Request {
	var body bytes.Buffer
	w := multipart.NewWriter(&body)
	f, _ := w.CreateFormFile(field, "a.pdf")
	_, _ = f.Write([]byte(content))
	_ = w.Close()
	req := httptest.NewRequest(http.MethodPost, "/api/split-pdf", &body)
	req.Header.Set("Content-Type", w.FormDataContentType())
	return req
}

func TestRoutes(t *testing.T) {
	for _, path := range []string{"/health", "/openapi.yaml", "/docs"} {
		if rec := serve(httptest.NewRequest(http.MethodGet, path, nil)); rec.Code != http.StatusOK {
			t.Errorf("GET %s = %d", path, rec.Code)
		}
	}
}

func TestSplitErrors(t *testing.T) {
	if rec := serve(upload("file", "not a pdf")); rec.Code != http.StatusBadRequest {
		t.Errorf("invalid pdf = %d", rec.Code)
	}
	if rec := serve(upload("other", "x")); rec.Code != http.StatusBadRequest {
		t.Errorf("missing file = %d", rec.Code)
	}
}

func TestCORS(t *testing.T) {
	for origin, want := range map[string]string{"http://localhost:3000": "http://localhost:3000", "https://evil.example": ""} {
		req := httptest.NewRequest(http.MethodOptions, "/api/split-pdf", nil)
		req.Header.Set("Origin", origin)
		if got := serve(req).Header().Get("Access-Control-Allow-Origin"); got != want {
			t.Errorf("%s -> %q, want %q", origin, got, want)
		}
	}
}
