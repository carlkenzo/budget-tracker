# URL Routing Reference - Payment Event Management

This document provides a quick reference for all URL patterns related to Payment Event Management.

## URL Configuration

The URL routing is configured in `backend/api/urls.py` using Django REST Framework's `DefaultRouter`.

```python
from rest_framework.routers import DefaultRouter
from .views import PaymentEventViewSet, PaymentEventRecordViewSet

router = DefaultRouter()
router.register(r'payment-events', PaymentEventViewSet, basename='payment-event')
router.register(r'payment-event-records', PaymentEventRecordViewSet, basename='payment-event-record')
```

## How DefaultRouter Works

Django REST Framework's `DefaultRouter` automatically generates URL patterns for:

1. **Standard CRUD operations** (list, create, retrieve, update, delete)
2. **Custom actions** decorated with `@action`

### URL Pattern Generation Rules

- **List actions** (detail=False): `/api/{resource}/{action_name}/`
- **Detail actions** (detail=True): `/api/{resource}/{id}/{action_name}/`
- Action names use **underscores** in URLs (e.g., `update_payment` not `update-payment`)

## Payment Event Endpoints

### Standard CRUD Operations

| Method | URL | Description | View Method |
|--------|-----|-------------|-------------|
| GET | `/api/payment-events/` | List all payment events | `list()` |
| POST | `/api/payment-events/` | Create new payment event | `create()` |
| GET | `/api/payment-events/{id}/` | Get payment event details | `retrieve()` |
| PUT | `/api/payment-events/{id}/` | Update payment event | `update()` |
| PATCH | `/api/payment-events/{id}/` | Partial update payment event | `partial_update()` |
| DELETE | `/api/payment-events/{id}/` | Delete payment event | `destroy()` |

### Custom Actions

| Method | URL | Description | View Method | Requirements |
|--------|-----|-------------|-------------|--------------|
| GET | `/api/payment-events/{id}/records/` | Get all records for event | `records()` | 1.6 |
| GET | `/api/payment-events/{id}/summary/` | Get event summary with stats | `summary()` | 2.4, 2.5 |
| GET | `/api/payment-events/{id}/export/` | Export records (PDF/CSV/Excel) | `export()` | 3.7 |

**Query Parameters for export:**
- `format` (required): pdf, csv, or excel
- `status` (optional): Filter by status

**Example:**
```
GET /api/payment-events/1/export/?format=pdf&status=partially_paid
```

## Payment Event Record Endpoints

### Standard CRUD Operations

| Method | URL | Description | View Method |
|--------|-----|-------------|-------------|
| GET | `/api/payment-event-records/` | List all records | `list()` |
| POST | `/api/payment-event-records/` | Create new record | `create()` |
| GET | `/api/payment-event-records/{id}/` | Get record details | `retrieve()` |
| PUT | `/api/payment-event-records/{id}/` | Update record | `update()` |
| PATCH | `/api/payment-event-records/{id}/` | Partial update record | `partial_update()` |
| DELETE | `/api/payment-event-records/{id}/` | Delete record | `destroy()` |

### Custom Actions

| Method | URL | Description | View Method | Requirements |
|--------|-----|-------------|-------------|--------------|
| POST | `/api/payment-event-records/{id}/mark_paid/` | Mark record as paid | `mark_paid()` | - |
| POST | `/api/payment-event-records/{id}/update_payment/` | Update payment with transaction | `update_payment()` | 1.6 |
| POST | `/api/payment-event-records/bulk_update/` | Bulk update multiple records | `bulk_update()` | 5.7 |

## URL Pattern Details

### Generated URL Patterns

The DefaultRouter generates the following URL patterns (shown with regex):

#### PaymentEvent URLs:
```
^api/payment-events/$                                    [name='payment-event-list']
^api/payment-events/(?P<pk>[^/.]+)/$                     [name='payment-event-detail']
^api/payment-events/(?P<pk>[^/.]+)/records/$             [name='payment-event-records']
^api/payment-events/(?P<pk>[^/.]+)/summary/$             [name='payment-event-summary']
^api/payment-events/(?P<pk>[^/.]+)/export/$              [name='payment-event-export']
```

#### PaymentEventRecord URLs:
```
^api/payment-event-records/$                             [name='payment-event-record-list']
^api/payment-event-records/(?P<pk>[^/.]+)/$              [name='payment-event-record-detail']
^api/payment-event-records/(?P<pk>[^/.]+)/mark_paid/$    [name='payment-event-record-mark-paid']
^api/payment-event-records/(?P<pk>[^/.]+)/update_payment/$ [name='payment-event-record-update-payment']
^api/payment-event-records/bulk_update/$                 [name='payment-event-record-bulk-update']
```

## Verification

To verify all endpoints are accessible, run:

```bash
python backend/verify_endpoints.py
```

To list all registered URL patterns, run:

```bash
python backend/list_urls.py
```

## Testing Endpoints

### Using curl

```bash
# Get payment event summary
curl -X GET http://localhost:8000/api/payment-events/1/summary/ \
  -H "Authorization: Bearer <token>"

# Update payment record
curl -X POST http://localhost:8000/api/payment-event-records/1/update_payment/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"amount_paid": 5000, "payment_date": "2024-11-28", "payment_method": "cash"}'

# Bulk update
curl -X POST http://localhost:8000/api/payment-event-records/bulk_update/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"record_ids": [1,2,3], "update_data": {"amount_paid": 5000, "payment_date": "2024-11-28", "payment_method": "cash"}}'

# Export to PDF
curl -X GET "http://localhost:8000/api/payment-events/1/export/?format=pdf" \
  -H "Authorization: Bearer <token>" \
  -o report.pdf
```

### Using Django REST Framework Browsable API

Navigate to `http://localhost:8000/api/` in your browser to access the browsable API interface.

From there, you can:
1. Browse all available endpoints
2. View endpoint documentation
3. Test endpoints interactively
4. See request/response formats

## URL Naming Conventions

Django REST Framework uses the following naming convention for URL names:

- **List**: `{basename}-list`
- **Detail**: `{basename}-detail`
- **Custom actions**: `{basename}-{action_name}`

Examples:
- `payment-event-list`
- `payment-event-detail`
- `payment-event-export`
- `payment-event-record-update-payment`

These names can be used with Django's `reverse()` function:

```python
from django.urls import reverse

# Get URL for payment event list
url = reverse('payment-event-list')  # Returns: /api/payment-events/

# Get URL for specific payment event
url = reverse('payment-event-detail', kwargs={'pk': 1})  # Returns: /api/payment-events/1/

# Get URL for export action
url = reverse('payment-event-export', kwargs={'pk': 1})  # Returns: /api/payment-events/1/export/
```

## Notes

1. **Authentication Required**: All endpoints require JWT authentication via the `Authorization: Bearer <token>` header.

2. **Content-Type**: POST/PUT/PATCH requests must include `Content-Type: application/json` header.

3. **URL Format**: Custom action names use underscores (`update_payment`) not hyphens (`update-payment`).

4. **Query Parameters**: Use `?` for the first parameter and `&` for subsequent parameters.

5. **ID Parameter**: The `{id}` in URLs should be replaced with the actual numeric ID of the resource.

## Related Files

- **URL Configuration**: `backend/api/urls.py`
- **ViewSets**: `backend/api/views.py`
- **API Documentation**: `backend/API_DOCUMENTATION.md`
- **Verification Script**: `backend/verify_endpoints.py`
- **URL Listing Script**: `backend/list_urls.py`
