from django.db import models
from django.contrib.auth.models import User


class Student(models.Model):
    """Student model to store student information and enrollment details."""
    YEAR_LEVEL_CHOICES = [
        ('1st Year', '1st Year'),
        ('2nd Year', '2nd Year'),
        ('3rd Year', '3rd Year'),
        ('4th Year', '4th Year'),
    ]
    
    student_id = models.CharField(max_length=20, unique=True, db_index=True)
    full_name = models.CharField(max_length=200)
    email = models.EmailField(unique=True, db_index=True)
    phone_number = models.CharField(max_length=20)
    enrollment_year = models.IntegerField(db_index=True)
    year_level = models.CharField(max_length=20, choices=YEAR_LEVEL_CHOICES, default='1st Year', db_index=True)
    program = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'students'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['student_id']),
            models.Index(fields=['email']),
            models.Index(fields=['enrollment_year']),
            models.Index(fields=['year_level']),
        ]

    def __str__(self):
        return f"{self.student_id} - {self.full_name}"


class Payment(models.Model):
    """Enhanced Payment model with transaction tracking and balance management."""
    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('paid', 'Paid'),
    ]
    
    # Link to payment event (required)
    payment_event = models.ForeignKey(
        'PaymentEvent', 
        on_delete=models.PROTECT,  # Prevent deletion if payments exist
        related_name='payments'
    )
    
    # Link to student
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payments')
    
    # Financial tracking fields
    total_amount_due = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    remaining_balance = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Status and metadata
    status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending', db_index=True)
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


class Fee(models.Model):
    """Fee model to define fee structures for different academic years."""
    FEE_TYPES = [
        ('tuition', 'Tuition'),
        ('laboratory', 'Laboratory'),
        ('miscellaneous', 'Miscellaneous'),
        ('registration', 'Registration'),
    ]
    
    fee_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    academic_year = models.CharField(max_length=20, db_index=True)
    fee_type = models.CharField(max_length=50, choices=FEE_TYPES, db_index=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'fees'
        ordering = ['-academic_year']
        indexes = [
            models.Index(fields=['academic_year']),
            models.Index(fields=['fee_type']),
        ]

    def __str__(self):
        return f"{self.fee_name} - {self.academic_year}"


class PaymentEvent(models.Model):
    """Payment Event model to define fee structures that can be applied to specific students or year levels."""
    APPLICATION_MODE_CHOICES = [
        ('students', 'Specific Students'),
        ('year_levels', 'Year Levels'),
    ]
    
    event_name = models.CharField(max_length=200)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    description = models.TextField(blank=True)
    academic_year = models.CharField(max_length=20, db_index=True)
    application_mode = models.CharField(max_length=20, choices=APPLICATION_MODE_CHOICES, db_index=True)
    target_year_levels = models.JSONField(null=True, blank=True)
    due_date = models.DateField()
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='payment_events')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payment_events'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['academic_year']),
            models.Index(fields=['application_mode']),
            models.Index(fields=['due_date']),
            models.Index(fields=['academic_year', 'application_mode']),
        ]

    def __str__(self):
        return f"{self.event_name} - {self.academic_year}"


class PaymentEventRecord(models.Model):
    """Payment Event Record model to track individual payment obligations for students."""
    RECORD_STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
    ]
    
    payment_event = models.ForeignKey(PaymentEvent, on_delete=models.CASCADE, related_name='records')
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payment_event_records')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    remaining_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=RECORD_STATUS_CHOICES, default='pending', db_index=True)
    payment = models.ForeignKey(Payment, on_delete=models.SET_NULL, null=True, blank=True, related_name='event_records')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payment_event_records'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['payment_event', 'student']),
            models.Index(fields=['status']),
            models.Index(fields=['due_date']),
        ]
    
    def calculate_remaining_balance(self):
        """Calculate remaining balance from payment transactions."""
        if self.payment:
            return self.amount - self.payment.amount_paid
        return self.amount
    
    def update_from_payment(self):
        """Sync status and amounts from linked Payment record."""
        if self.payment:
            self.amount_paid = self.payment.amount_paid
            self.remaining_balance = self.payment.remaining_balance
            
            # Map Payment status to PaymentEventRecord status
            if self.payment.status == 'paid':
                self.status = 'completed'
            elif self.payment.status == 'partially_paid':
                self.status = 'partially_paid'
            elif self.payment.status == 'pending':
                self.status = 'pending'

    def __str__(self):
        return f"{self.payment_event.event_name} - {self.student.full_name} - {self.status}"
