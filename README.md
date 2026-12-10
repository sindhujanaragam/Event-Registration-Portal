# College Event Portal (Event Sphere)

## Run
1. Start MongoDB locally.
2. `cd backend && npm install`
3. `cp .env.example .env` and set ADMIN_PASSWORD and JWT_SECRET.
4. `npm start`, then open http://localhost:5000

## API
Student (Bearer token from login):
- POST   /api/students/login            { name?, email, rollno } -> { token, student }
- GET    /api/students/events
- POST   /api/students/register         { eventId, department }
- DELETE /api/students/register/:eventId

Admin (Bearer token from admin login):
- POST   /api/admin/login               { username, password } -> { token }
- POST   /api/admin/addEvent
- GET    /api/admin/events
- PUT    /api/admin/updateEvent/:id
- DELETE /api/admin/deleteEvent/:id
- GET    /api/admin/studentsCount
