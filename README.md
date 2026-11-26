# WorkSphere Backend

RESTful API backend for **WorkSphere**, an enterprise project management and team collaboration platform featuring multi-tenant workspaces, role-based access control (RBAC), Kanban task workflows, Cloudinary profile uploads, analytics, and CSV reporting.

## Tech Stack

- **Runtime:** Node.js, Express.js v5
- **Database:** MongoDB & Mongoose ODM
- **Authentication:** JWT (`jsonwebtoken`), `bcryptjs`, Google OAuth (`google-auth-library`)
- **File Uploads:** Multer + Cloudinary SDK (`cloudinary`)
- **Reporting:** `json2csv`

## Project Structure

```text
src/
├── config/         # Database & Cloudinary configuration
├── controllers/    # Route handlers (auth, workspaces, projects, tasks, reports, etc.)
├── middlewares/    # Auth protection & RBAC workspace role enforcement
├── models/         # Mongoose schemas (User, Workspace, Project, Task, Notification, etc.)
├── routes/         # Express API route definitions
├── utils/          # Response handlers, token generator, activity logger
├── app.js          # Express app setup, CORS & route mounting
├── server.js       # Server entrypoint
├── seed.js         # Initial database seed helper
└── seedData.js     # Full Pakistani team & realistic project seed script
```

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/adeebadev198-create/WorkSphere-Backend.git
   cd WorkSphere-Backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your MongoDB URI, JWT secret, Google OAuth credentials, and Cloudinary keys.

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default: `5000`) |
| `NODE_ENV` | Environment (`development` / `production`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | Token expiration duration (e.g. `7d`) |
| `CLIENT_URL` | Frontend origin for CORS (`http://localhost:5173`) |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 2.0 Client Secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

## Running Locally

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start

# Seed realistic data
node src/seedData.js
```

## API & RBAC Overview

Base URL: `/api/v1`

- **Auth & Profile:** `/auth/register`, `/auth/login`, `/auth/google`, `/auth/me`, `/users/profile`, `/users/profile/avatar`, `/users/change-password`
- **Workspaces & Members:** `/workspaces`, `/workspaces/:workspaceId/members`, `/workspaces/:workspaceId/invitations`
- **Projects & Tasks:** `/projects`, `/tasks`, `/tasks/:id/status`, `/tasks/:id/assign`, `/tasks/:id/comments`
- **Analytics, Notifications & Reports:** `/dashboard/overview`, `/activities`, `/notifications`, `/reports/projects`, `/reports/tasks`, `/reports/export`

All workspace, project, task, and reporting endpoints enforce **Owner / Manager / Member** RBAC permissions on the backend.
