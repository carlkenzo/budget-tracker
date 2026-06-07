"""
Script to create a superuser for testing purposes.
Run with: python manage.py shell < create_superuser.py
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User

# Check if superuser already exists
if User.objects.filter(username='admin').exists():
    print("Superuser 'admin' already exists.")
else:
    # Create superuser
    User.objects.create_superuser(
        username='admin',
        email='admin@budgettracker.com',
        password='admin123',
        first_name='Admin',
        last_name='User'
    )
    print("Superuser 'admin' created successfully!")
    print("Username: admin")
    print("Password: admin123")
