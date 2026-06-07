# CSV Export Fix Summary

## Changes Made

### 1. Frontend - ExportDropdown Component
**File:** `frontend/src/components/ExportDropdown.jsx`

**Changes:**
- Removed PDF and Excel export options
- Simplified component from dropdown to direct button
- Changed button text to "Export CSV"
- Removed unused imports (useRef, useEffect)
- Streamlined the export logic to only handle CSV format

### 2. Backend - Export Endpoint
**Status:** Already implemented correctly

The backend export endpoint at `/api/payment-events/{id}/export/` is properly implemented and supports CSV format.

## How to Test

### 1. Start the Backend Server
```bash
cd backend
python manage.py runserver
```

### 2. Start the Frontend Server
```bash
cd frontend
npm run dev
```

### 3. Test the Export
1. Navigate to a Payment Event detail page (e.g., `http://localhost:5173/payment-events/12`)
2. Click the "Export CSV" button
3. A CSV file should download with the payment records

## Troubleshooting

### If you see "The requested resource was not found" errors:

1. **Check if Django server is running:**
   - Open `http://localhost:8000/api/payment-events/` in your browser
   - You should see a JSON response with payment events
   - If you get a connection error, the Django server is not running

2. **Check the API URL configuration:**
   - File: `frontend/.env`
   - Should contain: `VITE_API_URL=http://localhost:8000/api`

3. **Verify the payment event exists:**
   ```bash
   cd backend
   python test_export_endpoint.py
   ```
   This will show you available payment events and their IDs.

4. **Test the export endpoint directly:**
   - Open in browser: `http://localhost:8000/api/payment-events/12/export/?format=csv`
   - Replace `12` with your actual payment event ID
   - You should get a CSV file download

### If CSV downloads but is empty:

1. Check if the payment event has records:
   ```bash
   cd backend
   python test_export_endpoint.py
   ```

2. Verify records exist in the database for that payment event

## API Endpoint Details

**Endpoint:** `GET /api/payment-events/{id}/export/`

**Query Parameters:**
- `format` (required): Must be "csv"
- `status` (optional): Filter by status (pending, partially_paid, completed, failed, cancelled)

**Example:**
```
GET http://localhost:8000/api/payment-events/12/export/?format=csv
GET http://localhost:8000/api/payment-events/12/export/?format=csv&status=pending
```

**Response:**
- Content-Type: `text/csv`
- Content-Disposition: `attachment; filename="payment-event-{name}-{date}.csv"`
- Body: CSV file with payment records

## CSV Format

The exported CSV includes the following columns:
1. Student ID
2. Full Name
3. Year Level
4. Amount Due
5. Amount Paid
6. Remaining Balance
7. Status
8. Due Date

## Next Steps

1. **Start both servers** (backend and frontend)
2. **Navigate to a payment event** detail page
3. **Click "Export CSV"** button
4. **Verify the download** works correctly

If you continue to see errors, please:
1. Check the browser console for error messages
2. Check the Django server terminal for error logs
3. Verify both servers are running on the correct ports (Django on 8000, Vite on 5173)
