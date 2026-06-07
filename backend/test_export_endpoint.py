"""Test script to verify export endpoint functionality."""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from api.models import PaymentEvent, PaymentEventRecord
from api.services import ExportService

print("=" * 80)
print("TESTING EXPORT FUNCTIONALITY")
print("=" * 80)

# Get first payment event
payment_events = PaymentEvent.objects.all()
if not payment_events.exists():
    print("✗ No payment events found in database")
    print("  Please create a payment event first")
    exit(1)

payment_event = payment_events.first()
print(f"\n✓ Found payment event: {payment_event.event_name} (ID: {payment_event.id})")

# Get records for this event
records = PaymentEventRecord.objects.filter(payment_event=payment_event)
record_count = records.count()
print(f"✓ Found {record_count} payment records")

if record_count == 0:
    print("  Warning: No records to export")
else:
    # Test CSV generation
    print("\nTesting CSV generation...")
    try:
        csv_content = ExportService.generate_csv(payment_event, list(records))
        print(f"✓ CSV generated successfully")
        print(f"  Size: {len(csv_content)} bytes")
        print(f"  First 200 characters:")
        print(f"  {csv_content[:200].decode('utf-8')}")
    except Exception as e:
        print(f"✗ CSV generation failed: {str(e)}")
        import traceback
        traceback.print_exc()

print("\n" + "=" * 80)
print("EXPORT ENDPOINT URL")
print("=" * 80)
print(f"URL: /api/payment-events/{payment_event.id}/export/?format=csv")
print(f"Full URL: http://localhost:5173/api/payment-events/{payment_event.id}/export/?format=csv")
print("=" * 80)
