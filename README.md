# HOA Platform

A comprehensive platform for Homeowners Associations (HOA) and other associations to manage members, bills, requests, and provide transparency to members.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens (15-minute expiry with refresh mechanism)

## Project Structure

```
hoa-platform/
├── frontend/          # React + TypeScript + Vite frontend
├── backend/          # Node.js + Express backend
└── shared/           # Shared types and utilities
```

## Features

### Admin Backoffice

- **Role-based Access Control**:
  - SuperAdmin: Full access, can create users, filter by any neighborhood
  - Administrator: Can create neighborhoods, filter by created neighborhoods
  - HOA President: Can create one neighborhood, no selector (auto-filtered)

- **Modules**:
  - Users Management (SuperAdmin only)
  - Neighborhoods Management
  - Neighbors Management
  - Rules Management
  - Bulletin Board
  - Requests Management
  - Bills Management (with payment tracking)
  - Contractors Management

### Neighbor Portal

- **Modules**:
  - Bulletin Board (infinite scroll)
  - Requests (create, edit, delete pending requests)
  - Bills (view by month, upload payment evidence)
  - Contractors (view sanctioned contractors)

## Setup Instructions

### Prerequisites

- Node.js (v20+ recommended)
- PostgreSQL database
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Update the `.env` file with your database credentials and other settings:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/hoa_platform?schema=public"
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

5. Run Prisma migrations:
```bash
npx prisma migrate dev
```

6. Generate Prisma Client:
```bash
npx prisma generate
```

7. Seed the database with a default admin user:
```bash
npm run seed
```

This will create a default SUPERADMIN user:
- **Email**: `admin@hoa-platform.com`
- **Username**: `admin`
- **Password**: `admin123` (or the value of `DEFAULT_ADMIN_PASSWORD` env variable)

⚠️ **Important**: Change the default password after first login!

8. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:3005`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (optional, defaults are set):
```env
VITE_API_URL=http://localhost:3005/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Authentication

The platform uses JWT tokens with the following characteristics:

- **Access Token**: 15-minute expiry
- **Refresh Token**: 7-day expiry
- **Auto-refresh**: Tokens are automatically refreshed via axios interceptors
- **Auto-logout**: Users are logged out on 401/403 responses

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - Logout

### Admin Endpoints
- `GET /api/users` - Get all users (SuperAdmin only)
- `POST /api/users` - Create user (SuperAdmin only)
- `GET /api/neighborhoods` - Get neighborhoods
- `POST /api/neighborhoods` - Create neighborhood
- `GET /api/neighbors` - Get neighbors (paginated)
- `POST /api/neighbors` - Create neighbor
- `GET /api/rules` - Get rules
- `POST /api/rules` - Create rule
- `GET /api/bulletins` - Get bulletins
- `POST /api/bulletins` - Create bulletin
- `GET /api/requests` - Get requests
- `POST /api/requests` - Create request
- `POST /api/requests/:id/respond` - Respond to request
- `GET /api/bills` - Get bills
- `POST /api/bills` - Create bill
- `GET /api/bills/:id/payments` - Get bill payments
- `PUT /api/bills/:id/payments/:paymentId` - Update payment status
- `POST /api/bills/:id/payments/:paymentId/evidence` - Upload payment evidence
- `GET /api/contractors` - Get contractors
- `POST /api/contractors` - Create contractor

## File Uploads

The platform supports file uploads for:
- Bulletin Board images
- Request photos
- Invoice PDFs/images
- Payment evidence
- Contractor images

Files are stored in the `backend/uploads/` directory and served statically.

## Email Functionality

The platform sends emails for:
- Password creation requests (when a neighbor is created)
- Bill notifications (when a new bill is created)

Configure SMTP settings in the backend `.env` file.

## Database Schema

The database includes the following main entities:
- Users (with roles)
- Neighborhoods
- Neighbors
- Rules
- Bulletins
- Requests
- Bills and BillPayments
- Contractors

See `backend/prisma/schema.prisma` for the complete schema.

## Development

### Running Both Servers

You can run both frontend and backend in separate terminals, or use a process manager like `concurrently`:

```bash
# In the root directory
npm install -g concurrently
concurrently "cd backend && npm run dev" "cd frontend && npm run dev"
```

## Production Build

### Backend
```bash
cd backend
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm run build
# Serve the dist/ directory with a web server
```

## Notes

- The platform uses soft deletes for neighborhoods and neighbors
- Bills can be associated with multiple neighborhoods
- Contractors can be associated with multiple neighborhoods
- Payment evidence can be uploaded by neighbors
- Admin users can mark payments as paid/unpaid

## License

ISC
