# Design Document

## Overview

The Payment Transactions feature transforms the Budget Tracker's payment system from a simple payment tracking mechanism into a comprehensive partial payment and transaction ledger system. This design extends the existing Payment and PaymentEvent models to support multiple payment installments, automatic balance calculations, and real-time status updates. The architecture maintains backward compatibility while introducing new models and relationships that enable students to pay fees in multiple smaller amounts with complete transaction history tracking.

## Architecture

### System Components

The feature extends the existing Django REST Framework architecture with new models and enhanced business logic:

1. **Data Layer**: Enhanced Payment model + new PaymentTransaction model
2. **Business Logic Layer**: Transaction processing, automatic balance calculation, status management
3. **API Layer**: New endpoints for transaction management and enhanced payment endpoints
4. **Frontend Layer**: Payment transaction UI components, transaction history views, payment modals

### Integration Points

- **PaymentEvent Model**: Payment records now require a payment event reference
- **Student Model**: Maintains existing relationship through payment records
- **Payment Model**: Enhanced with transaction tracking and balance fields
- **Authentication**: Uses existing JWT authentication system
- **Database**: Extends existing MySQL schema with new transaction table

### Key Design Principles

1. **Atomic Updates**: All transaction operations update parent payment records atomically
2. **Automatic Calculations**: Balance and status updates happen automatically via signals or service layer
3. **Data Integrity**: Foreign key constraints and database transactions ensure consistency
4. **Audit Trail**: Complete transaction history preserved for financial accountability
5. **Backward Compatibility**: Existing payment records continue to function

## Components and Interfaces

### Backend Components

#### 1. Enhanced Payment Model


**Updated Payment Model (backend/api/models.py)**

```python
class Payment(models.Model):
    """Enhanced Payment model with transaction tracking and balance management."""
    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('paid', 'Paid'),
    ]
    
    # Link to payment event (required)
    payment_event = models.ForeignKey(
        PaymentEvent, 
        on_delete=models.PROTECT,  # Prevent deletion if payments exist
        related_name='payments'
    )
    
    # Link to student
    student = models.ForeignKey(
        Student, 
        on_delete=models.CASCADE, 
        related_name='payments'
    )
    
    # Financial tracking fields
    total_amount_due = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    remaining_balance = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Status and metadata
    status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['payment_event', 'student']),
            models.Index(fields=['status']),
            models.Index(fields=['student']),
        ]
        # Ensure one payment record per student per payment event
        unique_together = [['payment_event', 'student']]
    
    def calculate_remaining_balance(self):
        """Calculate remaining balance based on total due and amount paid."""
        return self.total_amount_due - self.amount_paid
    
    def update_status(self):
        """Update payment status based on amount paid."""
        if self.amount_paid == 0:
            self.status = 'pending'
        elif self.amount_paid >= self.total_amount_due:
            self.status = 'paid'
        else:
            self.status = 'partially_paid'
    
    def save(self, *args, **kwargs):
        """Override save to auto-calculate remaining balance and update status."""
        self.remaining_balance = self.calculate_remaining_balance()
        self.update_status()
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.payment_event.event_name} - {self.student.full_name} - {self.status}"
```

**Model Changes**:
- Removed: `payment_date`, `payment_method`, `reference_number` (moved to transactions)
- Added: `payment_event` (FK), `total_amount_due`, `amount_paid`, `remaining_balance`
- Updated: `status` choices to include `partially_paid`
- Added: `unique_together` constraint for payment_event + student



#### 2. New PaymentTransaction Model

**PaymentTransaction Model (backend/api/models.py)**

```python
class PaymentTransaction(models.Model):
    """Transaction ledger for tracking individual payment installments."""
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('bank_transfer', 'Bank Transfer'),
        ('credit_card', 'Credit Card'),
        ('debit_card', 'Debit Card'),
        ('online_payment', 'Online Payment'),
        ('check', 'Check'),
    ]
    
    # Link to parent payment record
    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        related_name='transactions'
    )
    
    # Transaction details
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField()
    payment_method = models.CharField(max_length=50, choices=PAYMENT_METHOD_CHOICES)
    reference_number = models.CharField(max_length=100, unique=True, blank=True, null=True)
    remarks = models.TextField(max_length=500, blank=True)
    
    # Audit fields
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='payment_transactions')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'payment_transactions'
        ordering = ['-payment_date', '-created_at']
        indexes = [
            models.Index(fields=['payment', 'payment_date']),
            models.Index(fields=['payment_date']),
            models.Index(fields=['reference_number']),
        ]
    
    def __str__(self):
        return f"{self.payment.student.full_name} - {self.amount_paid} - {self.payment_date}"
```

**Model Relationships**:
- PaymentTransaction → Payment (many-to-one): Multiple transactions per payment
- PaymentTransaction → User (many-to-one): Tracks who recorded the transaction
- Payment → PaymentEvent (many-to-one): Links payment to fee structure
- Payment → Student (many-to-one): Links payment to student



#### 3. Database Signals for Automatic Updates

**Signal Handlers (backend/api/signals.py)**

```python
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.db.models import Sum
from .models import PaymentTransaction, Payment

@receiver(post_save, sender=PaymentTransaction)
def update_payment_on_transaction_create(sender, instance, created, **kwargs):
    """
    Automatically update parent payment record when a transaction is created or updated.
    """
    payment = instance.payment
    
    # Calculate total amount paid from all transactions
    total_paid = payment.transactions.aggregate(
        total=Sum('amount_paid')
    )['total'] or 0
    
    # Update payment record
    payment.amount_paid = total_paid
    payment.save()  # This triggers the Payment.save() which updates status and balance

@receiver(post_delete, sender=PaymentTransaction)
def update_payment_on_transaction_delete(sender, instance, **kwargs):
    """
    Automatically update parent payment record when a transaction is deleted.
    """
    payment = instance.payment
    
    # Recalculate total amount paid from remaining transactions
    total_paid = payment.transactions.aggregate(
        total=Sum('amount_paid')
    )['total'] or 0
    
    # Update payment record
    payment.amount_paid = total_paid
    payment.save()
```

**Signal Registration (backend/api/apps.py)**

```python
from django.apps import AppConfig

class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'
    
    def ready(self):
        import api.signals  # Import signals to register them
```



#### 4. Serializers

**PaymentSerializer (Enhanced)**

```python
class PaymentSerializer(serializers.ModelSerializer):
    """Enhanced serializer for Payment model with transaction support."""
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_id = serializers.CharField(source='student.student_id', read_only=True)
    student_year_level = serializers.CharField(source='student.year_level', read_only=True)
    payment_event_name = serializers.CharField(source='payment_event.event_name', read_only=True)
    payment_event_id = serializers.IntegerField(source='payment_event.id', read_only=True)
    transaction_count = serializers.SerializerMethodField()
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Payment
        fields = [
            'id', 'payment_event', 'payment_event_id', 'payment_event_name',
            'student', 'student_name', 'student_id', 'student_year_level',
            'total_amount_due', 'amount_paid', 'remaining_balance',
            'status', 'transaction_count', 'progress_percentage',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'amount_paid', 'remaining_balance', 'status',
            'created_at', 'updated_at'
        ]
    
    def get_transaction_count(self, obj):
        """Return the number of transactions for this payment."""
        return obj.transactions.count()
    
    def get_progress_percentage(self, obj):
        """Calculate payment progress as percentage."""
        if obj.total_amount_due == 0:
            return 0
        percentage = (obj.amount_paid / obj.total_amount_due) * 100
        return round(percentage, 2)
    
    def validate_payment_event(self, value):
        """Validate payment event exists."""
        if not value:
            raise serializers.ValidationError("Payment event is required.")
        return value
    
    def validate_total_amount_due(self, value):
        """Validate total amount due is positive."""
        if value <= 0:
            raise serializers.ValidationError("Total amount due must be positive.")
        if value > 9999999.99:
            raise serializers.ValidationError("Amount exceeds maximum allowed value.")
        return value
    
    def create(self, validated_data):
        """Create payment with initial values."""
        # Set initial amount_paid to 0 and calculate remaining_balance
        validated_data['amount_paid'] = 0
        validated_data['remaining_balance'] = validated_data['total_amount_due']
        validated_data['status'] = 'pending'
        return super().create(validated_data)
```



**PaymentTransactionSerializer**

```python
class PaymentTransactionSerializer(serializers.ModelSerializer):
    """Serializer for PaymentTransaction model."""
    payment_details = serializers.SerializerMethodField()
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = PaymentTransaction
        fields = [
            'id', 'payment', 'payment_details', 'amount_paid',
            'payment_date', 'payment_method', 'reference_number',
            'remarks', 'created_by', 'created_by_username',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']
    
    def get_payment_details(self, obj):
        """Return basic payment information."""
        return {
            'student_name': obj.payment.student.full_name,
            'student_id': obj.payment.student.student_id,
            'payment_event_name': obj.payment.payment_event.event_name,
            'total_amount_due': str(obj.payment.total_amount_due),
            'remaining_balance': str(obj.payment.remaining_balance)
        }
    
    def validate_amount_paid(self, value):
        """Validate transaction amount is positive and reasonable."""
        if value <= 0:
            raise serializers.ValidationError("Amount paid must be positive.")
        if value > 9999999.99:
            raise serializers.ValidationError("Amount exceeds maximum allowed value.")
        return value
    
    def validate_payment_date(self, value):
        """Validate payment date is not too far in future or past."""
        from datetime import datetime, timedelta
        current_date = datetime.now().date()
        
        if value > current_date + timedelta(days=30):
            raise serializers.ValidationError(
                "Payment date cannot be more than 30 days in the future."
            )
        
        if value < current_date - timedelta(days=3650):  # 10 years
            raise serializers.ValidationError(
                "Payment date cannot be more than 10 years in the past."
            )
        
        return value
    
    def validate(self, data):
        """Validate transaction doesn't exceed remaining balance excessively."""
        payment = data.get('payment')
        amount_paid = data.get('amount_paid')
        
        if payment and amount_paid:
            # Allow small overpayment (e.g., 1% tolerance for rounding)
            tolerance = payment.total_amount_due * 0.01
            max_allowed = payment.remaining_balance + tolerance
            
            if amount_paid > max_allowed:
                raise serializers.ValidationError({
                    'amount_paid': f"Amount paid ({amount_paid}) exceeds remaining balance "
                                  f"({payment.remaining_balance}). Maximum allowed: {max_allowed:.2f}"
                })
        
        return data
```



#### 5. ViewSets and API Endpoints

**Enhanced PaymentViewSet**

```python
class PaymentViewSet(viewsets.ModelViewSet):
    """Enhanced ViewSet for Payment model with transaction support."""
    queryset = Payment.objects.select_related(
        'student', 'payment_event'
    ).prefetch_related('transactions').all()
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['payment_event', 'student', 'status', 'student__year_level']
    search_fields = ['student__full_name', 'student__student_id', 'payment_event__event_name']
    ordering_fields = ['created_at', 'total_amount_due', 'amount_paid', 'remaining_balance']
    ordering = ['-created_at']
    
    @action(detail=True, methods=['get'])
    def transactions(self, request, pk=None):
        """
        Get all transactions for a specific payment.
        GET /api/payments/{id}/transactions/
        """
        payment = self.get_object()
        transactions = payment.transactions.all()
        serializer = PaymentTransactionSerializer(transactions, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """
        Get payment summary with transaction statistics.
        GET /api/payments/{id}/summary/
        """
        payment = self.get_object()
        transactions = payment.transactions.all()
        
        summary = {
            'payment_id': payment.id,
            'student_name': payment.student.full_name,
            'payment_event_name': payment.payment_event.event_name,
            'total_amount_due': str(payment.total_amount_due),
            'amount_paid': str(payment.amount_paid),
            'remaining_balance': str(payment.remaining_balance),
            'status': payment.status,
            'progress_percentage': (payment.amount_paid / payment.total_amount_due * 100) if payment.total_amount_due > 0 else 0,
            'transaction_count': transactions.count(),
            'transactions': PaymentTransactionSerializer(transactions, many=True).data
        }
        
        return Response(summary)
```



**PaymentTransactionViewSet**

```python
class PaymentTransactionViewSet(viewsets.ModelViewSet):
    """ViewSet for PaymentTransaction model."""
    queryset = PaymentTransaction.objects.select_related(
        'payment__student', 'payment__payment_event', 'created_by'
    ).all()
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['payment', 'payment_method', 'payment__student']
    search_fields = ['reference_number', 'remarks', 'payment__student__full_name']
    ordering_fields = ['payment_date', 'amount_paid', 'created_at']
    ordering = ['-payment_date', '-created_at']
    
    def perform_create(self, serializer):
        """Set created_by to current user when creating transaction."""
        serializer.save(created_by=self.request.user)
    
    def perform_update(self, serializer):
        """Update transaction and trigger payment recalculation."""
        serializer.save()
        # Signal will automatically update parent payment
    
    def perform_destroy(self, instance):
        """Delete transaction and trigger payment recalculation."""
        instance.delete()
        # Signal will automatically update parent payment
```



### Frontend Components

#### 1. PaymentList Component (Enhanced)

**Features**:
- Display payments table with payment event name column
- Show status badges (Pending, Partially Paid, Paid) with color coding
- Display progress bar for each payment
- Show total due, amount paid, and remaining balance
- Filter by payment event, student, status, year level
- Search by student name, student ID, or payment event name
- "Make Payment" button for pending/partially paid records

**Component Structure**:
```jsx
// PaymentList.jsx
const PaymentList = () => {
  const [payments, setPayments] = useState([]);
  const [filters, setFilters] = useState({
    payment_event: '',
    student: '',
    status: '',
    year_level: ''
  });
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  
  // Fetch payments with filters
  // Render table with columns:
  // - Student Name
  // - Payment Event
  // - Total Due
  // - Amount Paid
  // - Remaining Balance
  // - Status Badge
  // - Progress Bar
  // - Actions (Make Payment, View Details)
};
```

#### 2. MakePaymentModal Component

**Features**:
- Modal form for creating payment transactions
- Pre-populated remaining balance as suggested amount
- Input fields: amount, payment method, date, remarks
- Real-time validation
- Submit creates transaction and updates payment

**Component Structure**:
```jsx
// MakePaymentModal.jsx
const MakePaymentModal = ({ payment, isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    amount_paid: payment.remaining_balance,
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash',
    reference_number: '',
    remarks: ''
  });
  
  const handleSubmit = async () => {
    // POST /api/payment-transactions/
    // On success, refresh payment data and close modal
  };
  
  // Render form with validation
};
```



#### 3. PaymentDetail Component

**Features**:
- Display complete payment information
- Show payment event details
- Display student information
- Show financial summary (total due, paid, remaining)
- Large status badge and progress bar
- Transaction history section (expandable/collapsible)
- "Make Payment" button

**Component Structure**:
```jsx
// PaymentDetail.jsx
const PaymentDetail = ({ paymentId }) => {
  const [payment, setPayment] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [showTransactions, setShowTransactions] = useState(true);
  
  useEffect(() => {
    // Fetch payment details: GET /api/payments/{id}/
    // Fetch transactions: GET /api/payments/{id}/transactions/
  }, [paymentId]);
  
  // Render payment details and transaction history
};
```

#### 4. TransactionHistory Component

**Features**:
- Table of all transactions for a payment
- Columns: Date, Amount, Payment Method, Reference, Remarks, Actions
- Show cumulative amount paid after each transaction
- Edit and delete actions for each transaction
- Sort by date (most recent first)
- Empty state when no transactions exist

**Component Structure**:
```jsx
// TransactionHistory.jsx
const TransactionHistory = ({ paymentId, transactions, onUpdate }) => {
  const [editingTransaction, setEditingTransaction] = useState(null);
  
  const handleDelete = async (transactionId) => {
    // Show confirmation dialog
    // DELETE /api/payment-transactions/{id}/
    // Refresh transactions
  };
  
  const handleEdit = async (transactionId, data) => {
    // PATCH /api/payment-transactions/{id}/
    // Refresh transactions
  };
  
  // Render transaction table
};
```



#### 5. PaymentFilters Component

**Features**:
- Dropdown for payment event selection
- Student search/select
- Status multi-select (Pending, Partially Paid, Paid)
- Year level multi-select
- Clear all filters button
- Show active filter count

**Component Structure**:
```jsx
// PaymentFilters.jsx
const PaymentFilters = ({ filters, onFilterChange, onClearFilters }) => {
  const [paymentEvents, setPaymentEvents] = useState([]);
  const [students, setStudents] = useState([]);
  
  useEffect(() => {
    // Fetch payment events for dropdown
    // Fetch students for search
  }, []);
  
  // Render filter controls
};
```

#### 6. StatusBadge Component

**Features**:
- Color-coded badge for payment status
- Gray for Pending
- Yellow/Orange for Partially Paid
- Green for Paid
- Consistent styling across application

**Component Structure**:
```jsx
// StatusBadge.jsx
const StatusBadge = ({ status }) => {
  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return 'bg-gray-200 text-gray-800';
      case 'partially_paid': return 'bg-yellow-200 text-yellow-800';
      case 'paid': return 'bg-green-200 text-green-800';
      default: return 'bg-gray-200 text-gray-800';
    }
  };
  
  return (
    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status)}`}>
      {status.replace('_', ' ').toUpperCase()}
    </span>
  );
};
```



#### 7. ProgressBar Component

**Features**:
- Visual progress indicator
- Shows percentage of payment completed
- Color changes based on progress (red → yellow → green)
- Tooltip showing exact amounts

**Component Structure**:
```jsx
// ProgressBar.jsx
const ProgressBar = ({ amountPaid, totalDue }) => {
  const percentage = (amountPaid / totalDue) * 100;
  
  const getProgressColor = (pct) => {
    if (pct === 0) return 'bg-gray-300';
    if (pct < 50) return 'bg-red-500';
    if (pct < 100) return 'bg-yellow-500';
    return 'bg-green-500';
  };
  
  return (
    <div className="w-full bg-gray-200 rounded-full h-4">
      <div 
        className={`h-4 rounded-full ${getProgressColor(percentage)}`}
        style={{ width: `${Math.min(percentage, 100)}%` }}
        title={`${amountPaid} / ${totalDue} (${percentage.toFixed(2)}%)`}
      />
    </div>
  );
};
```

## Data Models

### Enhanced Payment Model

```
Payment {
  id: integer (PK),
  payment_event: integer (FK to PaymentEvent),
  student: integer (FK to Student),
  total_amount_due: decimal (10,2),
  amount_paid: decimal (10,2),
  remaining_balance: decimal (10,2),
  status: enum ['pending', 'partially_paid', 'paid'],
  notes: text,
  created_at: datetime,
  updated_at: datetime
}
```

### PaymentTransaction Model

```
PaymentTransaction {
  id: integer (PK),
  payment: integer (FK to Payment),
  amount_paid: decimal (10,2),
  payment_date: date,
  payment_method: enum ['cash', 'bank_transfer', 'credit_card', 'debit_card', 'online_payment', 'check'],
  reference_number: string (100, unique, nullable),
  remarks: text (500),
  created_by: integer (FK to User),
  created_at: datetime,
  updated_at: datetime
}
```



### Entity Relationship Diagram

```mermaid
erDiagram
    PAYMENT_EVENT ||--o{ PAYMENT : "defines"
    STUDENT ||--o{ PAYMENT : "owes"
    PAYMENT ||--o{ PAYMENT_TRANSACTION : "has"
    USER ||--o{ PAYMENT_TRANSACTION : "records"
    
    PAYMENT_EVENT {
        int id PK
        string event_name
        decimal amount
        string academic_year
        date due_date
    }
    
    STUDENT {
        int id PK
        string student_id UK
        string full_name
        string year_level
    }
    
    PAYMENT {
        int id PK
        int payment_event_id FK
        int student_id FK
        decimal total_amount_due
        decimal amount_paid
        decimal remaining_balance
        string status
        datetime created_at
    }
    
    PAYMENT_TRANSACTION {
        int id PK
        int payment_id FK
        decimal amount_paid
        date payment_date
        string payment_method
        string reference_number UK
        text remarks
        int created_by_id FK
        datetime created_at
    }
    
    USER {
        int id PK
        string username
    }
```

## API Endpoints

### Payment Endpoints (Enhanced)

```
GET    /api/payments/                          # List all payments with filters
GET    /api/payments/?payment_event={id}       # Filter by payment event
GET    /api/payments/?student={id}             # Filter by student
GET    /api/payments/?status={status}          # Filter by status
GET    /api/payments/?student__year_level={level}  # Filter by year level
POST   /api/payments/                          # Create new payment
GET    /api/payments/{id}/                     # Get payment details
PUT    /api/payments/{id}/                     # Update payment
PATCH  /api/payments/{id}/                     # Partial update payment
DELETE /api/payments/{id}/                     # Delete payment
GET    /api/payments/{id}/transactions/        # Get all transactions for payment
GET    /api/payments/{id}/summary/             # Get payment summary with stats
```



### Payment Transaction Endpoints (New)

```
GET    /api/payment-transactions/              # List all transactions
GET    /api/payment-transactions/?payment={id} # Filter by payment
GET    /api/payment-transactions/?payment_method={method}  # Filter by method
POST   /api/payment-transactions/              # Create new transaction
GET    /api/payment-transactions/{id}/         # Get transaction details
PUT    /api/payment-transactions/{id}/         # Update transaction
PATCH  /api/payment-transactions/{id}/         # Partial update transaction
DELETE /api/payment-transactions/{id}/         # Delete transaction
```

### Request/Response Examples

**Create Payment Request**:
```json
POST /api/payments/
{
  "payment_event": 5,
  "student": 12,
  "total_amount_due": 1500.00,
  "notes": "Laboratory fee for Physics"
}
```

**Create Payment Response**:
```json
{
  "id": 45,
  "payment_event": 5,
  "payment_event_id": 5,
  "payment_event_name": "Laboratory Fee - Physics",
  "student": 12,
  "student_name": "John Doe",
  "student_id": "2024-001",
  "student_year_level": "2nd Year",
  "total_amount_due": "1500.00",
  "amount_paid": "0.00",
  "remaining_balance": "1500.00",
  "status": "pending",
  "transaction_count": 0,
  "progress_percentage": 0.00,
  "notes": "Laboratory fee for Physics",
  "created_at": "2024-11-28T10:30:00Z",
  "updated_at": "2024-11-28T10:30:00Z"
}
```

**Create Transaction Request**:
```json
POST /api/payment-transactions/
{
  "payment": 45,
  "amount_paid": 500.00,
  "payment_date": "2024-11-28",
  "payment_method": "cash",
  "reference_number": "TXN-2024-001",
  "remarks": "First installment payment"
}
```

**Create Transaction Response**:
```json
{
  "id": 123,
  "payment": 45,
  "payment_details": {
    "student_name": "John Doe",
    "student_id": "2024-001",
    "payment_event_name": "Laboratory Fee - Physics",
    "total_amount_due": "1500.00",
    "remaining_balance": "1000.00"
  },
  "amount_paid": "500.00",
  "payment_date": "2024-11-28",
  "payment_method": "cash",
  "reference_number": "TXN-2024-001",
  "remarks": "First installment payment",
  "created_by": 1,
  "created_by_username": "admin",
  "created_at": "2024-11-28T10:35:00Z",
  "updated_at": "2024-11-28T10:35:00Z"
}
```



**Get Payment Summary Response**:
```json
GET /api/payments/45/summary/
{
  "payment_id": 45,
  "student_name": "John Doe",
  "payment_event_name": "Laboratory Fee - Physics",
  "total_amount_due": "1500.00",
  "amount_paid": "1200.00",
  "remaining_balance": "300.00",
  "status": "partially_paid",
  "progress_percentage": 80.00,
  "transaction_count": 3,
  "transactions": [
    {
      "id": 125,
      "amount_paid": "400.00",
      "payment_date": "2024-12-05",
      "payment_method": "bank_transfer",
      "reference_number": "TXN-2024-003",
      "remarks": "Third installment"
    },
    {
      "id": 124,
      "amount_paid": "300.00",
      "payment_date": "2024-12-01",
      "payment_method": "cash",
      "reference_number": "TXN-2024-002",
      "remarks": "Second installment"
    },
    {
      "id": 123,
      "amount_paid": "500.00",
      "payment_date": "2024-11-28",
      "payment_method": "cash",
      "reference_number": "TXN-2024-001",
      "remarks": "First installment payment"
    }
  ]
}
```

## Error Handling

### Validation Errors

1. **Missing Payment Event**: 400 - "Payment event is required."
2. **Invalid Amount**: 400 - "Amount paid must be positive."
3. **Exceeds Balance**: 400 - "Amount paid (X) exceeds remaining balance (Y). Maximum allowed: Z"
4. **Invalid Payment Method**: 400 - "Invalid payment method. Must be one of: cash, bank_transfer, credit_card, debit_card, online_payment, check"
5. **Invalid Date**: 400 - "Payment date cannot be more than 30 days in the future."
6. **Duplicate Reference**: 400 - "A transaction with this reference number already exists."

### Business Logic Errors

1. **Payment Not Found**: 404 - "Payment with id X does not exist."
2. **Transaction Not Found**: 404 - "Transaction with id X does not exist."
3. **Cannot Delete Payment**: 400 - "Cannot delete payment with existing transactions. Delete transactions first."
4. **Cannot Delete Payment Event**: 400 - "Cannot delete payment event. X payment(s) exist with transactions."

### Frontend Error Handling

- Display validation errors inline on form fields
- Show toast notifications for successful operations
- Display confirmation dialogs for destructive actions (delete transaction)
- Show warning when transaction amount exceeds remaining balance
- Provide retry mechanism for network errors
- Display user-friendly error messages



## Testing Strategy

### Unit Tests

**Model Tests** (backend/api/tests/test_models.py):
- Test Payment model balance calculation
- Test Payment model status updates (pending → partially_paid → paid)
- Test PaymentTransaction creation and relationships
- Test unique constraint on payment_event + student
- Test cascade deletion behavior

**Serializer Tests** (backend/api/tests/test_serializers.py):
- Test PaymentSerializer validation rules
- Test PaymentTransactionSerializer amount validation
- Test overpayment tolerance validation
- Test computed fields (progress_percentage, transaction_count)
- Test payment_details nested serialization

**Signal Tests** (backend/api/tests/test_signals.py):
- Test automatic payment update on transaction creation
- Test automatic payment update on transaction deletion
- Test automatic payment update on transaction edit
- Test status transitions triggered by signals

**ViewSet Tests** (backend/api/tests/test_views.py):
- Test payment creation endpoint
- Test transaction creation endpoint
- Test payment filtering by payment_event, student, status, year_level
- Test transaction listing for payment
- Test payment summary endpoint
- Test authentication and permissions

### Integration Tests

**End-to-End Scenarios** (backend/api/tests/test_integration.py):
1. Create payment → Verify initial state (pending, 0 paid)
2. Create first transaction → Verify status changes to partially_paid
3. Create second transaction → Verify amount_paid accumulates
4. Create final transaction → Verify status changes to paid
5. Delete transaction → Verify payment recalculates correctly
6. Edit transaction → Verify payment updates correctly
7. Delete payment with transactions → Verify cascade deletion
8. Filter payments by multiple criteria → Verify correct results

### Frontend Tests

**Component Tests**:
- Test MakePaymentModal form validation
- Test TransactionHistory display and actions
- Test StatusBadge color coding
- Test ProgressBar percentage calculation
- Test PaymentFilters state management

**Integration Tests**:
- Test complete payment transaction flow
- Test transaction edit and delete flow
- Test payment filtering and search
- Test error handling and user feedback



## Database Migration Strategy

### Migration Steps

1. **Create PaymentTransaction Model**
   - Add new table with all fields
   - Add indexes and foreign keys

2. **Modify Payment Model**
   - Add payment_event foreign key (nullable initially for backward compatibility)
   - Add total_amount_due, amount_paid, remaining_balance fields
   - Update status choices to include 'partially_paid'
   - Remove old fields: payment_date, payment_method, reference_number (after data migration)

3. **Data Migration** (if existing payments exist)
   - For each existing Payment:
     - Create corresponding PaymentTransaction with payment_date, payment_method, reference_number
     - Set Payment.amount_paid = Payment.amount (old field)
     - Set Payment.total_amount_due = Payment.amount
     - Set Payment.remaining_balance = 0
     - Set Payment.status = 'paid'
   - Link payments to payment events (manual or based on business logic)

4. **Add Constraints**
   - Make payment_event non-nullable
   - Add unique_together constraint on payment_event + student
   - Remove old fields from Payment model

5. **Register Signals**
   - Ensure signals are registered in apps.py

### Migration Commands

```bash
# Create migrations
python manage.py makemigrations

# Review migration files
python manage.py sqlmigrate api 000X

# Apply migrations
python manage.py migrate

# If needed, create data migration
python manage.py makemigrations --empty api
# Edit the migration file to add data migration logic
```

## Design Decisions and Rationales

### 1. Separate Transaction Model vs. Embedded Transactions

**Decision**: Create separate PaymentTransaction model instead of storing transactions as JSON in Payment model.

**Rationale**:
- Enables proper relational queries and filtering
- Maintains data integrity with foreign keys
- Allows indexing for performance
- Supports audit trail with created_by tracking
- Easier to implement edit/delete functionality

### 2. Automatic Updates via Signals

**Decision**: Use Django signals to automatically update Payment when transactions change.

**Rationale**:
- Ensures data consistency without manual intervention
- Reduces code duplication across views
- Centralizes update logic in one place
- Prevents forgotten updates in API endpoints
- Maintains single source of truth

### 3. Status as Calculated Field

**Decision**: Calculate status automatically based on amount_paid vs. total_amount_due.

**Rationale**:
- Eliminates manual status management
- Prevents status/amount inconsistencies
- Simplifies business logic
- Always reflects current state accurately



### 4. Overpayment Tolerance

**Decision**: Allow small overpayments (1% tolerance) to handle rounding differences.

**Rationale**:
- Accommodates real-world payment scenarios
- Handles currency rounding issues
- Prevents blocking legitimate payments
- Still prevents significant overpayments

### 5. Unique Constraint on Payment Event + Student

**Decision**: Enforce one payment record per student per payment event.

**Rationale**:
- Prevents duplicate payment obligations
- Simplifies payment tracking
- Ensures data integrity
- Matches business requirement (one fee per student)

### 6. Cascade Deletion for Transactions

**Decision**: Cascade delete transactions when payment is deleted.

**Rationale**:
- Transactions have no meaning without parent payment
- Prevents orphaned data
- Simplifies data cleanup
- Maintains referential integrity

### 7. PROTECT Deletion for Payment Events

**Decision**: Prevent payment event deletion if payments with transactions exist.

**Rationale**:
- Preserves financial audit trail
- Prevents accidental data loss
- Maintains historical records
- Allows deletion only when safe (no transactions)

### 8. Reference Number Optional

**Decision**: Make reference_number optional in PaymentTransaction.

**Rationale**:
- Not all payment methods have reference numbers (cash)
- Allows flexibility in data entry
- Still supports reference tracking when available
- Unique constraint only applies when provided

### 9. Progress Bar and Percentage

**Decision**: Display visual progress indicator with percentage.

**Rationale**:
- Provides immediate visual feedback
- Easier to understand than raw numbers
- Motivates completion (gamification)
- Industry standard for progress tracking

### 10. Transaction History in Payment Detail

**Decision**: Show transaction history directly in payment detail view.

**Rationale**:
- Reduces navigation clicks
- Provides complete context
- Supports quick review
- Matches user mental model

## Performance Considerations

### Database Optimization

1. **Indexes**: Added on frequently queried fields (payment_event, student, status, payment_date)
2. **Select Related**: Use select_related for foreign keys to reduce queries
3. **Prefetch Related**: Use prefetch_related for reverse foreign keys (transactions)
4. **Aggregation**: Use database aggregation (Sum) for calculating totals
5. **Pagination**: Implement pagination for large transaction lists

### Frontend Optimization

1. **Lazy Loading**: Load transaction history on demand
2. **Debouncing**: Debounce search inputs to reduce API calls
3. **Caching**: Cache payment event and student lists for filters
4. **Optimistic Updates**: Update UI immediately, sync with server
5. **Virtual Scrolling**: For large transaction lists

## Security Considerations

1. **Authentication**: All endpoints require authentication
2. **Authorization**: Only authenticated admins can create/edit transactions
3. **Audit Trail**: Track who created each transaction (created_by)
4. **Input Validation**: Strict validation on amounts and dates
5. **SQL Injection**: Protected by Django ORM
6. **XSS Protection**: React automatically escapes output
7. **CSRF Protection**: Token-based authentication (no CSRF needed)

## Future Enhancements

1. **Receipt Generation**: Auto-generate PDF receipts for transactions
2. **Email Notifications**: Send payment confirmation emails
3. **Payment Reminders**: Automated reminders for pending payments
4. **Bulk Payments**: Process multiple payments at once
5. **Payment Plans**: Define installment schedules
6. **Refund Support**: Handle payment refunds and reversals
7. **Payment Gateway Integration**: Online payment processing
8. **Analytics Dashboard**: Payment trends and statistics
9. **Export Functionality**: Export transactions to CSV/Excel
10. **Mobile App**: Native mobile payment recording
