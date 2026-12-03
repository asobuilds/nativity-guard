//go:build integration

package handlers_test

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"security-solution/models"
	"security-solution/internal/testutil"
)

func TestPublicAlerts_OnlyConfirmedActiveAndUnexpired(t *testing.T) {
	testutil.TruncateAll(t)
	defer testutil.TruncateAll(t)

	reviewer := testutil.MakeUser(t, "super_admin")
	now := time.Now()
	confirmedAt := now.Add(-time.Minute)
	expiresAt := now.Add(time.Hour)
	expiredAt := now.Add(-time.Hour)

	records := []models.CommunityAlert{
		{
			Title: "Confirmed public warning", Content: "Verified advisory details",
			Type: "security", Severity: "high", Location: "Otukpo, Benue",
			Status: "active", CreatedBy: reviewer.ID, ConfirmedBy: &reviewer.ID,
			ConfirmedAt: &confirmedAt, ExpiresAt: &expiresAt,
		},
		{
			Title: "Unconfirmed report", Content: "Must remain private",
			Type: "security", Severity: "critical", Location: "Hidden location",
			Status: "active", CreatedBy: reviewer.ID,
		},
		{
			Title: "Expired warning", Content: "Must not be published",
			Type: "security", Severity: "high", Location: "Expired location",
			Status: "active", CreatedBy: reviewer.ID, ConfirmedBy: &reviewer.ID,
			ConfirmedAt: &confirmedAt, ExpiresAt: &expiredAt,
		},
		{
			Title: "Resolved warning", Content: "No longer active",
			Type: "security", Severity: "medium", Location: "Resolved location",
			Status: "resolved", CreatedBy: reviewer.ID, ConfirmedBy: &reviewer.ID,
			ConfirmedAt: &confirmedAt,
		},
	}
	for i := range records {
		if err := testutil.GetDB().Create(&records[i]).Error; err != nil {
			t.Fatalf("create alert %q: %v", records[i].Title, err)
		}
	}

	req := httptest.NewRequest(http.MethodGet, "/api/v1/public/alerts", nil)
	recorder := httptest.NewRecorder()
	FreshServer(t).ServeHTTP(recorder, req)
	if recorder.Code != http.StatusOK {
		t.Fatalf("GET public alerts status = %d, want 200: %s", recorder.Code, recorder.Body.String())
	}

	alerts := rawObjects(t, recorder.Body.Bytes(), "alerts")
	if len(alerts) != 1 {
		t.Fatalf("public alert count = %d, want 1: %s", len(alerts), recorder.Body.String())
	}
	assertKeysPresent(t, alerts[0], []string{"id", "title", "description", "severity", "location", "createdAt"})
	assertKeysAbsent(t, alerts[0], []string{"createdBy", "confirmedBy", "author", "confirmer", "unitId"})
	if got := string(alerts[0]["title"]); got != `"Confirmed public warning"` {
		t.Errorf("public alert title = %s, want confirmed record", got)
	}
}
