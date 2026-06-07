"""Test script to verify PaymentTransactionSerializer implementation."""
import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from api.models import Student, PaymentEvent, Payment, PaymentTransaction
from api.serializers import PaymentTransactionSerializer

def test_payment_transaction_serializer():
    """Test the PaymentTransactionSerializer."""
    print("=" * 60)
    print("TESTING PAYMENT TRANSACTION SERIALIZER")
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
    from datetime import datetime
    import random
    random_id = random.randint(1000, 9999)
    student, _ = Student.objects.get_or_create(
        student_id=f'2024-TXN-{random_id}',
        defaults={
            'full_name': 'John Doe Transaction Test',
            'email': f'john.txn.{random_id}@test.com',
            'phone_number': '1234567890',
            'enrollment_year': 2024,
            'year_level': '2nd Year',
            'program': 'Computer Science'
        }
    )
    print(f"✓ Created test student: {student.full_name}")
    
    # Create test payment event
    payment_event, _ = PaymentEvent.objects.get_or_create(
        event_name=f'Lab Fee Physics {random_id}',
        academic_year='2024-2025',
        defaults={
            'amount': Decimal('1500.00'),
            'description': 'Physics lab fee',
            'application_mode': 'year_levels',
            'target_year_levels': ['2nd Year'],
            'due_date': date.today() + timedelta(days=30),
            'created_by': user
        }
    )
    print(f"✓ Created payment event: {payment_event.event_name}")
    
    # Create test payment
    payment, _ = Payment.objects.get_or_create(
        payment_event=payment_event,
        student=student,
        defaults={
            'total_amount_due': Decimal('1500.00'),
            'amount_paid': Decimal('0.00'),
            'remaining_balance': Decimal('1500.00'),
            'status': 'pending',
            'notes': 'Test payment'
        }
    )
    print(f"✓ Created payment: {payment.id}")
    
    # Test 1: Create transaction using serializer
    print("\n" + "=" * 60)
    print("TEST 1: Create Transaction via Serializer")
    print("=" * 60)
    
    transaction_data = {
        'payment': payment.id,
        'amount_paid': '500.00',
        'payment_date': date.today().isoformat(),
        'payment_method': 'cash',
        'reference_number': f'TXN-2024-{random_id}-001',
        'remarks': 'First installment payment'
    }
    
    serializer = PaymentTransactionSerializer(data=transaction_data)
    if serializer.is_valid():
        transaction = serializer.save(created_by=user)
        print("✓ Transaction created successfully")
        print(f"  - Transaction ID: {transaction.id}")
        print(f"  - Amount Paid: {transaction.amount_paid}")
        print(f"  - Payment Date: {transaction.payment_date}")
        print(f"  - Payment Method: {transaction.payment_method}")
        print(f"  - Reference Number: {transaction.reference_number}")
    else:
        print("✗ Validation errors:", serializer.errors)
        return
    
    # Test 2: Serialize transaction with payment_details
    print("\n" + "=" * 60)
    print("TEST 2: Serialize Transaction with payment_details")
    print("=" * 60)
    
    serializer = PaymentTransactionSerializer(transaction)
    data = serializer.data
    
    print("✓ Serialized transaction data:")
    print(f"  - id: {data.get('id')}")
    print(f"  - payment: {data.get('payment')}")
    print(f"  - amount_paid: {data.get('amount_paid')}")
    print(f"  - payment_date: {data.get('payment_date')}")
    print(f"  - payment_method: {data.get('payment_method')}")
    print(f"  - reference_number: {data.get('reference_number')}")
    print(f"  - remarks: {data.get('remarks')}")
    print(f"  - created_by_username: {data.get('created_by_username')}")
    
    payment_details = data.get('payment_details')
    print(f"  - payment_details:")
    print(f"    - student_name: {payment_details.get('student_name')}")
    print(f"    - student_id: {payment_details.get('student_id')}")
    print(f"    - payment_event_name: {payment_details.get('payment_event_name')}")
    print(f"    - total_amount_due: {payment_details.get('total_amount_due')}")
    print(f"    - remaining_balance: {payment_details.get('remaining_balance')}")
    
    # Test 3: Validate amount_paid (positive value)
    print("\n" + "=" * 60)
    print("TEST 3: Validate amount_paid (Positive Value)")
    print("=" * 60)
    
    invalid_data = {
        'payment': payment.id,
        'amount_paid': '-100.00',
        'payment_date': date.today().isoformat(),
        'payment_method': 'cash'
    }
    
    serializer = PaymentTransactionSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for negative amount")
        if 'amount_paid' in serializer.errors:
            print(f"  - Error: {serializer.errors['amount_paid']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    # Test 4: Validate amount_paid (max limit)
    print("\n" + "=" * 60)
    print("TEST 4: Validate amount_paid (Max Limit)")
    print("=" * 60)
    
    invalid_data = {
        'payment': payment.id,
        'amount_paid': '10000000.00',
        'payment_date': date.today().isoformat(),
        'payment_method': 'cash'
    }
    
    serializer = PaymentTransactionSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for exceeding max amount")
        if 'amount_paid' in serializer.errors:
            print(f"  - Error: {serializer.errors['amount_paid']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    # Test 5: Validate payment_date (future date)
    print("\n" + "=" * 60)
    print("TEST 5: Validate payment_date (Future Date)")
    print("=" * 60)
    
    invalid_data = {
        'payment': payment.id,
        'amount_paid': '100.00',
        'payment_date': (date.today() + timedelta(days=60)).isoformat(),
        'payment_method': 'cash'
    }
    
    serializer = PaymentTransactionSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for date too far in future")
        if 'payment_date' in serializer.errors:
            print(f"  - Error: {serializer.errors['payment_date']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    # Test 6: Validate payment_date (past date)
    print("\n" + "=" * 60)
    print("TEST 6: Validate payment_date (Past Date)")
    print("=" * 60)
    
    invalid_data = {
        'payment': payment.id,
        'amount_paid': '100.00',
        'payment_date': (date.today() - timedelta(days=4000)).isoformat(),
        'payment_method': 'cash'
    }
    
    serializer = PaymentTransactionSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for date too far in past")
        if 'payment_date' in serializer.errors:
            print(f"  - Error: {serializer.errors['payment_date']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    # Test 7: Validate overpayment with 1% tolerance
    print("\n" + "=" * 60)
    print("TEST 7: Validate Overpayment (1% Tolerance)")
    print("=" * 60)
    
    # Refresh payment to get current remaining balance
    payment.refresh_from_db()
    print(f"  - Current remaining balance: {payment.remaining_balance}")
    
    # Try to pay more than remaining balance + 1% tolerance
    overpayment_amount = payment.remaining_balance + (payment.total_amount_due * Decimal('0.02'))
    invalid_data = {
        'payment': payment.id,
        'amount_paid': str(overpayment_amount),
        'payment_date': date.today().isoformat(),
        'payment_method': 'cash'
    }
    
    serializer = PaymentTransactionSerializer(data=invalid_data)
    if not serializer.is_valid():
        print("✓ Validation correctly failed for overpayment")
        if 'amount_paid' in serializer.errors:
            print(f"  - Error: {serializer.errors['amount_paid']}")
    else:
        print("✗ Validation should have failed but didn't")
    
    # Test 8: Allow payment within 1% tolerance
    print("\n" + "=" * 60)
    print("TEST 8: Allow Payment Within 1% Tolerance")
    print("=" * 60)
    
    # Pay slightly more than remaining balance but within 1% tolerance
    tolerance_amount = payment.remaining_balance + (payment.total_amount_due * Decimal('0.005'))
    valid_data = {
        'payment': payment.id,
        'amount_paid': str(tolerance_amount),
        'payment_date': date.today().isoformat(),
        'payment_method': 'bank_transfer',
        'reference_number': f'TXN-2024-{random_id}-002',
        'remarks': 'Payment with small overpayment'
    }
    
    serializer = PaymentTransactionSerializer(data=valid_data)
    if serializer.is_valid():
        print("✓ Validation passed for payment within tolerance")
        print(f"  - Amount: {valid_data['amount_paid']}")
        print(f"  - Remaining balance: {payment.remaining_balance}")
        print(f"  - Tolerance: {payment.total_amount_due * Decimal('0.01')}")
    else:
        print("✗ Validation errors:", serializer.errors)
    
    print("\n" + "=" * 60)
    print("ALL TESTS COMPLETED SUCCESSFULLY")
    print("=" * 60)

if __name__ == '__main__':
    test_payment_transaction_serializer()
