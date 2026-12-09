# CareQueue

CareQueue is an appointment and queue-management platform for clinics. It provides role-specific workflows for customers, doctors, and administrators across a React web app and an Expo/React Native mobile app, backed by an Express and MongoDB API.

## Features

### Customer
- Register, sign in, and reset passwords
- Search doctors and view their available slots
- Book, cancel, and reschedule appointments
- Track queue position and the current token
- Receive in-app notifications and real-time updates

### Doctor
- Manage professional profile details
- Create, update, and deactivate availability slots
- Review and update appointment status
- Advance queues and view current queue state
- Request leave and track approval status

### Administrator
- View clinic-wide dashboard metrics
- Create and manage doctors and other administrators
- Reset doctor passwords and activate or deactivate accounts
- Monitor all slots and appointments
- Cancel bookings and approve or reject leave requests

## Architecture

```text
carequeue-api/
├── backend/   Express API, MongoDB models, transactions, Socket.IO
├── frontend/  React + Vite web application
├── mobile/    Expo Router + React Native application
└── docs/      MongoDB and real-time event documentation
```

| App | Stack | Default URL |
|---|---|---|
| Backend API | Node.js, Express, MongoDB/Mongoose, Socket.IO | `http://localhost:5000` |
| Web app | React 18, Vite, React Router, Axios | `http://localhost:5173` |
| Mobile app | Expo SDK 58, React Native, Expo Router | Expo Go / Metro |

MongoDB must run as a replica set or sharded cluster because booking, cancellation, rescheduling, queue updates, and leave approval use transactions.

## Prerequisites

- Node.js 18 or newer
- npm
- MongoDB 8 or newer running with a replica set
- Expo Go for device testing, or Android/iOS tooling for native builds

## Quick start

Run each app in a separate terminal.

### 1. Start MongoDB

MongoDB must use a replica set named `rs0`. For a local installation, add this to `mongod.conf`:

```yaml
replication:
  replSetName: rs0
```

Restart MongoDB, then initialize the replica set:

```bash
cd backend
npm install
npm run db:init-replica
```

For platform-specific instructions, see [MongoDB replica-set setup](docs/mongodb-replica-set.md).

### 2. Configure and start the backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Update at least `MONGO_URI` and `JWT_SECRET` in `backend/.env`. The API starts at `http://localhost:5000`.

Create the initial administrator:

```bash
# Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD in backend/.env
npm run seed:admin
```

### 3. Start the web app

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

For a local backend, use:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_CLINIC_TIME_ZONE=Asia/Kolkata
```

### 4. Start the mobile app

```bash
cd mobile
npm install
cp .env.example .env
npm start
```

Scan the QR code with Expo Go. Keep the phone and computer on the same network.

For a physical phone and local backend:

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://<computer-lan-ip>:5000/api
EXPO_PUBLIC_SOCKET_URL=http://<computer-lan-ip>:5000
```

Do not use `localhost` in a physical-device `.env`. Restart Expo after changing environment variables. If local network access is blocked, use `npm run start:tunnel`.

## Environment variables

### Backend

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | API port; defaults to `5000` |
| `MONGO_URI` | Yes | MongoDB replica-set connection string |
| `JWT_SECRET` | Yes | JWT signing secret |
| `JWT_EXPIRES_IN` | No | Login token lifetime; defaults to `1d` |
| `FRONTEND_ORIGIN` | No | Comma-separated CORS and Socket.IO origins |
| `FRONTEND_URL` | No | Frontend base URL used in password-reset links |
| `CLINIC_TIME_ZONE` | No | IANA timezone; defaults to `Asia/Kolkata` |
| `ADMIN_NAME` | Seed only | Initial administrator name |
| `ADMIN_EMAIL` | Seed only | Initial administrator email |
| `ADMIN_PASSWORD` | Seed only | Initial administrator password |
| `TEST_MONGO_URI` | Test only | Dedicated `appointment_queue_codex_test_*` database |
| `RESEND_API_KEY` | Optional | Enables password-reset email delivery |
| `PASSWORD_RESET_FROM` | Optional | Sender used by Resend |

Without `RESEND_API_KEY`, development mode logs the password-reset link to the backend console. Production requires Resend configuration.

### Web

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | REST API base URL, including `/api` |
| `VITE_SOCKET_URL` | Yes | Socket.IO server origin |
| `VITE_CLINIC_TIME_ZONE` | No | Display timezone |

### Mobile

| Variable | Required | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Yes | REST API base URL, including `/api` |
| `EXPO_PUBLIC_SOCKET_URL` | Yes | Socket.IO server origin |

Only public URLs belong in `VITE_*` or `EXPO_PUBLIC_*` variables. Never place JWT secrets or database credentials in a client environment file.

## Available scripts

### Backend

```bash
npm run dev             # Start with nodemon
npm start               # Start normally
npm run db:init-replica # Initialize the local replica set
npm run seed:admin      # Create the initial administrator
npm run test:queue      # Run queue and transaction tests
```

### Web

```bash
npm run dev     # Start Vite dev server
npm run build   # Create production build
npm run preview # Preview production build
```

### Mobile

```bash
npm start          # Start Expo on the LAN
npm run start:tunnel
npm run android
npm run ios
npm run web
npm run lint
npm run format
```

## Queue tests

The queue test suite requires a dedicated MongoDB replica-set database. Set `TEST_MONGO_URI` to a database whose name starts with `appointment_queue_codex_test_`; the suite drops and recreates that database.

```bash
cd backend
TEST_MONGO_URI="mongodb://127.0.0.1:27017/appointment_queue_codex_test_carequeue?replicaSet=rs0" npm run test:queue
```

## API overview

The API is mounted under `/api`:

| Prefix | Responsibility |
|---|---|
| `/api/auth` | Registration, login, current user, password recovery |
| `/api/doctors` | Doctor discovery, profiles, slots, appointments, leave, and bookings |
| `/api/bookings` | Customer bookings, cancellation, rescheduling, and queue status |
| `/api/admin` | Administrator dashboard, doctor management, slots, bookings, and leave |
| `/api/notifications` | Notification listing and read state |

Authenticated REST endpoints use a bearer token:

```http
Authorization: Bearer <jwt>
```

Socket.IO connections authenticate with:

```js
io(socketUrl, { auth: { token: jwt } });
```

Clients are placed into server-derived user, role, and doctor rooms. The event contract is documented in [real-time events](docs/realtime-events.md).

## Project structure

Key backend areas:

- `src/controllers/` - REST request and transaction logic
- `src/models/` - Mongoose schemas
- `src/routes/` - Express route definitions
- `src/middleware/` - Authentication, authorization, and validation
- `src/config/` - MongoDB and Socket.IO setup
- `src/seed/` - Administrator and replica-set setup scripts
- `test/` - Queue and transaction tests

Key web areas:

- `src/pages/` - Customer, doctor, and administrator screens
- `src/components/` - Shared UI and notification components
- `src/context/` - Authentication and real-time state
- `src/services/` - API clients

Key mobile areas:

- `src/app/` - Expo Router screens and layouts
- `src/components/` - Shared native components
- `src/context/` - Authentication, notifications, and real-time state
- `src/services/` - API clients

## Production notes

- Use strong, unique `JWT_SECRET` and administrator credentials.
- Configure the exact web origin in `FRONTEND_ORIGIN`; for multiple origins, use a comma-separated list.
- Use HTTPS for all public frontend and backend URLs.
- Configure MongoDB replication or a managed MongoDB replica-set deployment.
- Set `NODE_ENV=production` and configure Resend for password-reset email delivery.
- For the mobile app, set public environment variables to production HTTPS URLs and rebuild/restart the app bundle after changes.

## Troubleshooting

### MongoDB transaction error

The backend rejects standalone MongoDB connections. Configure `replication.replSetName: rs0`, restart MongoDB, and run `npm run db:init-replica` from `backend`.

### CORS or Socket.IO origin rejected

Add the exact frontend origin to `FRONTEND_ORIGIN`, including scheme and port:

```dotenv
FRONTEND_ORIGIN=http://localhost:5173
```

Use comma-separated values for additional origins.

### Expo cannot reach the backend

Use the computer's LAN IP instead of `localhost`, keep both devices on the same network, and verify that the backend listener is reachable. Expo tunnel mode does not replace the need for a route from the phone to the backend.
