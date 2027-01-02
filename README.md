# ConCrunch Manager

ConCrunch Manager is a web application for managing and presenting a festival program and related content.

It contains a public section for visitors and an administration section for organizers and administrators.

---

## Technologies

### Frontend

- React
- Vite
- TypeScript
- React Router
- Tailwind CSS

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- REST API

### Authentication and Authorization

- Username/password authentication and optional Google sign-in
- Visitor, organizer, and administrator roles

### Development Tools

- Git
- GitHub
- npm

---

## Project Structure

The project is divided into separate frontend and backend parts.

```text
concrunch-mng/
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   └── index.css
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── tsconfig.json
│
├── backend/
│   ├── gateway/
│   ├── services/
│   │   ├── identity-service/
│   │   ├── festival-service/
│   │   └── audit-service/
│   ├── shared/
│   ├── scripts/
│   │   └── dev.js
│   ├── test/
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── compose.yaml
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── seed.js
│   └── seed-showcase.js
│
├── .gitignore
└── README.md
```

---

## Frontend

The frontend application is built with React, Vite, and TypeScript. Its development server is normally available at `http://localhost:5173`.

### Main Parts

- `api/` – communication with the backend API
- `app/` – application configuration and routing
- `components/` – shared UI and layout components
- `features/` – individual functional areas of the application
- `hooks/` – custom React hooks
- `lib/` – shared utilities and configuration
- `types/` – TypeScript data types

The frontend includes the public program, event details, news and catalog, plus login, account, and administration pages.

---

## Backend

The backend runs four independent Node.js processes:

- **API Gateway** – public entry point on port `5000`; forwards API requests to the owning service.
- **Identity Service** – username/password and optional Google sign-in, users, roles, and organizer requests; owns `concrunch_identity`.
- **Festival Service** – events, performers, merchants, news, and tags; owns `concrunch_festival`.
- **Audit Service** – stores audit records in `concrunch_audit`; administrators can read them through `GET /api/audit?limit=100` (maximum 200 records per request).

The Identity, Festival, and Audit services each use a separately configured MongoDB database. Identity and Festival send audit records to the Audit Service through a private endpoint. Services do not access each other's collections.

The gateway forwards `/api/auth` and `/api/users` to Identity, festival-content routes (including `/api/admin`) to Festival, and `/api/audit` to Audit. The frontend uses `/api` by default; Vite proxies it to `http://localhost:5000` during local development. Set `VITE_API_URL` to an absolute API base URL when the frontend and gateway are hosted separately.

---

## Main Application Areas

Implemented application areas include:

- festival program
- events
- vendors (stored as merchants)
- performers
- news
- tags
- authentication and authorization
- administration interface
- public API
- audit log

There is no standalone venue entity: an event's location is stored as text, while vendors in the catalog are merchant records.

---

## Local Development

### Requirements

For local development, use:

- Node.js 18 or newer
- npm
- MongoDB, or Docker and Docker Compose for the containerized stack

Git is needed to clone the repository.

---

## Cloning the Repository

```bash
git clone https://github.com/Jonysek82/concrunch-mng.git
cd concrunch-mng
```

---

## Frontend

### Installation

```bash
cd frontend
npm install
```

### Running the Frontend

```bash
npm run dev
```

Run the backend separately in another terminal; the frontend's Vite proxy expects the gateway on port `5000`.

The frontend defaults to the relative API URL `/api`. In local development, the Vite proxy forwards API requests to the backend gateway at `http://localhost:5000`. For another deployment layout, set `VITE_API_URL` before building the frontend.

To run the production type-check and build:

```bash
npm run build
```

---

## Backend

### Installation

```bash
cd backend
npm install
```

### Configuration

For local development, create the following file:

```text
backend/.env
```

based on:

```text
backend/.env.example
```

Copy `.env.example` to `.env`. Replace the example JWT and internal-service secrets before deploying. Google sign-in is optional; set `GOOGLE_CLIENT_ID` if it is required. Do not commit real passwords, API keys, tokens, or secrets.

Set `FESTIVAL_START_DATE` and `FESTIVAL_END_DATE` in `backend/.env` to the inclusive dates of the current edition (`YYYY-MM-DD`). Both values are required; the Festival service will not start if they are missing, malformed, or in the wrong order. It exposes the range to the frontend at `GET /api/events/config`, and event creation and editing use that same range. Update both values when setting up a new edition. The frontend reads the range from the API, so it does not need a separate build-time date setting.

### Running the Backend

```bash
npm run dev
```

The backend is normally available at:

```text
http://localhost:5000
```

The REST API is available under:

```text
http://localhost:5000/api
```

`npm run dev` starts the gateway and all three services. You can also start a service individually using `npm run dev:gateway`, `npm run dev:identity`, `npm run dev:festival`, or `npm run dev:audit`.

To start all four services natively in production mode, configure the production values in `.env` and run:

```bash
npm run start:all
```

This command sets `NODE_ENV=production` and stops the other services if one exits. `npm start` starts only the gateway; use `npm run start:gateway`, `npm run start:identity`, `npm run start:festival`, and `npm run start:audit` to run services individually.

For a containerized local setup, first fill in the required values in `backend/.env`, then run from `backend/`:

```bash
docker compose --env-file .env up --build
```

Only the gateway is exposed on port `5000`; the services and MongoDB remain on the internal Compose network.

### Tests

Run the backend test suite from `backend/`:

```bash
npm test
```

---

## Database

The application uses three service-owned databases. The default names are:

- `concrunch_identity` – users and authentication
- `concrunch_festival` – events, performers, merchants, news, and tags
- `concrunch_audit` – audit records

The local `.env.example` and Docker Compose configuration use these names. Connection URIs can be changed for other MongoDB deployments.

To create development seed users and festival content, run `npm run seed` from `backend/` after configuring `.env` and starting MongoDB. The seed command writes to the identity and festival databases; it does not seed audit data. It uses `SEED_ADMIN_*` and `SEED_ORGANIZER_*` credentials, whose example defaults must not be used in a real deployment. Do not run the seed command against production data.

To add showcase records for a presentation, run `npm run seed:showcase` from `backend/`. It uses only the festival database (`FESTIVAL_MONGODB_URI`) and the configured festival dates, adds only missing records, and never changes users or the audit log. Without `--apply` it only lists what would change. Back up the database first.

```bash
npm run seed:showcase                       # list what would be added
npm run seed:showcase -- --apply            # add the records
npm run seed:showcase -- --remove --apply   # remove the records and the news about them
```

## Cloud deployment

The backend Docker image can run the gateway or any individual service by overriding its command. For a multi-service deployment, run the gateway, Identity, Festival, and Audit as separate processes. Configure the MongoDB URI for each owning service, internal service URLs, the required festival date range, and production secrets. Expose only the API Gateway publicly. Use a managed MongoDB deployment; do not use the example development credentials or secrets from `.env.example`.

For an Internet-hosted gateway, set the frontend API URL to `https://<public-gateway-host>/api`.

Sensitive values such as passwords, API keys, authentication secrets, and access tokens must never be committed to the repository.

---

## Git Workflow

The project is developed collaboratively by a team.

The branch:

```text
main
```

represents the shared stable version of the project.

For further development, working branches use the following format:

```text
firstname.lastname/area
```

For example:

```text
john.smith/performers
james.johnson/program
michael.williams/auth
```

### Starting New Work

Before creating a working branch, update your local `main` branch:

```bash
git switch main
git pull
```

Then create a new working branch:

```bash
git switch -c firstname.lastname/area
```

For example:

```bash
git switch -c john.smith/performers
```

Each branch should represent a logically related area of development. Multiple related tasks can be implemented within the same branch.

---

## Commit Convention

Commit messages use the following prefixes:

| Prefix | Meaning |
|---|---|
| `feat:` | new feature |
| `fix:` | bug fix |
| `docs:` | documentation changes |
| `style:` | styling or formatting changes |
| `refactor:` | code restructuring without changing functionality |
| `chore:` | technical maintenance and dependency changes |

Examples:

```text
feat: add performer endpoint
feat: add program page
fix: correct event validation
docs: update README
refactor: simplify API routes
chore: update dependencies
```

Changes should be committed in logical units with short and meaningful commit messages.

---

## Pushing a Working Branch

For the first push of a new branch:

```bash
git push -u origin firstname.lastname/area
```

For example:

```bash
git push -u origin john.smith/performers
```

Subsequent changes can be pushed using:

```bash
git push
```

Once a complete area of work is finished, the working branch can be merged into `main`.

---

## Project Status

The project is an MVP under active development. Current functionality includes the public program, event details, news and catalog, account and authentication flows, event/content administration, organizer requests, tag management, and an administrator audit log. See `frontend/src/app/router.tsx` for UI routes and the services' `src/routes/` directories for API routes.