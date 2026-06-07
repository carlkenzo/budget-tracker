"""
Manual test script to verify payment transaction signals work correctly.
This tests that creating/updating/deleting transactions automatically updates parent payments.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from api.models import Payment, PaymentTransaction, PaymentEvent, Student
from django.contrib.auth.models import User
from datetime import date
from decimal import Decimal


def test_signal_functionality():
    """Test that signals automatically update payment records."""
    print("\n" + "="*80)
    print("TESTING PAYMENT TRANSACTION SIGNALS")
    print("="*80)
    
    # Get or create test data
    try:
        student = Student.objects.first()
        payment_event = PaymentEvent.objects.first()
        user = User.objects.first()
        
        if not student or not payment_event or not user:
            print("❌ ERROR: Missing required test data (student, payment_event, or user)")
            return False
        
        print(f"\n✓ Using student: {student.full_name}")
        print(f"✓ Using payment event: {payment_event.event_name}")
        print(f"✓ Using user: {user.username}")
        
        # Delete any existing test payment for this combination
        existing_payment = Payment.objects.filter(
            payment_event=payment_event,
            student=student
        ).first()
        if existing_payment:
            print(f"\n⚠ Deleting existing payment ID {existing_payment.id} for this student/event combination")
            existing_payment.delete()
        
        # Create a test payment
        print("\n" + "-"*80)
        print("TEST 1: Creating a new payment record")
        print("-"*80)
        
        payment = Payment.objects.create(
            payment_event=payment_event,
            student=student,
            total_amount_due=Decimal('1500.00'),
            notes="Test payment for signal verification"
        )
        
        print(f"✓ Created payment ID: {payment.id}")
        print(f"  Total Amount Due: ${payment.total_amount_due}")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('0.00'), "Initial amount_paid should be 0"
        assert payment.remaining_balance == Decimal('1500.00'), "Initial remaining_balance should equal total_amount_due"
        assert payment.status == 'pending', "Initial status should be 'pending'"
        print("✓ Initial payment state is correct")
        
        # Test 1: Create first transaction
        print("\n" + "-"*80)
        print("TEST 2: Creating first transaction (partial payment)")
        print("-"*80)
        
        transaction1 = PaymentTransaction.objects.create(
            payment=payment,
            amount_paid=Decimal('500.00'),
            payment_date=date.today(),
            payment_method='cash',
            reference_number='TEST-TXN-001',
            remarks='First installment',
            created_by=user
        )
        
        print(f"✓ Created transaction ID: {transaction1.id}")
        print(f"  Amount: ${transaction1.amount_paid}")
        print(f"  Method: {transaction1.payment_method}")
        
        # Refresh payment from database
        payment.refresh_from_db()
        
        print(f"\n✓ Payment automatically updated:")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('500.00'), "Amount paid should be 500.00"
        assert payment.remaining_balance == Decimal('1000.00'), "Remaining balance should be 1000.00"
        assert payment.status == 'partially_paid', "Status should be 'partially_paid'"
        print("✓ Signal correctly updated payment after first transaction")
        
        # Test 2: Create second transaction
        print("\n" + "-"*80)
        print("TEST 3: Creating second transaction (another partial payment)")
        print("-"*80)
        
        transaction2 = PaymentTransaction.objects.create(
            payment=payment,
            amount_paid=Decimal('700.00'),
            payment_date=date.today(),
            payment_method='bank_transfer',
            reference_number='TEST-TXN-002',
            remarks='Second installment',
            created_by=user
        )
        
        print(f"✓ Created transaction ID: {transaction2.id}")
        print(f"  Amount: ${transaction2.amount_paid}")
        
        payment.refresh_from_db()
        
        print(f"\n✓ Payment automatically updated:")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('1200.00'), "Amount paid should be 1200.00"
        assert payment.remaining_balance == Decimal('300.00'), "Remaining balance should be 300.00"
        assert payment.status == 'partially_paid', "Status should still be 'partially_paid'"
        print("✓ Signal correctly updated payment after second transaction")
        
        # Test 3: Create final transaction (full payment)
        print("\n" + "-"*80)
        print("TEST 4: Creating final transaction (completing payment)")
        print("-"*80)
        
        transaction3 = PaymentTransaction.objects.create(
            payment=payment,
            amount_paid=Decimal('300.00'),
            payment_date=date.today(),
            payment_method='online_payment',
            reference_number='TEST-TXN-003',
            remarks='Final payment',
            created_by=user
        )
        
        print(f"✓ Created transaction ID: {transaction3.id}")
        print(f"  Amount: ${transaction3.amount_paid}")
        
        payment.refresh_from_db()
        
        print(f"\n✓ Payment automatically updated:")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('1500.00'), "Amount paid should be 1500.00"
        assert payment.remaining_balance == Decimal('0.00'), "Remaining balance should be 0.00"
        assert payment.status == 'paid', "Status should be 'paid'"
        print("✓ Signal correctly updated payment to 'paid' status")
        
        # Test 4: Delete a transaction
        print("\n" + "-"*80)
        print("TEST 5: Deleting a transaction (testing delete signal)")
        print("-"*80)
        
        print(f"Deleting transaction ID: {transaction2.id} (${transaction2.amount_paid})")
        transaction2.delete()
        
        payment.refresh_from_db()
        
        print(f"\n✓ Payment automatically updated after deletion:")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('800.00'), "Amount paid should be 800.00 after deletion"
        assert payment.remaining_balance == Decimal('700.00'), "Remaining balance should be 700.00"
        assert payment.status == 'partially_paid', "Status should be 'partially_paid' after deletion"
        print("✓ Signal correctly updated payment after transaction deletion")
        
        # Test 5: Update a transaction
        print("\n" + "-"*80)
        print("TEST 6: Updating a transaction amount (testing update signal)")
        print("-"*80)
        
        print(f"Updating transaction ID: {transaction1.id}")
        print(f"  Old amount: ${transaction1.amount_paid}")
        transaction1.amount_paid = Decimal('600.00')
        transaction1.save()
        print(f"  New amount: ${transaction1.amount_paid}")
        
        payment.refresh_from_db()
        
        print(f"\n✓ Payment automatically updated after transaction update:")
        print(f"  Amount Paid: ${payment.amount_paid}")
        print(f"  Remaining Balance: ${payment.remaining_balance}")
        print(f"  Status: {payment.status}")
        
        assert payment.amount_paid == Decimal('900.00'), "Amount paid should be 900.00 after update"
        assert payment.remaining_balance == Decimal('600.00'), "Remaining balance should be 600.00"
        assert payment.status == 'partially_paid', "Status should be 'partially_paid'"
        print("✓ Signal correctly updated payment after transaction update")
        
        # Cleanup
        print("\n" + "-"*80)
        print("CLEANUP: Deleting test data")
        print("-"*80)
        payment.delete()  # This will cascade delete all transactions
        print("✓ Test payment and transactions deleted")
        
        print("\n" + "="*80)
        print("✅ ALL SIGNAL TESTS PASSED SUCCESSFULLY!")
        print("="*80)
        return True
        
    except Exception as e:
        print(f"\n❌ ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == '__main__':
    success = test_signal_functionality()
    exit(0 if success else 1)
