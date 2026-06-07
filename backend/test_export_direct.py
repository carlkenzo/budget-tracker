"""
Direct test of the export endpoint using Django test client.
"""
import os
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.test import Client
from django.contrib.auth import get_user_model
from api.models import PaymentEvent

User = get_user_model()

def test_export_csv():
    """Test CSV export endpoint directly."""
    
    # Get or create a test user
    user = User.objects.first()
    if not user:
        print("No users found. Please create a superuser first.")
        return
    
    # Get a payment event
    payment_event = PaymentEvent.objects.first()
    if not payment_event:
        print("No payment events found.")
        return
    
    print(f"\nTesting export for Payment Event ID: {payment_event.id}")
    print(f"Event Name: {payment_event.event_name}")
    
    # Create a test client
    client = Client()
    
    # Login the user
    client.force_login(user)
    
    # Test the export endpoint
    url = f'/api/payment-events/{payment_event.id}/export/'
    print(f"\nTesting URL: {url}?format=csv")
    
    response = client.get(url, {'format': 'csv'})
    
    print(f"Response Status Code: {response.status_code}")
    print(f"Response Content-Type: {response.get('Content-Type', 'N/A')}")
    
    if response.status_code == 200:
        print(f"Response Content-Disposition: {response.get('Content-Disposition', 'N/A')}")
        print(f"Response Content Length: {len(response.content)} bytes")
        print("\n✓ Export endpoint is working correctly!")
        
        # Show first few lines of CSV
        content = response.content.decode('utf-8')
        lines = content.split('\n')[:5]
        print("\nFirst 5 lines of CSV:")
        for line in lines:
            print(line)
    else:
        print(f"\n✗ Export failed with status {response.status_code}")
        print(f"Response content: {response.content.decode('utf-8')}")

if __name__ == '__main__':
    test_export_csv()
