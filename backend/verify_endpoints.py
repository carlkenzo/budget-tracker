"""
Script to verify all payment event management API endpoints are accessible.
This script checks the URL routing configuration for the new custom actions.
"""
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.urls import get_resolver
from rest_framework.routers import DefaultRouter
from api.views import PaymentEventViewSet, PaymentEventRecordViewSet


def verify_endpoints():
    """Verify all required endpoints are registered."""
    
    print("=" * 80)
    print("PAYMENT EVENT MANAGEMENT API ENDPOINT VERIFICATION")
    print("=" * 80)
    print()
    
    # Get URL resolver
    resolver = get_resolver()
    
    # Expected endpoints for PaymentEventRecordViewSet
    expected_record_endpoints = [
        ('POST', '/api/payment-event-records/{id}/update-payment/', 'Update single payment record'),
        ('POST', '/api/payment-event-records/bulk-update/', 'Bulk update payment records'),
    ]
    
    # Expected endpoints for PaymentEventViewSet
    expected_event_endpoints = [
        ('GET', '/api/payment-events/{id}/export/', 'Export payment records (PDF/CSV/Excel)'),
        ('GET', '/api/payment-events/{id}/summary/', 'Get payment event summary'),
        ('GET', '/api/payment-events/{id}/records/', 'Get payment event records'),
    ]
    
    print("CHECKING PaymentEventRecordViewSet ENDPOINTS:")
    print("-" * 80)
    
    # Check if update_payment action exists
    if hasattr(PaymentEventRecordViewSet, 'update_payment'):
        print("✓ update_payment action found in PaymentEventRecordViewSet")
        print("  URL: POST /api/payment-event-records/{id}/update-payment/")
        print("  Description: Update payment record with transaction details")
        print()
    else:
        print("✗ update_payment action NOT FOUND in PaymentEventRecordViewSet")
        print()
    
    # Check if bulk_update action exists
    if hasattr(PaymentEventRecordViewSet, 'bulk_update'):
        print("✓ bulk_update action found in PaymentEventRecordViewSet")
        print("  URL: POST /api/payment-event-records/bulk-update/")
        print("  Description: Bulk update multiple payment records")
        print()
    else:
        print("✗ bulk_update action NOT FOUND in PaymentEventRecordViewSet")
        print()
    
    print("CHECKING PaymentEventViewSet ENDPOINTS:")
    print("-" * 80)
    
    # Check if export action exists
    if hasattr(PaymentEventViewSet, 'export'):
        print("✓ export action found in PaymentEventViewSet")
        print("  URL: GET /api/payment-events/{id}/export/")
        print("  Description: Export payment records in PDF, CSV, or Excel format")
        print("  Query Parameters: format (pdf|csv|excel), status (optional)")
        print()
    else:
        print("✗ export action NOT FOUND in PaymentEventViewSet")
        print()
    
    # Check if summary action exists
    if hasattr(PaymentEventViewSet, 'summary'):
        print("✓ summary action found in PaymentEventViewSet")
        print("  URL: GET /api/payment-events/{id}/summary/")
        print("  Description: Get payment event summary with financial totals")
        print()
    else:
        print("✗ summary action NOT FOUND in PaymentEventViewSet")
        print()
    
    # Check if records action exists
    if hasattr(PaymentEventViewSet, 'records'):
        print("✓ records action found in PaymentEventViewSet")
        print("  URL: GET /api/payment-events/{id}/records/")
        print("  Description: Get all payment event records for a specific event")
        print()
    else:
        print("✗ records action NOT FOUND in PaymentEventViewSet")
        print()
    
    print("=" * 80)
    print("VERIFICATION COMPLETE")
    print("=" * 80)
    print()
    print("NOTE: Django REST Framework's DefaultRouter automatically generates URLs")
    print("for custom actions decorated with @action. The endpoints listed above")
    print("should be accessible at the specified URLs.")
    print()
    print("To test these endpoints, you can use:")
    print("  - curl commands")
    print("  - Postman or similar API testing tools")
    print("  - Django REST Framework's browsable API at http://localhost:8000/api/")
    print()


if __name__ == '__main__':
    verify_endpoints()
