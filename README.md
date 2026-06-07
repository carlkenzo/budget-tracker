# Budget Tracker Application

A full-stack budget tracking application built with Django REST Framework and React.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Python 3.11+**: [Download Python](https://www.python.org/downloads/)
- **Node.js 18+**: [Download Node.js](https://nodejs.org/)
- **XAMPP**: [Download XAMPP](https://www.apachefriends.org/) (for MySQL database)

## Installation

### 1. Install Python

**Windows:**
```bash
# Download from https://www.python.org/downloads/
# During installation, check "Add Python to PATH"
python --version
```

**macOS:**
```bash
brew install python@3.11
python3 --version
```

**Linux:**
```bash
sudo apt update
sudo apt install python3.11 python3-pip
python3 --version
```

### 2. Install Node.js

**Windows:**
```bash
# Download from https://nodejs.org/
# Run the installer
node --version
npm --version
```

**macOS:**
```bash
brew install node
node --version
npm --version
```

**Linux:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version
npm --version
```

## Database Setup (XAMPP MySQL)

### 1. Install and Start XAMPP

1. Download and install XAMPP from [https://www.apachefriends.org/](https://www.apachefriends.org/)
2. Open XAMPP Control Panel
3. Start the **Apache** and **MySQL** modules

### 2. Create Database

1. Open your browser and go to [http://localhost/phpmyadmin](http://localhost/phpmyadmin)
2. Click on "New" in the left sidebar
3. Enter database name: `budget_tracker_db`
4. Select collation: `utf8mb4_general_ci`
5. Click "Create"

### 3. Configure Database User (Optional)

By default, XAMPP MySQL uses:
- **Username**: `root`
- **Password**: (empty)
- **Host**: `localhost`
- **Port**: `3306`

If you want to create a dedicated user:
1. Go to phpMyAdmin
2. Click on "User accounts" tab
3. Click "Add user account"
4. Fill in the details and grant privileges to `budget_tracker_db`

## Backend Setup

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Create Virtual Environment

**Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` file with your database credentials:
```
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=budget_tracker_db
DB_USER=root
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=3306

CORS_ALLOWED_ORIGINS=http://localhost:5173

JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=10080
```

### 5. Run Database Migrations

```bash
python manage.py makemigrations
python manage.py migrate
```

### 6. Create Superuser (Optional)

```bash
python manage.py createsuperuser
```

### 7. Start Development Server

```bash
python manage.py runserver
```

The backend API will be available at [http://localhost:8000](http://localhost:8000)

## Frontend Setup

### 1. Navigate to Frontend Directory

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` file if needed:
```
VITE_API_URL=http://localhost:8000/api
```

### 4. Start Development Server

```bash
npm run dev
```

The frontend application will be available at [http://localhost:5173](http://localhost:5173)

## Running the Application

### Start Backend
```bash
cd backend
venv\Scripts\activate  # Windows
source venv/bin/activate  # macOS/Linux
python manage.py runserver
```

### Start Frontend
```bash
cd frontend
npm run dev
```

## Project Structure

```
budget-tracker/
├── backend/
│   ├── budget_tracker/      # Django project settings
│   ├── manage.py            # Django management script
│   ├── requirements.txt     # Python dependencies
│   ├── .env.example         # Environment variables template
│   └── .env                 # Your environment variables (not in git)
├── frontend/
│   ├── src/                 # React source code
│   ├── public/              # Static assets
│   ├── package.json         # Node dependencies
│   ├── .env.example         # Environment variables template
│   └── .env                 # Your environment variables (not in git)
└── README.md               # This file
```

## Troubleshooting

### MySQL Connection Issues

If you get a MySQL connection error:
1. Ensure XAMPP MySQL is running
2. Check your database credentials in `backend/.env`
3. Verify the database `budget_tracker_db` exists in phpMyAdmin

### Port Already in Use

If port 8000 or 5173 is already in use:

**Backend:**
```bash
python manage.py runserver 8001
```

**Frontend:**
Update `vite.config.js` to use a different port or kill the process using the port.

### Python Package Installation Errors

If you encounter errors installing `mysqlclient`:

**Windows:**
```bash
pip install wheel
pip install mysqlclient
```

**macOS:**
```bash
brew install mysql
pip install mysqlclient
```

**Linux:**
```bash
sudo apt-get install python3-dev default-libmysqlclient-dev build-essential
pip install mysqlclient
```

## API Documentation

Comprehensive API documentation is available in the backend directory:

- **[API Documentation](backend/API_DOCUMENTATION.md)**: Complete API reference with examples
- **[URL Routing Reference](backend/URL_ROUTING_REFERENCE.md)**: Quick reference for all URL patterns

### API Endpoints Overview

The application provides the following main API endpoints:

- **Authentication**: `/api/auth/login/`, `/api/auth/logout/`, `/api/auth/user/`
- **Students**: `/api/students/`
- **Payments**: `/api/payments/`
- **Payment Events**: `/api/payment-events/`
- **Payment Event Records**: `/api/payment-event-records/`
- **Payment Transactions**: `/api/payment-transactions/`

For detailed information about request/response formats, authentication, and examples, see the [API Documentation](backend/API_DOCUMENTATION.md).

## Additional Commands

### Backend

```bash
# Create new Django app
python manage.py startapp app_name

# Make migrations
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run tests
python manage.py test

# Collect static files
python manage.py collectstatic

# Verify API endpoints
python verify_endpoints.py

# List all URL patterns
python list_urls.py
```

### Frontend

```bash
# Install new package
npm install package-name

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

## License

This project is for educational purposes.
