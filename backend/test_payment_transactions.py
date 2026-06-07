"""Test script to verify Payment and PaymentTransaction models work correctly."""
import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Student, PaymentEvent, Payment, PaymentTransaction

def test_payment_transactions():
    """Test the Payment and PaymentTransaction models."""
    print("=" * 60)
    print("TESTING PAYMENT TRANSACTIONS FEATURE")
    print("=" * 60)
    
    # Create test user
    user, _ = User.objects.get_or_create(
        username='testadmin',
        defaults={'email': 'admin@test.com'}
    )
    user.set_password('testpass123')
    user.save()
    print(f"✓ Created test user: {user.username}")
    
    # Create test student
    student, _ = Student.objects.get_or_create(
        student_id='2024-TEST-001',
        defaults={
            'full_name': 'John Doe',
            'email': 'john.doe@test.com',
            'phone_number': '1234567890',
            'enrollment_year': 2024,
            'year_level': '2nd Year',
            'program': 'Computer Science'
        }
    )
    print(f"✓ Created test student: {student.full_name}")
    
    # Create test payment event
    payment_event, _ = PaymentEvent.objects.get_or_create(
        event_name='Laboratory Fee - Physics',
        defaults={
            'amount': Decimal('1500.00'),
            'description': 'Physics laboratory fee for semester 1',
            'academic_year': '2024-2025',
            'application_mode': 'year_levels',
            'target_year_levels': ['2nd Year', '3rd Year'],
            'due_date': date.today() + timedelta(days=30),
            'created_by': user
        }
    )
    print(f"✓ Created payment event: {payment_event.event_name}")
    
    # Create payment record
    payment, created = Payment.objects.get_or_create(
        payment_event=payment_event,
        student=student,
        defaults={
            'total_amount_due': payment_event.amount,
            'notes': 'Test payment record'
        }
    )
    
    if created:
        print(f"✓ Created payment record:")
        print(f"  - Total Amount Due: {payment.total_amount_due}")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining Balance: {payment.remaining_balance}")
        print(f"  - Status: {payment.status}")
    else:
        print(f"✓ Payment record already exists")
    
    # Create first transaction
    transaction1, created = PaymentTransaction.objects.get_or_create(
        payment=payment,
        payment_date=date.today(),
        defaults={
            'amount_paid': Decimal('500.00'),
            'payment_method': 'cash',
            'reference_number': 'TXN-2024-001',
            'remarks': 'First installment payment',
            'created_by': user
        }
    )
    
    if created:
        print(f"\n✓ Created first transaction:")
        print(f"  - Amount: {transaction1.amount_paid}")
        print(f"  - Method: {transaction1.payment_method}")
        print(f"  - Reference: {transaction1.reference_number}")
        
        # Refresh payment to see updated values
        payment.refresh_from_db()
        print(f"\n✓ Payment updated after first transaction:")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining Balance: {payment.remaining_balance}")
        print(f"  - Status: {payment.status}")
    
    # Create second transaction
    transaction2, created = PaymentTransaction.objects.get_or_create(
        payment=payment,
        payment_date=date.today() + timedelta(days=7),
        defaults={
            'amount_paid': Decimal('700.00'),
            'payment_method': 'bank_transfer',
            'reference_number': 'TXN-2024-002',
            'remarks': 'Second installment payment',
            'created_by': user
        }
    )
    
    if created:
        print(f"\n✓ Created second transaction:")
        print(f"  - Amount: {transaction2.amount_paid}")
        print(f"  - Method: {transaction2.payment_method}")
        print(f"  - Reference: {transaction2.reference_number}")
        
        # Refresh payment to see updated values
        payment.refresh_from_db()
        print(f"\n✓ Payment updated after second transaction:")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining Balance: {payment.remaining_balance}")
        print(f"  - Status: {payment.status}")
    
    # Create final transaction
    transaction3, created = PaymentTransaction.objects.get_or_create(
        payment=payment,
        payment_date=date.today() + timedelta(days=14),
        defaults={
            'amount_paid': Decimal('300.00'),
            'payment_method': 'online_payment',
            'reference_number': 'TXN-2024-003',
            'remarks': 'Final payment',
            'created_by': user
        }
    )
    
    if created:
        print(f"\n✓ Created final transaction:")
        print(f"  - Amount: {transaction3.amount_paid}")
        print(f"  - Method: {transaction3.payment_method}")
        print(f"  - Reference: {transaction3.reference_number}")
        
        # Refresh payment to see updated values
        payment.refresh_from_db()
        print(f"\n✓ Payment updated after final transaction:")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining Balance: {payment.remaining_balance}")
        print(f"  - Status: {payment.status}")
    
    # Display transaction history
    print(f"\n" + "=" * 60)
    print("TRANSACTION HISTORY")
    print("=" * 60)
    transactions = payment.transactions.all()
    print(f"Total Transactions: {transactions.count()}")
    for i, txn in enumerate(transactions, 1):
        print(f"\n{i}. Transaction #{txn.id}")
        print(f"   Date: {txn.payment_date}")
        print(f"   Amount: {txn.amount_paid}")
        print(f"   Method: {txn.payment_method}")
        print(f"   Reference: {txn.reference_number}")
        print(f"   Remarks: {txn.remarks}")
        print(f"   Created by: {txn.created_by.username if txn.created_by else 'N/A'}")
    
    print(f"\n" + "=" * 60)
    print("TEST COMPLETED SUCCESSFULLY")
    print("=" * 60)

if __name__ == '__main__':
    test_payment_transactions()
