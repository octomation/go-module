package module

import (
	"context"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
)

// PanicOnErr panics if err is not nil.
func PanicOnErr(err error) {
	if err != nil {
		panic(err)
	}
}

// Ping requests the go-get page of the module and returns true if the page
// declares the import path of the module in its go-import meta tag.
func Ping(ctx context.Context, m *Module) bool {
	url := fmt.Sprintf("https://%s/?go-get=1", m.name)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	PanicOnErr(err)

	resp, err := http.DefaultClient.Do(req)
	PanicOnErr(err)
	defer func() { _ = resp.Body.Close() }()

	decoder := xml.NewDecoder(resp.Body)
	decoder.Strict = false
	decoder.AutoClose = xml.HTMLAutoClose
	decoder.Entity = xml.HTMLEntity
	for {
		token, err := decoder.Token()
		if errors.Is(err, io.EOF) {
			return false
		}
		PanicOnErr(err)

		meta, ok := token.(xml.StartElement)
		if !ok || meta.Name.Local != "meta" {
			continue
		}
		var name, content string
		for _, attr := range meta.Attr {
			switch attr.Name.Local {
			case "name":
				name = attr.Value
			case "content":
				content = attr.Value
			}
		}
		if name == "go-import" {
			fields := strings.Fields(content)
			return len(fields) > 0 && fields[0] == m.name
		}
	}
}
