# Event Sphere – College Event Registration Portal

A full-stack web application for college event registration and administration.
Students can log in, browse events, register, and cancel registrations.
Administrators can add, edit, delete, and view event details.
The portal provides participant lists, department information, and registration counts.
The application uses a responsive HTML/CSS frontend with a Node.js REST API and MongoDB.

## 🌐 Live Application

**Live URL:** [https://event-registration-portal-ishe.onrender.com](https://event-registration-portal-ishe.onrender.com)

## ✨ Features

### Student
- Login with name, email, and roll number
- View all available events
- Register for an event with department details
- Cancel an existing event registration
- View participant counts for events

### Admin
- Secure admin login
- Add new events
- Edit existing events
- Delete events and their registrations
- View event details and registered students
- View the total student count

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (JWT)
- **Configuration:** dotenv
- **Security/Integration:** CORS
- **Hosting:** Render

**Language composition:** JavaScript 81.6%, HTML 10.6%, CSS 7.8%

## 📁 Project Structure

```text
Event-Registration-Portal/
├── backend/
│   ├── Models/
│   ├── Routes/
│   ├── middleware/
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── admin.html
│   ├── admin_dashboard.html
│   ├── Dashboard.html
│   ├── login.html
│   ├── register.html
│   ├── script.js
│   └── style.css
└── README.md
```

## 🚀 Local Setup

### Prerequisites

- Node.js (18 or later recommended)
- npm
- MongoDB running locally or MongoDB Atlas

### 1. Clone the repository

```bash
git clone https://github.com/sindhujanaragam/Event-Registration-Portal.git
cd Event-Registration-Portal
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `backend` directory:

```env
MONGO_URI=mongodb://127.0.0.1:27017/eventPortal
PORT=5000
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_USERNAME=admin
ADMIN_PASSWORD=replace-with-a-secure-password
CORS_ORIGIN=http://localhost:5000
```

- `MONGO_URI` is the MongoDB connection string.
- `JWT_SECRET` signs student and admin authentication tokens.
- `ADMIN_USERNAME` and `ADMIN_PASSWORD` are required to log in as admin.
- `CORS_ORIGIN` is optional. Omit it when the frontend is served by the backend.

### 4. Start the application

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

Open `http://localhost:5000` in your browser.

## 🔐 API Overview

### Student routes

- `POST /api/students/login` – log in a student
- `GET /api/students/events` – list events
- `POST /api/students/register` – register for an event
- `DELETE /api/students/register/:eventId` – cancel a registration

### Admin routes

- `POST /api/admin/login` – log in an administrator
- `POST /api/admin/addEvent` – create an event
- `GET /api/admin/events` – list events
- `PUT /api/admin/updateEvent/:id` – update an event
- `DELETE /api/admin/deleteEvent/:id` – delete an event
- `GET /api/admin/studentsCount` – get the total student count

Protected routes require a bearer token in the `Authorization` header.

## 🧪 Scripts

Run these commands from the `backend` directory:

```bash
npm start       # Start the server
npm run dev     # Start with Node watch mode
```

## ☁️ Deployment

The backend Express server serves the frontend and REST API from one application. Deploy the repository on Render and configure `MONGO_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` as environment variables.

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a pull request.

## 📄 License

This project currently does not declare a license.