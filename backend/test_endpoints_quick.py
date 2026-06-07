"""Quick test to verify update-payment and bulk-update endpoints are accessible."""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from django.urls import get_resolver
from django.urls.resolvers import URLPattern, URLResolver

def list_urls(urlpatterns, prefix=''):
    """Recursively list all URL patterns."""
    urls = []
    for pattern in urlpatterns:
        if isinstance(pattern, URLResolver):
            urls.extend(list_urls(pattern.url_patterns, prefix + str(pattern.pattern)))
        elif isinstance(pattern, URLPattern):
            urls.append(prefix + str(pattern.pattern))
    return urls

# Get all URLs
resolver = get_resolver()
all_urls = list_urls(resolver.url_patterns)

# Filter for payment-event-records endpoints
print("=" * 80)
print("PAYMENT EVENT RECORD ENDPOINTS")
print("=" * 80)

relevant_urls = [url for url in all_urls if 'payment-event-record' in url]
for url in sorted(relevant_urls):
    print(f"  {url}")

print("\n" + "=" * 80)
print("CHECKING SPECIFIC ENDPOINTS")
print("=" * 80)

# Check for update-payment endpoint
update_payment_urls = [url for url in all_urls if 'update-payment' in url or 'update_payment' in url]
if update_payment_urls:
    print("✓ update-payment endpoint found:")
    for url in update_payment_urls:
        print(f"  {url}")
else:
    print("✗ update-payment endpoint NOT found")

# Check for bulk-update endpoint
bulk_update_urls = [url for url in all_urls if 'bulk-update' in url or 'bulk_update' in url]
if bulk_update_urls:
    print("\n✓ bulk-update endpoint found:")
    for url in bulk_update_urls:
        print(f"  {url}")
else:
    print("\n✗ bulk-update endpoint NOT found")

# Check for export endpoint
export_urls = [url for url in all_urls if 'export' in url]
if export_urls:
    print("\n✓ export endpoint found:")
    for url in export_urls:
        print(f"  {url}")
else:
    print("\n✗ export endpoint NOT found")

print("\n" + "=" * 80)
