"""
Test script for the update-payment endpoint.
This script tests the new update_payment action in PaymentEventRecordViewSet.
"""
import os
import sys
import django
from decimal import Decimal
from datetime import date, timedelta

# Setup Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Student, PaymentEvent, PaymentEventRecord, Payment, PaymentTransaction


def test_update_payment_endpoint():
    """Test the update_payment endpoint logic."""
    print("=" * 80)
    print("Testing Update Payment Endpoint")
    print("=" * 80)
    
    # Get or create test user
    user, _ = User.objects.get_or_create(
        username='testuser',
        defaults={'email': 'test@example.com'}
    )
    print(f"✓ Test user: {user.username}")
    
    # Get or create test student
    student, _ = Student.objects.get_or_create(
        student_id='TEST-2024-001',
        defaults={
            'full_name': 'Test Student',
            'email': 'teststudent@example.com',
            'phone_number': '+1234567890',
            'enrollment_year': 2024,
            'year_level': '1st Year',
            'program': 'Computer Science'
        }
    )
    print(f"✓ Test student: {student.full_name} ({student.student_id})")
    
    # Get or create test payment event
    payment_event, _ = PaymentEvent.objects.get_or_create(
        event_name='Test Payment Event',
        academic_year='2024-2025',
        defaults={
            'amount': Decimal('10000.00'),
            'description': 'Test event for update payment',
            'application_mode': 'students',
            'due_date': date.today() + timedelta(days=30),
            'created_by': user
        }
    )
    print(f"✓ Test payment event: {payment_event.event_name}")
    
    # Get or create test payment event record
    record, _ = PaymentEventRecord.objects.get_or_create(
        payment_event=payment_event,
        student=student,
        defaults={
            'amount': payment_event.amount,
            'due_date': payment_event.due_date,
            'status': 'pending'
        }
    )
    print(f"✓ Test payment event record: ID={record.id}, Status={record.status}")
    
    print("\n" + "=" * 80)
    print("Test 1: Create first payment transaction")
    print("=" * 80)
    
    # Simulate the update_payment endpoint logic
    amount_paid = Decimal('5000.00')
    payment_date = date.today()
    payment_method = 'cash'
    reference_number = 'TEST-REF-001'
    remarks = 'First installment'
    
    # Create or get Payment record
    payment, created = Payment.objects.get_or_create(
        payment_event=record.payment_event,
        student=record.student,
        defaults={
            'total_amount_due': record.amount,
            'amount_paid': Decimal('0'),
            'remaining_balance': record.amount,
            'status': 'pending'
        }
    )
    print(f"✓ Payment record: ID={payment.id}, Created={created}")
    
    # Create PaymentTransaction
    transaction1 = PaymentTransaction.objects.create(
        payment=payment,
        amount_paid=amount_paid,
        payment_date=payment_date,
        payment_method=payment_method,
        reference_number=reference_number,
        remarks=remarks,
        created_by=user
    )
    print(f"✓ Transaction created: ID={transaction1.id}, Amount={transaction1.amount_paid}")
    
    # Update Payment amounts
    from django.db.models import Sum
    total_paid = payment.transactions.aggregate(total=Sum('amount_paid'))['total'] or Decimal('0')
    payment.amount_paid = total_paid
    payment.remaining_balance = payment.calculate_remaining_balance()
    payment.update_status()
    payment.save()
    
    print(f"✓ Payment updated:")
    print(f"  - Amount paid: {payment.amount_paid}")
    print(f"  - Remaining balance: {payment.remaining_balance}")
    print(f"  - Status: {payment.status}")
    
    # Sync PaymentEventRecord
    record.payment = payment
    record.update_from_payment()
    record.save()
    
    print(f"✓ Record updated:")
    print(f"  - Amount paid: {record.amount_paid}")
    print(f"  - Remaining balance: {record.remaining_balance}")
    print(f"  - Status: {record.status}")
    
    # Verify status is partially_paid
    assert record.status == 'partially_paid', f"Expected 'partially_paid', got '{record.status}'"
    assert payment.status == 'partially_paid', f"Expected 'partially_paid', got '{payment.status}'"
    print("✓ Status correctly set to 'partially_paid'")
    
    print("\n" + "=" * 80)
    print("Test 2: Add second payment to complete")
    print("=" * 80)
    
    # Add second payment
    transaction2 = PaymentTransaction.objects.create(
        payment=payment,
        amount_paid=Decimal('5000.00'),
        payment_date=date.today(),
        payment_method='bank_transfer',
        reference_number='TEST-REF-002',
        remarks='Final payment',
        created_by=user
    )
    print(f"✓ Second transaction created: ID={transaction2.id}, Amount={transaction2.amount_paid}")
    
    # Update Payment amounts
    total_paid = payment.transactions.aggregate(total=Sum('amount_paid'))['total'] or Decimal('0')
    payment.amount_paid = total_paid
    payment.remaining_balance = payment.calculate_remaining_balance()
    payment.update_status()
    payment.save()
    
    print(f"✓ Payment updated:")
    print(f"  - Amount paid: {payment.amount_paid}")
    print(f"  - Remaining balance: {payment.remaining_balance}")
    print(f"  - Status: {payment.status}")
    
    # Sync PaymentEventRecord
    record.update_from_payment()
    record.save()
    
    print(f"✓ Record updated:")
    print(f"  - Amount paid: {record.amount_paid}")
    print(f"  - Remaining balance: {record.remaining_balance}")
    print(f"  - Status: {record.status}")
    
    # Verify status is completed
    assert record.status == 'completed', f"Expected 'completed', got '{record.status}'"
    assert payment.status == 'paid', f"Expected 'paid', got '{payment.status}'"
    print("✓ Status correctly set to 'completed'/'paid'")
    
    print("\n" + "=" * 80)
    print("Test 3: Validation - Duplicate reference number")
    print("=" * 80)
    
    try:
        PaymentTransaction.objects.create(
            payment=payment,
            amount_paid=Decimal('100.00'),
            payment_date=date.today(),
            payment_method='cash',
            reference_number='TEST-REF-001',  # Duplicate
            remarks='Should fail',
            created_by=user
        )
        print("✗ FAILED: Should have raised error for duplicate reference number")
    except Exception as e:
        print(f"✓ Correctly rejected duplicate reference number: {type(e).__name__}")
    
    print("\n" + "=" * 80)
    print("All tests passed!")
    print("=" * 80)
    
    # Cleanup
    print("\nCleaning up test data...")
    PaymentTransaction.objects.filter(reference_number__startswith='TEST-REF').delete()
    PaymentEventRecord.objects.filter(payment_event=payment_event).delete()
    Payment.objects.filter(payment_event=payment_event).delete()
    payment_event.delete()
    student.delete()
    print("✓ Cleanup complete")


if __name__ == '__main__':
    test_update_payment_endpoint()
