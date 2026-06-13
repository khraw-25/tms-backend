"""
TeamLab Backend Regression Tests
Covers: auth, comments CRUD, attachments, SSE, notifications, kanban DnD (status),
task creation with status & optional due date, project settings update, pagination,
organization member invite (Resend sandbox graceful error).
"""
import os
import time
import uuid
import pytest
import requests

BASE = "https://zen-chaum-6.preview.emergentagent.com/api/v1"
EMAIL = "teamlab.t2@example.com"
PASSWORD = "TestPass123!"


# ---------- Shared fixtures ----------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def token(session):
    r = session.post(f"{BASE}/auth/login", json={"identifier": EMAIL, "password": PASSWORD})
    assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
    data = r.json()["data"]
    assert "accessToken" in data
    return data["accessToken"]


@pytest.fixture(scope="session")
def auth(session, token):
    session.headers.update({"Authorization": f"Bearer {token}"})
    return session


@pytest.fixture(scope="session")
def ids(auth):
    """Get organizationId + projectId + a taskId (create one if not present)."""
    r = auth.get(f"{BASE}/organizations")
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    orgs = data.get("organizations") or data.get("items") or data
    assert orgs and isinstance(orgs, list), f"No organizations: {data}"
    org_id = orgs[0]["id"]

    r = auth.get(f"{BASE}/organizations/{org_id}/projects")
    assert r.status_code == 200, r.text
    data = r.json()["data"]
    pjs = data.get("projects") or data.get("items") or data
    assert pjs and isinstance(pjs, list), f"No projects: {data}"
    project_id = pjs[0]["id"]

    # Create a task to use
    r = auth.post(
        f"{BASE}/organizations/{org_id}/projects/{project_id}/tasks",
        json={"title": f"TEST_task_{uuid.uuid4().hex[:8]}", "status": "IN_PROGRESS"},
    )
    assert r.status_code in (200, 201), r.text
    task = r.json()["data"]
    task_id = task["id"]
    return {"orgId": org_id, "projectId": project_id, "taskId": task_id}


# ---------- 1. Health & Auth ----------
def test_health(session):
    r = session.get(f"{BASE}/health")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


def test_login_returns_access_token(token):
    assert isinstance(token, str) and len(token) > 20


def test_login_invalid_credentials(session):
    r = session.post(f"{BASE}/auth/login", json={"identifier": EMAIL, "password": "wrong-pass"})
    assert r.status_code in (400, 401)


# ---------- 2. Task creation with status + optional dueDate ----------
def test_create_task_with_status_no_due_date(auth, ids):
    r = auth.post(
        f"{BASE}/organizations/{ids['orgId']}/projects/{ids['projectId']}/tasks",
        json={"title": "TEST_status_only", "status": "DONE"},
    )
    assert r.status_code in (200, 201), r.text
    t = r.json()["data"]
    assert t["status"] == "DONE"
    assert t.get("dueDate") in (None, "", 0)


def test_create_task_with_due_date(auth, ids):
    due = "2026-12-31T00:00:00.000Z"
    r = auth.post(
        f"{BASE}/organizations/{ids['orgId']}/projects/{ids['projectId']}/tasks",
        json={"title": "TEST_with_due", "status": "TODO", "dueDate": due},
    )
    assert r.status_code in (200, 201), r.text
    t = r.json()["data"]
    assert t["status"] == "TODO"
    assert t.get("dueDate") is not None


# ---------- 3. Kanban DnD - status update via PATCH ----------
def test_update_task_status(auth, ids):
    r = auth.patch(f"{BASE}/tasks/{ids['taskId']}/status", json={"status": "DONE"})
    assert r.status_code == 200, r.text
    # Verify
    r = auth.get(f"{BASE}/tasks/{ids['taskId']}")
    assert r.status_code == 200
    assert r.json()["data"]["status"] == "DONE"


# ---------- 4. Comments CRUD (the previously-broken route) ----------
@pytest.fixture(scope="module")
def comment_id_ref():
    return {}


def test_comments_create(auth, ids, comment_id_ref):
    r = auth.post(
        f"{BASE}/tasks/{ids['taskId']}/comments",
        json={"content": "TEST_comment_initial"},
    )
    assert r.status_code in (200, 201), f"comments create failed: {r.status_code} {r.text}"
    c = r.json()["data"]
    assert c["content"] == "TEST_comment_initial"
    comment_id_ref["id"] = c["id"]


def test_comments_list_pagination(auth, ids):
    r = auth.get(f"{BASE}/tasks/{ids['taskId']}/comments?page=1&limit=5")
    assert r.status_code == 200, r.text
    payload = r.json()["data"]
    # pagination meta expected
    assert "comments" in payload or "items" in payload or isinstance(payload, list)
    assert "pagination" in payload


def test_comments_update(auth, ids, comment_id_ref):
    cid = comment_id_ref.get("id")
    if not cid:
        pytest.skip("No comment created")
    r = auth.patch(
        f"{BASE}/tasks/{ids['taskId']}/comments/{cid}",
        json={"content": "TEST_comment_updated"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["data"]["content"] == "TEST_comment_updated"


def test_comments_delete(auth, ids, comment_id_ref):
    cid = comment_id_ref.get("id")
    if not cid:
        pytest.skip("No comment created")
    r = auth.delete(f"{BASE}/tasks/{ids['taskId']}/comments/{cid}")
    assert r.status_code in (200, 204), r.text


# ---------- 5. Attachments list (GET) - no Cloudinary upload in test ----------
def test_attachments_list(auth, ids):
    r = auth.get(f"{BASE}/tasks/{ids['taskId']}/attachments")
    # Route should exist; either 200 with list or 200 with pagination
    assert r.status_code == 200, f"attachments list failed: {r.status_code} {r.text}"


# ---------- 6. Notifications (pagination + no ReferenceError) ----------
def test_notifications_list_pagination(auth):
    r = auth.get(f"{BASE}/notifications?page=1&limit=10")
    assert r.status_code == 200, f"notifications failed: {r.status_code} {r.text}"
    body = r.json()
    assert "data" in body
    # Should have items + meta or be a list - either way, no 500 means countUserNotifications works


def test_notifications_mark_all_read(auth):
    r = auth.patch(f"{BASE}/notifications/read-all")
    assert r.status_code == 200, r.text


# ---------- 7. SSE endpoint with ?token= ----------
def test_sse_endpoint_with_query_token(token):
    """Connect briefly; expect 200 + text/event-stream, no ReferenceError trace."""
    url = f"{BASE}/notifications/sse?token={token}"
    try:
        r = requests.get(url, stream=True, timeout=5)
    except requests.exceptions.ReadTimeout:
        pytest.fail("SSE read timeout before headers")
    assert r.status_code == 200, f"SSE bad status {r.status_code}: {r.text[:200]}"
    ctype = r.headers.get("Content-Type", "")
    assert "text/event-stream" in ctype, f"SSE wrong content-type: {ctype}"
    r.close()


# ---------- 8. Project Settings update (name/description/dates) ----------
def test_project_update_settings(auth, ids):
    new_name = f"TEST_proj_{uuid.uuid4().hex[:6]}"
    r = auth.patch(
        f"{BASE}/organizations/{ids['orgId']}/projects/{ids['projectId']}",
        json={"name": new_name, "description": "Updated description"},
    )
    assert r.status_code in (200, 204), f"project update failed: {r.status_code} {r.text}"
    # Verify
    r = auth.get(f"{BASE}/organizations/{ids['orgId']}/projects/{ids['projectId']}")
    assert r.status_code == 200
    assert r.json()["data"]["name"] == new_name


# ---------- 9. Org members invite (Resend sandbox should not crash) ----------
def test_invite_unverified_email_graceful(auth, ids):
    """Send invite to a random email: must NOT 500. Resend sandbox should return graceful error."""
    fake_email = f"TEST_invitee_{uuid.uuid4().hex[:6]}@example.com"
    r = auth.post(
        f"{BASE}/organizations/{ids['orgId']}/members",
        json={"identifier": fake_email, "role": "MEMBER"},
    )
    # The route should respond with a sensible status, definitely not 500
    assert r.status_code != 500, f"Member invite crashed with 500: {r.text}"
    assert r.status_code in (200, 201, 202, 400, 404, 409, 422), \
        f"Unexpected status {r.status_code}: {r.text}"


# ---------- 10. Activities pagination ----------
def test_task_activities_pagination(auth, ids):
    r = auth.get(f"{BASE}/tasks/{ids['taskId']}/activities?page=1&limit=10")
    assert r.status_code == 200, r.text
