# API Documentation — TaskFlow

Base URL: `http://localhost:3000` (or deployed URL)

All responses follow the format:
```json
{
  "success": true | false,
  "data": { ... },
  "error": "error message (if failed)",
  "pagination": { ... } // only on list endpoints
}
```

---

## Authentication

### POST /api/auth/register
Register a new user account. Sets an HTTP-only JWT cookie on success.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1"
}
```
Password requirements: min 8 chars, at least 1 uppercase, 1 number.

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": "clxyz123",
    "email": "user@example.com",
    "createdAt": "2026-02-25T12:00:00.000Z"
  },
  "message": "Registration successful"
}
```

**Error Responses:**
- `400` — Validation error (invalid email, weak password)
- `409` — Email already registered
- `500` — Server error

---

### POST /api/auth/login
Authenticate and receive a JWT cookie.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "clxyz123",
    "email": "user@example.com",
    "createdAt": "2026-02-25T12:00:00.000Z"
  },
  "message": "Login successful"
}
```

**Error Responses:**
- `400` — Validation error
- `401` — Invalid credentials

---

### POST /api/auth/logout
Clear the authentication cookie.

**Response 200:**
```json
{ "success": true, "message": "Logged out successfully" }
```

---

### GET /api/auth/me
Get the currently authenticated user.

**Headers:** Cookie with `auth-token` (set automatically)

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "clxyz123",
    "email": "user@example.com",
    "createdAt": "2026-02-25T12:00:00.000Z"
  }
}
```

**Error Responses:**
- `401` — Not authenticated

---

## Tasks

All task endpoints require authentication (JWT cookie).

### GET /api/tasks
List tasks with pagination, filtering, and search.

**Query Parameters:**
| Param | Type | Default | Description |
|-------|------|---------|-------------|
| page | number | 1 | Page number |
| limit | number | 10 | Items per page (max 100) |
| status | string | — | Filter: `pending`, `in-progress`, `completed` |
| search | string | — | Case-insensitive title search |

**Example:** `GET /api/tasks?page=1&limit=5&status=pending&search=design`

**Response 200:**
```json
{
  "success": true,
  "data": [
    {
      "id": "clxyz456",
      "title": "Design homepage",
      "description": "Create wireframes for the homepage",
      "status": "pending",
      "userId": "clxyz123",
      "createdAt": "2026-02-25T12:00:00.000Z",
      "updatedAt": "2026-02-25T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 42,
    "totalPages": 5,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### POST /api/tasks
Create a new task.

**Request Body:**
```json
{
  "title": "Design homepage",
  "description": "Create wireframes for the new homepage layout",
  "status": "pending"
}
```
- `title` — required, max 255 chars
- `description` — optional, max 2000 chars (stored AES-256-GCM encrypted)
- `status` — optional, default `pending`

**Response 201:**
```json
{
  "success": true,
  "data": {
    "id": "clxyz456",
    "title": "Design homepage",
    "description": "Create wireframes for the new homepage layout",
    "status": "pending",
    "userId": "clxyz123",
    "createdAt": "2026-02-25T12:00:00.000Z",
    "updatedAt": "2026-02-25T12:00:00.000Z"
  },
  "message": "Task created successfully"
}
```

**Error Responses:**
- `400` — Validation error
- `401` — Not authenticated

---

### GET /api/tasks/:id
Get a single task by ID.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": "clxyz456",
    "title": "Design homepage",
    "description": "Create wireframes for the new homepage layout",
    "status": "pending",
    "userId": "clxyz123",
    "createdAt": "2026-02-25T12:00:00.000Z",
    "updatedAt": "2026-02-25T12:00:00.000Z"
  }
}
```

**Error Responses:**
- `401` — Not authenticated
- `403` — Forbidden (task belongs to another user)
- `404` — Task not found

---

### PUT /api/tasks/:id
Update a task. All fields are optional.

**Request Body:**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "status": "in-progress"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": { ... },
  "message": "Task updated successfully"
}
```

**Error Responses:**
- `400` — Validation error
- `401` — Not authenticated
- `403` — Forbidden
- `404` — Task not found

---

### DELETE /api/tasks/:id
Delete a task.

**Response 200:**
```json
{
  "success": true,
  "message": "Task deleted successfully"
}
```

**Error Responses:**
- `401` — Not authenticated
- `403` — Forbidden
- `404` — Task not found

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request — validation error |
| 401 | Unauthorized — missing or invalid JWT |
| 403 | Forbidden — accessing another user's resource |
| 404 | Not Found |
| 409 | Conflict — duplicate resource |
| 500 | Internal Server Error |
