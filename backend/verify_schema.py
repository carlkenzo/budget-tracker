"""Script to verify database schema after migrations."""
import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.db import connection

def verify_schema():
    """Verify the database schema."""
    with connection.cursor() as cursor:
        # Check Payment table structure
        print("=" * 60)
        print("PAYMENT TABLE STRUCTURE")
        print("=" * 60)
        cursor.execute("DESCRIBE payments")
        for row in cursor.fetchall():
            print(f"{row[0]:<25} {row[1]:<20} {row[2]:<10} {row[3]:<10}")
        
        print("\n" + "=" * 60)
        print("PAYMENT TABLE INDEXES")
        print("=" * 60)
        cursor.execute("SHOW INDEX FROM payments")
        for row in cursor.fetchall():
            print(f"Index: {row[2]:<30} Column: {row[4]:<20} Unique: {row[1] == 0}")
        
        # Check PaymentTransaction table structure
        print("\n" + "=" * 60)
        print("PAYMENT_TRANSACTIONS TABLE STRUCTURE")
        print("=" * 60)
        cursor.execute("DESCRIBE payment_transactions")
        for row in cursor.fetchall():
            print(f"{row[0]:<25} {row[1]:<20} {row[2]:<10} {row[3]:<10}")
        
        print("\n" + "=" * 60)
        print("PAYMENT_TRANSACTIONS TABLE INDEXES")
        print("=" * 60)
        cursor.execute("SHOW INDEX FROM payment_transactions")
        for row in cursor.fetchall():
            print(f"Index: {row[2]:<30} Column: {row[4]:<20} Unique: {row[1] == 0}")
        
        # Check foreign key constraints
        print("\n" + "=" * 60)
        print("FOREIGN KEY CONSTRAINTS")
        print("=" * 60)
        cursor.execute("""
            SELECT 
                TABLE_NAME,
                COLUMN_NAME,
                CONSTRAINT_NAME,
                REFERENCED_TABLE_NAME,
                REFERENCED_COLUMN_NAME
            FROM
                INFORMATION_SCHEMA.KEY_COLUMN_USAGE
            WHERE
                REFERENCED_TABLE_SCHEMA = 'budget_tracker_db'
                AND TABLE_NAME IN ('payments', 'payment_transactions')
            ORDER BY TABLE_NAME, COLUMN_NAME
        """)
        for row in cursor.fetchall():
            print(f"{row[0]:<25} {row[1]:<25} -> {row[3]:<25} {row[4]:<20}")
        
        print("\n" + "=" * 60)
        print("VERIFICATION COMPLETE")
        print("=" * 60)

if __name__ == '__main__':
    verify_schema()
