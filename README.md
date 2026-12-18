# Smart Construction Platform

Smart Construction Platform is a construction project management system for company owners, managers, and field workers. It combines project and stage planning, task execution, team access, time tracking, photos/documents, calendar deadlines, and notifications in one web application.

The project is a Java/Spring Boot microservice monorepo with a React/TypeScript SPA. It is currently under active development and is intended as a portfolio-grade product prototype, not a production-ready SaaS.

## Product flows

- A self-employed user or company owner registers publicly, creates a workspace during onboarding, and becomes its owner/manager.
- A manager creates projects and stages, adds workers to the company through invite links, and optionally assigns them to a project.
- A manager manages project tasks on a four-column Kanban board: **To do**, **In progress**, **Done**, and **Canceled**.
- A worker sees all tasks in their projects as a checklist, can take an unassigned task, complete work, upload task photos, and log time.
- Task deadlines and planned stage date ranges are shown in a shared calendar.
- Task status changes produce Kafka events that are stored as in-app notifications and can be delivered through development email.

## Implemented features

### Accounts and workspaces

- JWT access and refresh authentication.
- Platform roles: `ADMIN`, `HEAD_MANAGER`, `MANAGER`, `WORKER`, `CUSTOMER`.
- Company roles: `OWNER`, `ADMIN`, `MANAGER`, `WORKER`.
- Public owner registration with `SELF_EMPLOYED` or `COMPANY` onboarding.
- Invite-based worker registration tied to a company and, optionally, a project.
- Company-scoped team management: invite, edit profile data, block, and restore members.
- License usage is displayed in the Team page; paid plans and enforced seat limits are intentionally deferred until pre-production.

### Projects and work

- Role-scoped project CRUD, manager transfer, project settings, and project metrics.
- Project stages as selectable tiles with create/edit/delete controls, validated dates, and normalized positive ordering.
- Optional task-to-stage and task-to-assignee relationships.
- Manager Kanban with filters, compact cards, four statuses, and drag-and-drop between valid status transitions.
- Worker task checklist with recent completed-task filtering and completed items moved to the end.
- A task can be created by a manager or worker. Its author or a manager can edit/delete it; workers can assign an unassigned task to themselves.
- Task due dates, priorities, project overview metrics, task photos, and project documents.

### Time, calendar, and notifications

- Worker timer with daily, weekly, and monthly totals.
- Manual time entries use hours/minutes and require a note; today's entries can be corrected from a modal.
- Calendar month and agenda views for task deadlines and stage schedules, with project/type filters.
- Kafka-driven task status notifications, in-app read/dismiss actions, and MailHog email delivery for local development.
- Persistent `Light`, `Dark`, and `System` themes.

## Architecture

Each business service owns a separate PostgreSQL database. Cross-service identifiers such as `project_id`, `task_id`, and `user_id` intentionally have no database foreign keys; authorization and referential checks happen through service APIs.

| Module | Responsibility | Local port |
|---|---|---:|
| `discovery-service` | Eureka service registry | 8761 |
| `api-gateway` | API routing and CORS | 8080 |
| `auth-common` | Shared JWT validation and role model | library |
| `auth-service` | Users, login, registration, refresh tokens, admin user lookup | 8081 |
| `project-service` | Companies, invitations, teams, projects, stages, project members | 8082 |
| `task-service` | Tasks, status workflow, assignments, task counts, time logs | 8083 |
| `document-service` | Document metadata and MinIO-backed files/task photos | 8084 |
| `notification-service` | Kafka consumers, in-app notifications, development email | 8085 |
| `frontend` | React single-page application | 5173 |

Supporting infrastructure: PostgreSQL 16, Kafka 3.8 in KRaft mode, MinIO, MailHog, pgAdmin, Docker Compose, and Flyway.

## Database ownership

| Database | Main data | Current Flyway versions |
|---|---|---|
| `auth_db` | `users` | V1-V2 |
| `project_db` | `companies`, `company_members`, `invitations`, `projects`, `stages`, `project_members` | V1-V6 |
| `task_db` | `tasks`, `time_logs` | V1-V5 |
| `document_db` | `documents` metadata; binaries are in MinIO | V1 |
| `notification_db` | `notifications` and read state | V1-V2 |

The current local database snapshot and known data-quality issues are tracked in `SESSION-HANDOFF.md`, which is a local development handoff file and is intentionally excluded from Git.

## Technology

- Java 21, Spring Boot 3.3.5, Spring Cloud 2023.0.3
- Spring Security, JJWT, Spring Data JPA, Flyway
- PostgreSQL 16, Kafka, MinIO/S3, Spring Mail
- React 19, TypeScript, Vite, React Router, TanStack Query, Axios
- FullCalendar and `@dnd-kit/core`

## Local development

Prerequisites: Java 21, Maven 3.9+, Node.js 20+, npm, and Docker with Compose v2.

```bash
cp .env.example .env
# Fill the required settings in .env before starting Compose.
docker compose up -d --build

cd frontend
cp .env.example .env
npm install
npm run dev
```

Open the frontend at [http://localhost:5173](http://localhost:5173). The API is available through the gateway at [http://localhost:8080](http://localhost:8080).

Set your own pgAdmin email and password, PostgreSQL passwords, and MinIO access key and secret in the root `.env`. Use `openssl rand -hex 32` for `INTERNAL_API_KEY` and `openssl rand -base64 32` for `JWT_SECRET`. Use the same JWT secret for all backend services. Rotating it invalidates existing sessions. Fresh databases have no preconfigured administrator. Use the registration screen to create a workspace owner.

For an existing install, rotate the old credentials in the running services and databases as well. Updating `.env` alone does not change passwords stored in existing PostgreSQL or pgAdmin volumes.

If your auth database already applied V2 before the removal of the seeded admin, back it up and run the following against that database. This updates only the known V2 checksum in Flyway's history. The next auth-service startup applies V3 and disables the seeded admin if it still has the old password.

```sql
UPDATE flyway_schema_history
SET checksum = -187639779
WHERE version = '2' AND checksum = -1007554677 AND success = TRUE;
```

Port `5173` is required by the current local CORS configuration. Full startup instructions, service URLs, curl examples, logs, and troubleshooting are in [HOW-TO-RUN-LOCAL.md](HOW-TO-RUN-LOCAL.md).

## Verification

```bash
# Backend compile/tests (there are currently no automated test classes)
mvn test

# Frontend type-check and production bundle
cd frontend
npm run build
```

The main remaining engineering gap is automated coverage for authorization, status transitions, invitations, time corrections, and the manager/worker UI workflows. See `SESSION-HANDOFF.md` for the prioritized development backlog.
