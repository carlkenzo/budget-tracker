# Budget Tracker - Project Overview

## 📋 Project Description

**Budget Tracker** is a comprehensive web-based payment management system designed specifically for the **Bachelor of Science in Information Technology (BSIT)** department at **St. Anne College of Lucena, Inc.** The system streamlines the process of tracking student payments, managing payment events, and generating financial reports.

---

## 🎯 Purpose

The system addresses the need for an efficient, digital solution to:
- Track student fee payments across multiple payment events
- Manage bulk payments for entire year levels or specific student groups
- Maintain accurate financial records with full transaction history
- Generate exportable reports for administrative purposes
- Provide real-time visibility into payment statuses and collection progress

---

## 👥 Target Users

| User Role | Responsibilities |
|-----------|------------------|
| **Administrators** | Create payment events, manage students, view reports |
| **Staff/Treasurers** | Record payments, update payment statuses, export data |
| **Department Officers** | Monitor collection progress, track pending payments |

---

## ✨ Key Features

### 1. Dashboard
- Real-time statistics (total students, total payments collected)
- Recent payment activity feed
- Quick overview of financial status
- Auto-refresh on tab visibility

### 2. Student Management
- Complete student registry with year level classification
- Student ID, name, and contact information
- Filter and search capabilities
- Bulk student import support

### 3. Payment Events
- Create payment events for fees, memberships, or special collections
- Target specific year levels (1st Year, 2nd Year, 3rd Year, 4th Year)
- Or target specific individual students
- Set due dates and amounts
- Track collection progress per event

### 4. Payment Processing
- **Individual Payments**: Record payments one student at a time
- **Bulk Payments**: Update multiple student payments simultaneously
- Multiple payment methods supported:
  - Cash
  - Check
  - Bank Transfer
  - Online Payment
  - Credit/Debit Card
- Reference number and remarks tracking
- Zero-amount transactions for waivers/scholarships

### 5. Transaction History
- Complete audit trail of all payment transactions
- Track who recorded each payment
- View payment dates, methods, and amounts
- Running totals and balance calculations

### 6. Export & Reporting
- Export payment records to CSV format
- Filter exports by payment status
- Generate reports for specific payment events
- Download-ready file generation

### 7. Security & Authentication
- JWT-based authentication
- Protected routes and API endpoints
- User session management
- Secure logout functionality

---

## 🛠️ Technology Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Python 3.x** | Programming language |
| **Django 4.x** | Web framework |
| **Django REST Framework** | API development |
| **MySQL** | Database |
| **Simple JWT** | Authentication |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI library |
| **Vite** | Build tool |
| **Tailwind CSS** | Styling |
| **Axios** | HTTP client |
| **React Router** | Navigation |

---

## 📊 Data Model Overview

```
┌─────────────────┐     ┌──────────────────┐
│    Student      │     │  PaymentEvent    │
├─────────────────┤     ├──────────────────┤
│ student_id      │     │ event_name       │
│ full_name       │     │ amount           │
│ year_level      │     │ academic_year    │
│ email           │     │ due_date         │
└────────┬────────┘     │ application_mode │
         │              └────────┬─────────┘
         │                       │
         │    ┌──────────────────┴──────────────────┐
         │    │                                     │
         ▼    ▼                                     ▼
┌─────────────────────────┐          ┌─────────────────────────┐
│  PaymentEventRecord     │          │       Payment           │
├─────────────────────────┤          ├─────────────────────────┤
│ student (FK)            │◄────────►│ student (FK)            │
│ payment_event (FK)      │          │ payment_event (FK)      │
│ amount                  │          │ total_amount_due        │
│ amount_paid             │          │ amount_paid             │
│ remaining_balance       │          │ remaining_balance       │
│ status                  │          │ status                  │
└─────────────────────────┘          └───────────┬─────────────┘
                                                 │
                                                 ▼
                                    ┌─────────────────────────┐
                                    │  PaymentTransaction     │
                                    ├─────────────────────────┤
                                    │ payment (FK)            │
                                    │ amount_paid             │
                                    │ payment_date            │
                                    │ payment_method          │
                                    │ reference_number        │
                                    │ remarks                 │
                                    │ created_by (FK)         │
                                    └─────────────────────────┘
```

---

## 🔄 Workflow

### Creating a Payment Event
1. Admin creates a new payment event (e.g., "BSIT Membership Fee")
2. Selects target: all 4th Year students OR specific students
3. Sets amount and due date
4. System automatically creates payment records for each target student

### Recording Payments
1. Staff opens the payment event details
2. Selects student(s) to update
3. Enters payment amount, date, and method
4. System creates transaction record and updates balances
5. Status automatically updates (Pending → Partially Paid → Completed)

### Generating Reports
1. Navigate to payment event
2. Click "Export CSV"
3. Download file with all student payment records
4. Use for reporting or record-keeping

---

## 🎨 User Interface

The application features a modern, responsive design with:
- **BSIT Department Branding** - Official logo and colors
- **Clean Dashboard** - At-a-glance financial overview
- **Intuitive Navigation** - Easy access to all features
- **Mobile-Responsive** - Works on tablets and phones
- **Toast Notifications** - Real-time feedback on actions
- **Loading States** - Clear indicators during operations
- **Error Handling** - User-friendly error messages

---

## 📈 Benefits

| Benefit | Description |
|---------|-------------|
| **Efficiency** | Reduces manual tracking and paperwork |
| **Accuracy** | Eliminates calculation errors |
| **Transparency** | Full audit trail of all transactions |
| **Accessibility** | Access from any device with internet |
| **Reporting** | Easy export for administrative needs |
| **Scalability** | Handles multiple payment events simultaneously |

---

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- Node.js 16+
- MySQL 8.0+

### Installation

**Backend Setup:**
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

**Frontend Setup:**
```bash
cd frontend
npm install
npm run dev
```

### Default Access
- **URL**: http://localhost:5173
- **API**: http://localhost:8000/api

---

## 📝 Version Information

- **Version**: 1.0.0
- **Last Updated**: November 2025
- **Developed For**: BSIT Department, St. Anne College of Lucena, Inc.

---

## 📞 Support

For technical support or feature requests, please contact the IT department or the system administrator.

---

*Budget Tracker - Simplifying Payment Management for Educational Institutions*
