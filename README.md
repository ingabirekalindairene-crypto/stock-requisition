# StockReq – Internal Stock Requisition Management System

A full-stack web application for managing internal stock requests within a company. Built with **React JS** (frontend) and **Node.js / Express** (backend), with **MySQL** as the database.

---

## 👥 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access: manage users, view all requests, update statuses, view reports |
| **Accountant** | View/approve requests, record payments, upload receipts, view reports |
| **Employee** | Submit requests, track own request status, receive notifications |

---

## ✅ Features Implemented

- ✅ User registration, login, JWT authentication
- ✅ Role-based access control (Admin / Accountant / Employee)
- ✅ Submit stock requests (item, quantity, description, priority, department, estimated cost)
- ✅ Full 5-step request workflow: **Pending → Approved → Purchased → Paid → Completed**
- ✅ Request rejection with reason
- ✅ Accountant payment recording with receipt upload (PDF/image)
- ✅ Receipt download
- ✅ Real-time notifications via Socket.IO
- ✅ Full notifications page (mark read, delete)
- ✅ Reports with charts (by status, priority, department)
- ✅ Admin user management (create, edit, activate/deactivate, delete)
- ✅ Search and filtering (status, department, priority, date range, keyword)
- ✅ Paginated tables throughout
- ✅ Responsive interface

---

## 🚀 Setup Instructions

### Prerequisites

- **Node.js** v16+ ([https://nodejs.org](https://nodejs.org))
- **MySQL** 8+ ([https://dev.mysql.com/downloads/](https://dev.mysql.com/downloads/))
- **Git** ([https://git-scm.com](https://git-scm.com))

---

### 1. Clone / Setup the Project

```bash
# If using git
git clone <your-repo-url>
cd stock-requisition

# OR just navigate to the extracted project folder
cd stock-requisition
```

---

### 2. Create the MySQL Database

Open MySQL and run:

```sql
CREATE DATABASE stock_requisition;
```

---

### 3. Backend Setup

```bash
cd backend
npm install
```

Create your `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=stock_requisition
JWT_SECRET=some_long_random_secret_string_here
JWT_EXPIRE=7d
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880
```

Start the backend:

```bash
npm run dev
```

On first start, the server will:
- Auto-create all database tables
- Seed a default admin account: `admin@company.com` / `Admin@123`

You should see:
```
✅ Database connected
✅ Database synced
✅ Default admin created: admin@company.com / Admin@123
🚀 Server running on port 5000
📡 Socket.IO ready
```

---

### 4. Frontend Setup

Open a **new terminal**:

```bash
cd frontend
npm install
```

Create your `.env` file:

```bash
cp .env.example .env
```

The default `.env` contents work for local development:
```
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

The app will open at **http://localhost:3000**

---

## 🔑 Default Login

| Email | Password | Role |
|-------|----------|------|
| admin@company.com | Admin@123 | Admin |

After logging in as admin, you can create additional users with Accountant or Employee roles from the **User Management** page.

---

## 📁 Project Structure

```
stock-requisition/
├── backend/
│   ├── config/
│   │   └── database.js          # Sequelize DB connection
│   ├── controllers/
│   │   ├── authController.js    # Login, register, me
│   │   ├── userController.js    # CRUD users, stats
│   │   ├── requestController.js # Full request workflow
│   │   ├── paymentController.js # Payments + receipt upload
│   │   └── notificationController.js
│   ├── middleware/
│   │   ├── auth.js              # JWT protect + role authorize
│   │   ├── upload.js            # Multer file upload
│   │   └── notifications.js     # Socket.IO notification helper
│   ├── models/
│   │   ├── User.js
│   │   ├── Request.js
│   │   ├── Payment.js
│   │   ├── Notification.js
│   │   └── index.js             # Associations
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── requests.js
│   │   ├── payments.js
│   │   └── notifications.js
│   ├── uploads/                 # Uploaded receipt files
│   ├── .env.example
│   ├── package.json
│   └── server.js                # Entry point
│
└── frontend/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   └── dashboard/
    │   │       ├── Layout.js    # Main page wrapper
    │   │       ├── Sidebar.js   # Navigation sidebar
    │   │       └── Topbar.js    # Header with notifications
    │   ├── context/
    │   │   ├── AuthContext.js   # Auth state + login/logout
    │   │   └── SocketContext.js # Real-time notifications
    │   ├── pages/
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── Dashboard.js     # Role-aware dashboard + charts
    │   │   ├── Requests.js      # Filterable requests list
    │   │   ├── NewRequest.js    # Submit new request form
    │   │   ├── RequestDetail.js # Full detail + workflow + payment
    │   │   ├── Payments.js      # Payments list with receipts
    │   │   ├── Reports.js       # Charts + analytics
    │   │   ├── Users.js         # Admin user management
    │   │   └── Notifications.js # Full notifications page
    │   ├── utils/
    │   │   └── api.js           # Axios instance with JWT
    │   ├── App.js               # Routes + guards
    │   ├── index.js
    │   └── index.css            # Full global styles
    ├── .env.example
    └── package.json
```

---

## 🔌 API Endpoints

### Auth
| Method | Route | Access |
|--------|-------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Private |
| PUT | `/api/auth/change-password` | Private |

### Requests
| Method | Route | Access |
|--------|-------|--------|
| GET | `/api/requests` | All (employees see own) |
| POST | `/api/requests` | Employee, Admin |
| GET | `/api/requests/:id` | All (employees own only) |
| PUT | `/api/requests/:id` | Owner / Admin |
| PUT | `/api/requests/:id/status` | Accountant, Admin |
| DELETE | `/api/requests/:id` | Owner (pending) / Admin |
| GET | `/api/requests/reports` | Accountant, Admin |

### Payments
| Method | Route | Access |
|--------|-------|--------|
| GET | `/api/payments` | Accountant, Admin |
| POST | `/api/payments` | Accountant, Admin |
| GET | `/api/payments/:id` | All |
| GET | `/api/payments/:id/receipt` | All |

### Users
| Method | Route | Access |
|--------|-------|--------|
| GET | `/api/users` | Admin |
| POST | `/api/users` | Admin |
| GET | `/api/users/stats` | Admin |
| GET | `/api/users/:id` | Admin |
| PUT | `/api/users/:id` | Admin / Self |
| PUT | `/api/users/:id/toggle-status` | Admin |
| DELETE | `/api/users/:id` | Admin |

### Notifications
| Method | Route | Access |
|--------|-------|--------|
| GET | `/api/notifications` | Private |
| PUT | `/api/notifications/read-all` | Private |
| PUT | `/api/notifications/:id/read` | Private |
| DELETE | `/api/notifications/:id` | Private |

---

## 🔄 Request Workflow

```
[Employee submits] → PENDING
                        ↓
              [Accountant/Admin reviews]
               ↙              ↘
          APPROVED           REJECTED
              ↓
     [Accountant marks purchased]
              ↓
          PURCHASED
              ↓
     [Accountant records payment + receipt]
              ↓
            PAID
              ↓
     [Accountant/Admin marks complete]
              ↓
          COMPLETED
```

---

## 🐙 GitHub Setup

```bash
cd stock-requisition
git init
git add .
git commit -m "Initial commit: Stock Requisition Management System"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/stock-requisition.git
git push -u origin main

# Create dev branch
git checkout -b dev
git push -u origin dev
```

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React JS 18, React Router v6, Recharts, Socket.io-client |
| Backend | Node.js, Express.js |
| Database | MySQL + Sequelize ORM |
| Auth | JWT (JSON Web Tokens) + bcryptjs |
| Real-time | Socket.IO |
| File uploads | Multer |
| Styling | Custom CSS (no external UI library) |

---

## 📝 Notes

- Uploaded receipts are stored in `backend/uploads/` — do NOT commit this folder to git
- For production, configure a proper `JWT_SECRET` and use environment variables
- The database auto-syncs on startup with `{ alter: true }` — safe for development
- For production use `sequelize.sync()` without options and run proper migrations
