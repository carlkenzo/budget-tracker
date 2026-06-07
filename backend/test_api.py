"""
Script to test the students API endpoint.
"""
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

def test_students_api():
    """Test the students API endpoint."""
    # Get a user
    user = User.objects.first()
    if not user:
        print("No user found!")
        return
    
    # Create API client
    client = APIClient()
    
    # Generate token
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)
    
    # Set authentication
    client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
    
    # Make request
    response = client.get('/api/students/')
    
    print(f"Status Code: {response.status_code}")
    print(f"Response Type: {type(response.data)}")
    
    if isinstance(response.data, dict):
        print(f"Response Keys: {response.data.keys()}")
        if 'results' in response.data:
            print(f"Number of students in 'results': {len(response.data['results'])}")
            print(f"Total count: {response.data.get('count', 'N/A')}")
        else:
            print(f"Number of students: {len(response.data)}")
    elif isinstance(response.data, list):
        print(f"Number of students: {len(response.data)}")
    
    print(f"\nFirst student: {response.data[0] if isinstance(response.data, list) else response.data.get('results', [{}])[0]}")

if __name__ == "__main__":
    test_students_api()
