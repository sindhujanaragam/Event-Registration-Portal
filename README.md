# Event Registration Portal

A web-based event registration system for students and administrators.

## Features

- Student login and event discovery
- Event registration with duplicate protection
- Admin login and protected event management routes
- Participant details and student count
- Local and hosted API routing

## Technologies

- HTML, CSS, JavaScript
- Node.js and Express
- MongoDB and Mongoose

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Set environment variables:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/eventPortal
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-this-password
ADMIN_KEY=change-this-random-admin-key
CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500
PORT=5000
```

3. Start MongoDB and run the server:

```bash
npm start
```

4. Serve the frontend from another terminal:

```bash
python3 -m http.server 5500
```

Open `http://localhost:5500/login.html`.

## Deployment

Set `MONGODB_URI`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_KEY`, `CORS_ORIGIN`, and `PORT` in the backend hosting provider. Set `CORS_ORIGIN` to the deployed frontend origin.

The frontend chooses `http://localhost:5000/api` on localhost and `https://event-registration-portal-rho.vercel.app/api` otherwise. Update the hosted API URL in `script.js` if the backend deployment URL differs.

## API routes

- `POST /api/students/login`
- `GET /api/students/events`
- `POST /api/students/register`
- `POST /api/admin/login`
- `POST /api/admin/addEvent` — requires `x-admin-key`
- `GET /api/admin/events` — requires `x-admin-key`
- `PUT /api/admin/updateEvent/:id` — requires `x-admin-key`
- `DELETE /api/admin/deleteEvent/:id` — requires `x-admin-key`
- `GET /api/admin/studentsCount` — requires `x-admin-key`
