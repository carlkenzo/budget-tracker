"""
Comprehensive verification script for Payment Transactions feature migration.
This script verifies that all database changes have been applied correctly.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.db import connection
from api.models import Payment, PaymentTransaction, PaymentEvent, Student
from django.contrib.auth.models import User


def verify_migrations():
    """Verify all migrations have been applied."""
    print("\n" + "="*80)
    print("MIGRATION VERIFICATION REPORT")
    print("="*80)
    
    cursor = connection.cursor()
    
    # Check Payment table structure
    print("\n" + "-"*80)
    print("1. PAYMENT TABLE STRUCTURE")
    print("-"*80)
    
    cursor.execute("DESCRIBE payments")
    columns = {col[0]: col[1] for col in cursor.fetchall()}
    
    required_columns = {
        'id': 'bigint',
        'payment_event_id': 'bigint',
        'student_id': 'bigint',
        'total_amount_due': 'decimal',
        'amount_paid': 'decimal',
        'remaining_balance': 'decimal',
        'status': 'varchar',
        'notes': 'longtext',
        'created_at': 'datetime',
        'updated_at': 'datetime'
    }
    
    print("\nRequired columns:")
    all_present = True
    for col_name, col_type in required_columns.items():
        if col_name in columns:
            actual_type = columns[col_name]
            status = "✓" if col_type in actual_type else "⚠"
            print(f"  {status} {col_name}: {actual_type}")
        else:
            print(f"  ❌ {col_name}: MISSING")
            all_present = False
    
    # Check removed columns
    removed_columns = ['amount', 'payment_date', 'payment_method', 'reference_number']
    print("\nRemoved columns (should not exist):")
    for col_name in removed_columns:
        if col_name not in columns:
            print(f"  ✓ {col_name}: Correctly removed")
        else:
            print(f"  ❌ {col_name}: Still exists (should be removed)")
            all_present = False
    
    # Check Payment indexes
    print("\n" + "-"*80)
    print("2. PAYMENT TABLE INDEXES")
    print("-"*80)
    
    cursor.execute("SHOW INDEX FROM payments")
    indexes = cursor.fetchall()
    index_names = set(idx[2] for idx in indexes)
    
    required_indexes = [
        'PRIMARY',
        'payments_payment_event_id_student_id_b36e0ee0_uniq',  # unique_together
        'payments_status_d621e5_idx',  # status index
        'payments_payment_student_idx',  # payment_event + student
        'payments_student_idx'  # student index
    ]
    
    print("\nRequired indexes:")
    for idx_name in required_indexes:
        if idx_name in index_names:
            print(f"  ✓ {idx_name}")
        else:
            print(f"  ❌ {idx_name}: MISSING")
            all_present = False
    
    # Check PaymentTransaction table
    print("\n" + "-"*80)
    print("3. PAYMENT_TRANSACTIONS TABLE STRUCTURE")
    print("-"*80)
    
    cursor.execute("DESCRIBE payment_transactions")
    columns = {col[0]: col[1] for col in cursor.fetchall()}
    
    required_columns = {
        'id': 'bigint',
        'payment_id': 'bigint',
        'amount_paid': 'decimal',
        'payment_date': 'date',
        'payment_method': 'varchar',
        'reference_number': 'varchar',
        'remarks': 'longtext',
        'created_by_id': 'int',
        'created_at': 'datetime',
        'updated_at': 'datetime'
    }
    
    print("\nRequired columns:")
    for col_name, col_type in required_columns.items():
        if col_name in columns:
            actual_type = columns[col_name]
            status = "✓" if col_type in actual_type else "⚠"
            print(f"  {status} {col_name}: {actual_type}")
        else:
            print(f"  ❌ {col_name}: MISSING")
            all_present = False
    
    # Check PaymentTransaction indexes
    print("\n" + "-"*80)
    print("4. PAYMENT_TRANSACTIONS TABLE INDEXES")
    print("-"*80)
    
    cursor.execute("SHOW INDEX FROM payment_transactions")
    indexes = cursor.fetchall()
    index_names = set(idx[2] for idx in indexes)
    
    required_indexes = [
        'PRIMARY',
        'reference_number',  # unique constraint
        'payment_trx_payment_date_idx',  # payment + payment_date
        'payment_trx_date_idx',  # payment_date
        'payment_trx_ref_idx'  # reference_number
    ]
    
    print("\nRequired indexes:")
    for idx_name in required_indexes:
        if idx_name in index_names:
            print(f"  ✓ {idx_name}")
        else:
            print(f"  ❌ {idx_name}: MISSING")
            all_present = False
    
    # Check foreign key constraints
    print("\n" + "-"*80)
    print("5. FOREIGN KEY CONSTRAINTS")
    print("-"*80)
    
    cursor.execute("""
        SELECT 
            CONSTRAINT_NAME,
            TABLE_NAME,
            COLUMN_NAME,
            REFERENCED_TABLE_NAME,
            REFERENCED_COLUMN_NAME
        FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME IN ('payments', 'payment_transactions')
        AND REFERENCED_TABLE_NAME IS NOT NULL
    """)
    
    fk_constraints = cursor.fetchall()
    
    print("\nPayment table foreign keys:")
    payment_fks = [fk for fk in fk_constraints if fk[1] == 'payments']
    for fk in payment_fks:
        print(f"  ✓ {fk[2]} -> {fk[3]}.{fk[4]}")
    
    print("\nPaymentTransaction table foreign keys:")
    transaction_fks = [fk for fk in fk_constraints if fk[1] == 'payment_transactions']
    for fk in transaction_fks:
        print(f"  ✓ {fk[2]} -> {fk[3]}.{fk[4]}")
    
    # Check model functionality
    print("\n" + "-"*80)
    print("6. MODEL FUNCTIONALITY")
    print("-"*80)
    
    print("\nPayment model methods:")
    payment_methods = ['calculate_remaining_balance', 'update_status', 'save']
    for method in payment_methods:
        if hasattr(Payment, method):
            print(f"  ✓ {method}()")
        else:
            print(f"  ❌ {method}(): MISSING")
            all_present = False
    
    print("\nPayment model fields:")
    payment_fields = ['payment_event', 'student', 'total_amount_due', 'amount_paid', 
                     'remaining_balance', 'status', 'notes']
    for field in payment_fields:
        if hasattr(Payment, field):
            print(f"  ✓ {field}")
        else:
            print(f"  ❌ {field}: MISSING")
            all_present = False
    
    print("\nPaymentTransaction model fields:")
    transaction_fields = ['payment', 'amount_paid', 'payment_date', 'payment_method',
                         'reference_number', 'remarks', 'created_by']
    for field in transaction_fields:
        if hasattr(PaymentTransaction, field):
            print(f"  ✓ {field}")
        else:
            print(f"  ❌ {field}: MISSING")
            all_present = False
    
    # Check signal registration
    print("\n" + "-"*80)
    print("7. SIGNAL REGISTRATION")
    print("-"*80)
    
    from django.db.models import signals
    
    # Check if signals are connected
    post_save_receivers = signals.post_save.receivers
    post_delete_receivers = signals.post_delete.receivers
    
    has_save_signal = any(
        'update_payment_on_transaction_create' in str(receiver)
        for receiver in post_save_receivers
    )
    has_delete_signal = any(
        'update_payment_on_transaction_delete' in str(receiver)
        for receiver in post_delete_receivers
    )
    
    if has_save_signal:
        print("  ✓ post_save signal for PaymentTransaction registered")
    else:
        print("  ❌ post_save signal for PaymentTransaction NOT registered")
        all_present = False
    
    if has_delete_signal:
        print("  ✓ post_delete signal for PaymentTransaction registered")
    else:
        print("  ❌ post_delete signal for PaymentTransaction NOT registered")
        all_present = False
    
    # Check data integrity
    print("\n" + "-"*80)
    print("8. DATA INTEGRITY CHECK")
    print("-"*80)
    
    total_payments = Payment.objects.count()
    payments_with_event = Payment.objects.filter(payment_event__isnull=False).count()
    total_transactions = PaymentTransaction.objects.count()
    
    print(f"\n  Total payments: {total_payments}")
    print(f"  Payments with payment_event: {payments_with_event}")
    print(f"  Total transactions: {total_transactions}")
    
    if total_payments == payments_with_event:
        print("  ✓ All payments have a payment_event (required field working)")
    else:
        print(f"  ❌ {total_payments - payments_with_event} payments missing payment_event")
        all_present = False
    
    # Final summary
    print("\n" + "="*80)
    if all_present:
        print("✅ ALL MIGRATION CHECKS PASSED!")
        print("The Payment Transactions feature has been successfully migrated.")
    else:
        print("⚠ SOME CHECKS FAILED!")
        print("Please review the issues above.")
    print("="*80 + "\n")
    
    return all_present


if __name__ == '__main__':
    success = verify_migrations()
    exit(0 if success else 1)
