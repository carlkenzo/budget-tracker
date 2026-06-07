"""
Script to clear all student records from the database.
"""
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from api.models import Student

def clear_students():
    """Delete all student records from the database."""
    count = Student.objects.count()
    Student.objects.all().delete()
    print(f"Deleted {count} student records from the database.")

if __name__ == "__main__":
    print("Clearing all student records...")
    clear_students()
    print("Done!")
