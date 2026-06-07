"""
Script to verify students are in the database.
"""
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from api.models import Student

def check_students():
    """Check how many students are in the database."""
    total = Student.objects.count()
    print(f"Total students in database: {total}")
    
    if total > 0:
        print("\nFirst 5 students:")
        for student in Student.objects.all()[:5]:
            print(f"  - {student.full_name} ({student.year_level})")
        
        print("\nStudents by year level:")
        for year in ['1st Year', '2nd Year', '3rd Year', '4th Year']:
            count = Student.objects.filter(year_level=year).count()
            print(f"  {year}: {count} students")
    else:
        print("No students found in database!")

if __name__ == "__main__":
    check_students()
