"""
Script to check if there are any users in the database.
"""
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User

def check_users():
    """Check users in the database."""
    total = User.objects.count()
    print(f"Total users in database: {total}")
    
    if total > 0:
        print("\nUsers:")
        for user in User.objects.all():
            status = "Superuser" if user.is_superuser else "Regular user"
            print(f"  - {user.username} ({user.email}) - {status}")
    else:
        print("\nNo users found! You need to create a superuser.")
        print("Run: python manage.py createsuperuser")

if __name__ == "__main__":
    check_users()
