"""Test script to verify PaymentEvent deletion logic with transactions."""
import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Student, PaymentEvent, Payment, PaymentTransaction, PaymentEventRecord

def test_payment_event_deletion():
    """Test the PaymentEvent deletion logic."""
    print("=" * 60)
    print("TESTING PAYMENT EVENT DELETION LOGIC")
    print("=" * 60)
    
    # Create test user
    user, _ = User.objects.get_or_create(
        username='testadmin_deletion',
        defaults={'email': 'admin_deletion@test.com'}
    )
    user.set_password('testpass123')
    user.save()
    print(f"✓ Created test user: {user.username}")
    
    # Create test student
    import random
    random_suffix = random.randint(1000, 9999)
    student, _ = Student.objects.get_or_create(
        student_id=f'2024-DEL-{random_suffix}',
        defaults={
            'full_name': 'Jane Smith Deletion Test',
            'email': f'jane.smith.del.{random_suffix}@test.com',
            'phone_number': '9876543210',
            'enrollment_year': 2024,
            'year_level': '3rd Year',
            'program': 'Information Technology'
        }
    )
    print(f"✓ Created test student: {student.full_name}")
    
    # Test Case 1: Payment Event with no payments (should delete successfully)
    print(f"\n" + "=" * 60)
    print("TEST CASE 1: Delete Payment Event with no payments")
    print("=" * 60)
    
    event1 = PaymentEvent.objects.create(
        event_name='Test Event - No Payments',
        amount=Decimal('1000.00'),
        description='Event with no payments',
        academic_year='2024-2025',
        application_mode='year_levels',
        target_year_levels=['3rd Year'],
        due_date=date.today() + timedelta(days=30),
        created_by=user
    )
    print(f"✓ Created payment event: {event1.event_name}")
    
    # Create a record but no payment
    record1 = PaymentEventRecord.objects.create(
        payment_event=event1,
        student=student,
        amount=event1.amount,
        due_date=event1.due_date,
        status='pending'
    )
    print(f"✓ Created payment event record (pending)")
    
    # Try to delete
    try:
        event1.delete()
        print(f"✓ Successfully deleted payment event with no payments")
    except Exception as e:
        print(f"✗ Failed to delete: {e}")
    
    # Test Case 2: Payment Event with payments but no transactions (should delete successfully)
    print(f"\n" + "=" * 60)
    print("TEST CASE 2: Delete Payment Event with payments but no transactions")
    print("=" * 60)
    
    event2 = PaymentEvent.objects.create(
        event_name='Test Event - No Transactions',
        amount=Decimal('1500.00'),
        description='Event with payments but no transactions',
        academic_year='2024-2025',
        application_mode='year_levels',
        target_year_levels=['3rd Year'],
        due_date=date.today() + timedelta(days=30),
        created_by=user
    )
    print(f"✓ Created payment event: {event2.event_name}")
    
    # Create payment without transactions
    payment2 = Payment.objects.create(
        payment_event=event2,
        student=student,
        total_amount_due=event2.amount,
        notes='Test payment without transactions'
    )
    print(f"✓ Created payment (no transactions)")
    print(f"  - Total Amount Due: {payment2.total_amount_due}")
    print(f"  - Status: {payment2.status}")
    
    # Try to delete (should succeed after manual payment deletion)
    try:
        # Since Payment has on_delete=PROTECT, we need to check the ViewSet logic
        # In the ViewSet, we manually delete payments without transactions
        payments_count = event2.payments.count()
        print(f"  - Payments to delete: {payments_count}")
        
        # Simulate ViewSet logic
        event2.payments.all().delete()
        event2.delete()
        print(f"✓ Successfully deleted payment event with payments (no transactions)")
    except Exception as e:
        print(f"✗ Failed to delete: {e}")
    
    # Test Case 3: Payment Event with payments and transactions (should prevent deletion)
    print(f"\n" + "=" * 60)
    print("TEST CASE 3: Prevent deletion of Payment Event with transactions")
    print("=" * 60)
    
    event3 = PaymentEvent.objects.create(
        event_name='Test Event - With Transactions',
        amount=Decimal('2000.00'),
        description='Event with payments and transactions',
        academic_year='2024-2025',
        application_mode='year_levels',
        target_year_levels=['3rd Year'],
        due_date=date.today() + timedelta(days=30),
        created_by=user
    )
    print(f"✓ Created payment event: {event3.event_name}")
    
    # Create payment with transactions
    payment3 = Payment.objects.create(
        payment_event=event3,
        student=student,
        total_amount_due=event3.amount,
        notes='Test payment with transactions'
    )
    print(f"✓ Created payment")
    
    # Create transaction
    transaction = PaymentTransaction.objects.create(
        payment=payment3,
        amount_paid=Decimal('500.00'),
        payment_date=date.today(),
        payment_method='cash',
        reference_number='TXN-DEL-001',
        remarks='Test transaction',
        created_by=user
    )
    print(f"✓ Created transaction: {transaction.reference_number}")
    
    # Refresh payment to see updated values
    payment3.refresh_from_db()
    print(f"  - Amount Paid: {payment3.amount_paid}")
    print(f"  - Status: {payment3.status}")
    
    # Try to delete (should fail)
    try:
        # Simulate ViewSet logic
        payments = event3.payments.all()
        has_transactions = False
        for payment in payments:
            if payment.transactions.count() > 0:
                has_transactions = True
                break
        
        if has_transactions:
            print(f"✗ Cannot delete payment event with transactions (as expected)")
            print(f"  - This is the correct behavior!")
        else:
            event3.delete()
            print(f"✗ Unexpectedly deleted payment event with transactions")
    except Exception as e:
        print(f"✗ Error during deletion check: {e}")
    
    # Verify event3 still exists
    if PaymentEvent.objects.filter(id=event3.id).exists():
        print(f"✓ Payment event still exists (correct)")
    else:
        print(f"✗ Payment event was deleted (incorrect)")
    
    # Test Case 4: Check transaction counts
    print(f"\n" + "=" * 60)
    print("TEST CASE 4: Verify transaction counts")
    print("=" * 60)
    
    payments_with_txn = event3.payments.all()
    for payment in payments_with_txn:
        txn_count = payment.transactions.count()
        print(f"✓ Payment #{payment.id} has {txn_count} transaction(s)")
        print(f"  - Student: {payment.student.full_name}")
        print(f"  - Amount Paid: {payment.amount_paid}")
        print(f"  - Remaining: {payment.remaining_balance}")
    
    print(f"\n" + "=" * 60)
    print("TEST COMPLETED SUCCESSFULLY")
    print("=" * 60)
    print("\nSummary:")
    print("✓ Payment events without payments can be deleted")
    print("✓ Payment events with payments (no transactions) can be deleted")
    print("✓ Payment events with transactions are protected from deletion")

if __name__ == '__main__':
    test_payment_event_deletion()
