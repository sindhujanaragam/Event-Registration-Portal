# Event Registration Portal

A web-based event registration system for students and administrators.

## Features

- Student registration and event discovery
- Duplicate-registration protection
- Event creation, listing, updating and deletion
- Participant details and student count
- Configurable MongoDB and admin credentials

## Technologies

- HTML, CSS, JavaScript
- Node.js and Express
- MongoDB and Mongoose

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create the required environment variables:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/eventPortal
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-this-password
ADMIN_KEY=change-this-random-admin-key
CORS_ORIGIN=http://localhost:5000
PORT=5000
```

3. Start MongoDB locally, then run:

```bash
npm start
```

Open `login.html` through a static server, for example:

```bash
python3 -m http.server 5500
```

Set the API base in `script.js` to the backend URL when using a hosted deployment.

## API routes

- `POST /api/students/login`
- `GET /api/students/events`
- `POST /api/students/register`
- `POST /api/admin/login`
- `POST /api/admin/addEvent`
- `GET /api/admin/events`
- `PUT /api/admin/updateEvent/:id`
- `DELETE /api/admin/deleteEvent/:id`
- `GET /api/admin/studentsCount`

Admin mutating and listing routes require the `x-admin-key` header.
