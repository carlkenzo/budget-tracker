"""
Script to list all registered URL patterns in the Django application.
This helps verify that all endpoints are properly configured.
"""
import os
import sys
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.urls import get_resolver
from django.urls.resolvers import URLPattern, URLResolver


def list_urls(urlpatterns, prefix=''):
    """Recursively list all URL patterns."""
    urls = []
    for pattern in urlpatterns:
        if isinstance(pattern, URLResolver):
            # Recursively get URLs from included URLconf
            urls.extend(list_urls(pattern.url_patterns, prefix + str(pattern.pattern)))
        elif isinstance(pattern, URLPattern):
            # Add the URL pattern
            url = prefix + str(pattern.pattern)
            name = pattern.name or ''
            urls.append((url, name))
    return urls


def main():
    """Main function to display all URLs."""
    print("=" * 100)
    print("REGISTERED URL PATTERNS")
    print("=" * 100)
    print()
    
    resolver = get_resolver()
    all_urls = list_urls(resolver.url_patterns)
    
    # Filter for payment-event and payment-event-record URLs
    payment_urls = [url for url in all_urls if 'payment-event' in url[0]]
    
    print("PAYMENT EVENT MANAGEMENT ENDPOINTS:")
    print("-" * 100)
    print()
    
    # Group by endpoint type
    event_urls = [url for url in payment_urls if 'payment-events' in url[0] and 'payment-event-records' not in url[0]]
    record_urls = [url for url in payment_urls if 'payment-event-records' in url[0]]
    
    print("PaymentEvent Endpoints:")
    print("-" * 100)
    for url, name in sorted(event_urls):
        print(f"  {url:<70} {name}")
    
    print()
    print("PaymentEventRecord Endpoints:")
    print("-" * 100)
    for url, name in sorted(record_urls):
        print(f"  {url:<70} {name}")
    
    print()
    print("=" * 100)
    print(f"Total Payment Event Management URLs: {len(payment_urls)}")
    print("=" * 100)
    print()
    
    # Verify specific endpoints
    print("VERIFICATION OF REQUIRED ENDPOINTS:")
    print("-" * 100)
    
    required_endpoints = [
        ('api/payment-event-records/<int:pk>/update-payment/', 'Update payment record'),
        ('api/payment-event-records/bulk-update/', 'Bulk update payment records'),
        ('api/payment-events/<int:pk>/export/', 'Export payment records'),
        ('api/payment-events/<int:pk>/summary/', 'Get payment event summary'),
        ('api/payment-events/<int:pk>/records/', 'Get payment event records'),
    ]
    
    all_url_strings = [url[0] for url in all_urls]
    
    for endpoint, description in required_endpoints:
        # Check if endpoint pattern exists (with some flexibility for regex patterns)
        found = any(endpoint.replace('<int:pk>', r'\d+').replace('/', '') in url.replace('^', '').replace('$', '').replace('/', '') 
                   for url in all_url_strings)
        
        status = "✓" if found else "✗"
        print(f"{status} {endpoint:<60} - {description}")
    
    print()


if __name__ == '__main__':
    main()
