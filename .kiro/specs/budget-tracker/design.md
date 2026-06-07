# Design Document: Organizational Budget Tracker for IT Students

## Overview

The Organizational Budget Tracker is a full-stack web application built with Django REST Framework backend and React frontend. The system manages student financial records with a focus on simplicity, security, and maintainability. The architecture follows a clear separation between API layer (Django) and presentation layer (React), communicating via RESTful HTTP requests.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Frontend<br/>Vite + Tailwind CSS]
    end
    
    subgraph "API Layer"
        B[Django REST Framework<br/>Token Authentication]
        C[Django ORM]
    end
    
    subgraph "Data Layer"
        D[(MySQL Database<br/>XAMPP)]
    end
    
    A -->|HTTP/REST API| B
    B -->|ORM Queries| C
    C -->|SQL| D
```

### Technology Stack

**Backend:**
- Django 5.0+ (Python web framework)
- Django REST Framework 3.14+ (API toolkit)
- mysqlclient 2.2+ (MySQL database adapter)
- djangorestframework-simplejwt 5.3+ (JWT authentication)
- django-cors-headers 4.3+ (CORS handling)

**Frontend:**
- React 18+ (UI library)
- Vite 5+ (build tool and dev server)
- Tailwind CSS 3+ (utility-first CSS framework)
- React Router 6+ (client-side routing)
- Axios 1.6+ (HTTP client)

**Database:**
- MySQL 8.0+ (via XAMPP)

**Development Tools:**
- Python 3.11+
- Node.js 18+
- npm 9+

### Project Structure

```
budget-tracker/
├── backend/
│   ├── budget_tracker/          # Django project directory
│   │   ├── __init__.py
│   │   ├── settings.py          # Django settings
│   │   ├── urls.py              # Root URL configuration
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── api/                     # Main API application
│   │   ├── __init__.py
│   │   ├── models.py            # Student, Payment, Fee models
│   │   ├── serializers.py       # DRF serializers
│   │   ├── views.py             # API viewsets
│   │   ├── urls.py              # API URL routing
│   │   ├── permissions.py       # Custom permissions
│   │   └── migrations/          # Database migrations
│   ├── manage.py
│   ├── requirements.txt         # Python dependencies
│   └── .env                     # Environment variables
│
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable React components
│   │   │   ├── Layout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── StudentTable.jsx
│   │   │   ├── PaymentTable.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/               # Page components
│   │   │   ├── Dashboard.jsx
│   │   │   ├── StudentsList.jsx
│   │   │   ├── PaymentTracking.jsx
│   │   │   └── Login.jsx
│   │   ├── services/            # API service layer
│   │   │   ├── api.js           # Axios configuration
│   │   │   ├── authService.js
│   │   │   ├── studentService.js
│   │   │   ├── paymentService.js
│   │   │   └── feeService.js
│   │   ├── context/             # React context
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx              # Main app component
│   │   ├── main.jsx             # Entry point
│   │   └── index.css            # Tailwind imports
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── .env                     # Environment variables
│
└── README.md                    # Setup instructions
```

## Components and Interfaces

### Backend Components

#### 1. Django Models

**Student Model:**
```python
class Student(models.Model):
    student_id = models.CharField(max_length=20, unique=True)
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20)
    enrollment_year = models.IntegerField()
    program = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**Payment Model:**
```python
class Payment(models.Model):
    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]
    
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=50)
    status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending')
    reference_number = models.CharField(max_length=100, unique=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

**Fee Model:**
```python
class Fee(models.Model):
    FEE_TYPES = [
        ('tuition', 'Tuition'),
        ('laboratory', 'Laboratory'),
        ('miscellaneous', 'Miscellaneous'),
        ('registration', 'Registration'),
    ]
    
    fee_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    academic_year = models.CharField(max_length=20)
    fee_type = models.CharField(max_length=50, choices=FEE_TYPES)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

#### 2. DRF Serializers

Serializers handle data validation and transformation between Python objects and JSON:

- **StudentSerializer**: Validates student data, ensures email format and unique student_id
- **PaymentSerializer**: Validates payment amounts (positive values), includes nested student data
- **FeeSerializer**: Validates fee amounts and academic year format
- **UserSerializer**: For authentication responses

#### 3. API ViewSets

Using Django REST Framework's ModelViewSet for CRUD operations:

- **StudentViewSet**: Handles all student CRUD operations
- **PaymentViewSet**: Handles payment CRUD with filtering by student
- **FeeViewSet**: Handles fee structure CRUD with filtering by year
- **AuthViewSet**: Custom viewset for login/logout operations

#### 4. Authentication

Using JWT (JSON Web Tokens) with djangorestframework-simplejwt:

- Token-based authentication for stateless API
- Access tokens (short-lived, 60 minutes)
- Refresh tokens (long-lived, 7 days)
- Token blacklisting on logout

### Frontend Components

#### 1. Page Components

**Dashboard.jsx:**
- Displays summary cards: total students, total payments, pending payments
- Shows recent payment activity
- Quick statistics visualization

**StudentsList.jsx:**
- Data table with all students
- Search and filter functionality
- Add/Edit/Delete student modals
- Pagination for large datasets

**PaymentTracking.jsx:**
- Payment transactions table
- Filter by student, date range, status
- Add/Edit payment forms
- Payment status indicators

**Login.jsx:**
- Username/password form
- Form validation
- Error message display
- Redirect to dashboard on success

#### 2. Reusable Components

**Layout.jsx:**
- Common layout wrapper with navbar and sidebar
- Responsive design for mobile/desktop

**Navbar.jsx:**
- Navigation links
- User info display
- Logout button

**ProtectedRoute.jsx:**
- Route wrapper that checks authentication
- Redirects to login if not authenticated

**StudentTable.jsx:**
- Reusable table component for student data
- Sortable columns
- Action buttons (edit, delete)

**PaymentTable.jsx:**
- Reusable table for payment data
- Status badges
- Date formatting

#### 3. Service Layer

**api.js:**
```javascript
// Axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle token expiration
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

**authService.js:**
- login(username, password)
- logout()
- getCurrentUser()
- refreshToken()

**studentService.js:**
- getAllStudents()
- getStudent(id)
- createStudent(data)
- updateStudent(id, data)
- deleteStudent(id)

**paymentService.js:**
- getAllPayments()
- getPaymentsByStudent(studentId)
- createPayment(data)
- updatePayment(id, data)
- deletePayment(id)

**feeService.js:**
- getAllFees()
- getFeesByYear(year)
- createFee(data)
- updateFee(id, data)
- deleteFee(id)

#### 4. State Management

Using React Context API for authentication state:

**AuthContext:**
- Stores current user and authentication status
- Provides login/logout functions
- Persists auth state across page refreshes

## Data Models

### Entity Relationship Diagram

```mermaid
erDiagram
    STUDENT ||--o{ PAYMENT : makes
    
    STUDENT {
        int id PK
        string student_id UK
        string full_name
        string email UK
        string phone_number
        int enrollment_year
        string program
        datetime created_at
        datetime updated_at
    }
    
    PAYMENT {
        int id PK
        int student_id FK
        decimal amount
        date payment_date
        string payment_method
        string status
        string reference_number UK
        text notes
        datetime created_at
        datetime updated_at
    }
    
    FEE {
        int id PK
        string fee_name
        decimal amount
        string academic_year
        string fee_type
        text description
        datetime created_at
        datetime updated_at
    }
```

### Database Indexes

For optimal query performance:

- **Student**: Index on `student_id`, `email`, `enrollment_year`
- **Payment**: Index on `student_id`, `payment_date`, `status`, `reference_number`
- **Fee**: Index on `academic_year`, `fee_type`

### Data Validation Rules

**Student:**
- student_id: Required, unique, max 20 characters
- full_name: Required, max 200 characters
- email: Required, unique, valid email format
- phone_number: Required, max 20 characters, numeric
- enrollment_year: Required, integer, between 2000-2100
- program: Required, max 100 characters

**Payment:**
- student: Required, must reference existing student
- amount: Required, positive decimal, max 10 digits
- payment_date: Required, valid date format
- payment_method: Required, max 50 characters
- status: Required, one of: pending, completed, failed, refunded
- reference_number: Required, unique, max 100 characters

**Fee:**
- fee_name: Required, max 200 characters
- amount: Required, positive decimal, max 10 digits
- academic_year: Required, format: "YYYY-YYYY" (e.g., "2024-2025")
- fee_type: Required, one of: tuition, laboratory, miscellaneous, registration
- description: Optional, text field

## API Endpoints

### Authentication Endpoints

```
POST   /api/auth/login/          # Login and get tokens
POST   /api/auth/logout/         # Logout and blacklist token
POST   /api/auth/refresh/        # Refresh access token
GET    /api/auth/user/           # Get current user info
```

### Student Endpoints

```
GET    /api/students/            # List all students
POST   /api/students/            # Create new student
GET    /api/students/{id}/       # Get student details
PUT    /api/students/{id}/       # Update student
PATCH  /api/students/{id}/       # Partial update student
DELETE /api/students/{id}/       # Delete student
```

### Payment Endpoints

```
GET    /api/payments/            # List all payments
POST   /api/payments/            # Create new payment
GET    /api/payments/{id}/       # Get payment details
PUT    /api/payments/{id}/       # Update payment
PATCH  /api/payments/{id}/       # Partial update payment
DELETE /api/payments/{id}/       # Delete payment
GET    /api/payments/?student={id}  # Filter by student
GET    /api/payments/?status={status}  # Filter by status
```

### Fee Endpoints

```
GET    /api/fees/                # List all fees
POST   /api/fees/                # Create new fee
GET    /api/fees/{id}/           # Get fee details
PUT    /api/fees/{id}/           # Update fee
PATCH  /api/fees/{id}/           # Partial update fee
DELETE /api/fees/{id}/           # Delete fee
GET    /api/fees/?year={year}    # Filter by academic year
```

### Request/Response Examples

**Login Request:**
```json
POST /api/auth/login/
{
  "username": "admin",
  "password": "securepassword"
}
```

**Login Response:**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com"
  }
}
```

**Create Student Request:**
```json
POST /api/students/
{
  "student_id": "2024-001",
  "full_name": "John Doe",
  "email": "john.doe@example.com",
  "phone_number": "09123456789",
  "enrollment_year": 2024,
  "program": "Bachelor of Science in Information Technology"
}
```

**Create Payment Request:**
```json
POST /api/payments/
{
  "student": 1,
  "amount": "15000.00",
  "payment_date": "2024-01-15",
  "payment_method": "Bank Transfer",
  "status": "completed",
  "reference_number": "PAY-2024-001",
  "notes": "First semester tuition payment"
}
```

## Error Handling

### Backend Error Responses

**Validation Error (400):**
```json
{
  "field_name": ["Error message"],
  "email": ["This field must be unique."]
}
```

**Authentication Error (401):**
```json
{
  "detail": "Authentication credentials were not provided."
}
```

**Permission Error (403):**
```json
{
  "detail": "You do not have permission to perform this action."
}
```

**Not Found Error (404):**
```json
{
  "detail": "Not found."
}
```

**Server Error (500):**
```json
{
  "detail": "Internal server error."
}
```

### Frontend Error Handling

- Display toast notifications for API errors
- Show inline validation errors on forms
- Graceful fallback for network failures
- Retry mechanism for failed requests
- User-friendly error messages (avoid technical jargon)

## Security Considerations

### Backend Security

1. **Authentication**: JWT tokens with expiration
2. **Password Hashing**: Django's PBKDF2 algorithm
3. **CORS Configuration**: Whitelist frontend origin only
4. **SQL Injection Prevention**: Django ORM parameterized queries
5. **CSRF Protection**: Disabled for API (using token auth)
6. **Input Validation**: DRF serializers validate all inputs
7. **HTTPS**: Enforce in production (not in development)

### Frontend Security

1. **Token Storage**: localStorage (consider httpOnly cookies for production)
2. **XSS Prevention**: React's automatic escaping
3. **Input Sanitization**: Validate before sending to API
4. **Secure Routes**: ProtectedRoute wrapper for authenticated pages
5. **Environment Variables**: Never commit .env files

## Environment Configuration

### Backend (.env)

```env
# Django Settings
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database Configuration
DB_NAME=budget_tracker_db
DB_USER=root
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=3306

# CORS Settings
CORS_ALLOWED_ORIGINS=http://localhost:5173

# JWT Settings
JWT_ACCESS_TOKEN_LIFETIME=60
JWT_REFRESH_TOKEN_LIFETIME=10080
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:8000/api
```

## Testing Strategy

### Backend Testing

**Unit Tests:**
- Model validation tests
- Serializer validation tests
- Custom method tests

**Integration Tests:**
- API endpoint tests
- Authentication flow tests
- Database transaction tests

**Test Tools:**
- Django TestCase
- DRF APITestCase
- Factory Boy for test data

**Coverage Goals:**
- Minimum 80% code coverage
- 100% coverage for critical paths (auth, payments)

### Frontend Testing

**Component Tests:**
- Render tests for all components
- User interaction tests
- Form validation tests

**Integration Tests:**
- API service tests (mocked)
- Route navigation tests
- Authentication flow tests

**Test Tools:**
- Vitest (test runner)
- React Testing Library
- MSW (Mock Service Worker) for API mocking

**Coverage Goals:**
- Minimum 70% code coverage
- Focus on critical user flows

### Manual Testing Checklist

- [ ] Admin can login with valid credentials
- [ ] Admin cannot access pages without authentication
- [ ] Admin can create, view, update, delete students
- [ ] Admin can create, view, update, delete payments
- [ ] Admin can create, view, update, delete fees
- [ ] Form validation works correctly
- [ ] Error messages display properly
- [ ] Dashboard shows correct statistics
- [ ] Tables support pagination and search
- [ ] Responsive design works on mobile devices

## Deployment Considerations

### Development Setup

1. Install XAMPP and start MySQL
2. Create database: `budget_tracker_db`
3. Install Python dependencies: `pip install -r requirements.txt`
4. Run migrations: `python manage.py migrate`
5. Create superuser: `python manage.py createsuperuser`
6. Start Django server: `python manage.py runserver`
7. Install Node dependencies: `npm install`
8. Start Vite dev server: `npm run dev`

### Production Recommendations

**Backend:**
- Use production-grade WSGI server (Gunicorn, uWSGI)
- Enable HTTPS with SSL certificates
- Use environment-specific settings files
- Set DEBUG=False
- Use strong SECRET_KEY
- Configure proper logging
- Set up database backups

**Frontend:**
- Build optimized production bundle: `npm run build`
- Serve static files through CDN or Nginx
- Enable gzip compression
- Configure proper caching headers
- Use environment-specific API URLs

**Database:**
- Move from XAMPP to dedicated MySQL server
- Configure proper user permissions (not root)
- Enable SSL connections
- Set up automated backups
- Optimize indexes for production data volume

## Performance Optimization

### Backend Optimization

- Use `select_related()` and `prefetch_related()` for foreign key queries
- Implement pagination for list endpoints (default: 20 items per page)
- Add database indexes on frequently queried fields
- Use Django's caching framework for expensive queries
- Optimize serializer fields (only include necessary data)

### Frontend Optimization

- Lazy load routes with React.lazy()
- Implement virtual scrolling for large tables
- Debounce search inputs
- Cache API responses where appropriate
- Optimize bundle size with code splitting
- Use React.memo for expensive components

## Future Enhancements

Potential features for future iterations:

1. **Reporting Module**: Generate PDF reports for payments and fees
2. **Email Notifications**: Send payment reminders to students
3. **Bulk Operations**: Import/export students via CSV
4. **Payment Plans**: Support installment payment tracking
5. **Dashboard Analytics**: Charts and graphs for financial trends
6. **Role-Based Access**: Different permission levels (admin, staff, viewer)
7. **Audit Logging**: Track all data modifications
8. **Mobile App**: Native mobile application
9. **Receipt Generation**: Automatic receipt creation for payments
10. **Multi-Year Comparison**: Compare financial data across years
