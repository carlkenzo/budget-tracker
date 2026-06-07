# Quick Test Guide - Budget Tracker

## Prerequisites Check

Before running tests, ensure:
- [ ] XAMPP MySQL is running
- [ ] Database `budget_tracker_db` exists and migrations are applied
- [ ] Superuser account exists (username/password ready)
- [ ] Python dependencies installed (`pip install -r backend/requirements.txt`)
- [ ] Node dependencies installed (`npm install` in frontend directory)

## Quick Start - Automated API Tests

### Step 1: Start Backend Server
```bash
cd backend
python manage.py runserver
```

Keep this terminal running.

### Step 2: Run API Tests
Open a new terminal:
```bash
python backend/test_api_manual.py
```

**Note**: Edit `backend/test_api_manual.py` lines 9-10 to set your superuser credentials:
```python
TEST_USERNAME = "admin"  # Your superuser username
TEST_PASSWORD = "admin"  # Your superuser password
```

### Expected Output
You should see colored output with test results:
- ✓ PASS (green) - Test passed
- ✗ FAIL (red) - Test failed

Example:
```
=== Testing Authentication ===
✓ PASS - Login with invalid credentials returns 401
✓ PASS - Login with valid credentials returns tokens
✓ PASS - Protected endpoint without token returns 401
✓ PASS - Protected endpoint with token returns 200

=== Testing Student CRUD Operations ===
✓ PASS - Create student
✓ PASS - List students
✓ PASS - Retrieve student details
...
```

## Quick Start - Manual Frontend Tests

### Step 1: Start Both Servers

Terminal 1 - Backend:
```bash
cd backend
python manage.py runserver
```

Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

### Step 2: Open Browser
Navigate to: `http://localhost:5173`

### Step 3: Follow Test Checklist
Open `INTEGRATION_TEST_CHECKLIST.md` and follow the test scenarios.

## Quick Smoke Test (5 minutes)

If you just want to verify the system works:

1. **Login Test**
   - Go to `http://localhost:5173/login`
   - Enter your credentials
   - Should redirect to dashboard

2. **Create Student Test**
   - Click "Students" in navigation
   - Click "Add Student"
   - Fill in form and save
   - Student should appear in table

3. **Create Payment Test**
   - Click "Payments" in navigation
   - Click "Add Payment"
   - Select the student you just created
   - Fill in payment details and save
   - Payment should appear in table with student name

4. **Dashboard Test**
   - Click "Dashboard" in navigation
   - Should see statistics updated
   - Should see recent payment in activity list

5. **Logout Test**
   - Click "Logout" in navigation
   - Should redirect to login page
   - Try accessing `/students` directly
   - Should redirect back to login

## Troubleshooting

### API Tests Fail to Connect
**Error**: `Could not connect to http://localhost:8000`

**Solution**: 
- Ensure Django server is running
- Check if port 8000 is available
- Verify no firewall blocking

### Login Test Fails
**Error**: `Login with valid credentials FAIL`

**Solution**:
- Verify superuser exists: `python backend/manage.py createsuperuser`
- Check credentials in test script match your superuser
- Verify database is accessible

### Frontend Won't Load
**Error**: Cannot access `http://localhost:5173`

**Solution**:
- Ensure frontend server is running (`npm run dev`)
- Check if port 5173 is available
- Verify `.env` file exists in frontend directory

### CORS Errors in Browser
**Error**: CORS policy blocking requests

**Solution**:
- Check `backend/.env` has: `CORS_ALLOWED_ORIGINS=http://localhost:5173`
- Restart Django server after changing .env
- Clear browser cache

## Test Results Interpretation

### All Tests Pass ✅
System is working correctly and ready for use.

### Some Tests Fail ❌
1. Review the failed test output
2. Check the specific error messages
3. Verify data in database
4. Check server logs for errors
5. Refer to `TESTING_SUMMARY.md` for detailed troubleshooting

## Next Steps After Testing

1. **If tests pass**: System is ready for deployment
2. **If tests fail**: 
   - Document failures in `INTEGRATION_TEST_CHECKLIST.md`
   - Fix issues
   - Re-run tests
   - Repeat until all pass

## Additional Resources

- **Full Test Documentation**: `TESTING_SUMMARY.md`
- **Detailed Manual Tests**: `INTEGRATION_TEST_CHECKLIST.md`
- **API Test Script**: `backend/test_api_manual.py`
- **Requirements**: `.kiro/specs/budget-tracker/requirements.md`
- **Design**: `.kiro/specs/budget-tracker/design.md`

## Support

If you encounter issues not covered here:
1. Check Django server logs
2. Check browser console for frontend errors
3. Verify database connectivity
4. Review `.env` configuration files
5. Ensure all migrations are applied: `python manage.py migrate`

## Quick Commands Reference

```bash
# Create superuser
python backend/manage.py createsuperuser

# Run migrations
python backend/manage.py migrate

# Start backend
python backend/manage.py runserver

# Start frontend
cd frontend && npm run dev

# Run API tests
python backend/test_api_manual.py

# Check Django for errors
python backend/manage.py check
```

---

**Happy Testing! 🚀**
