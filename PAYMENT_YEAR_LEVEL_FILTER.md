# Year Level Filter Added to Payment Tracking

## ✅ Feature Added

### **Payment Tracking Page - Year Level Filter**

I've added a Year Level filter to the Payment Tracking page so you can filter payments by the student's year level.

---

## 🎯 What Was Added

### 1. **Filter State**
- Added `filterYearLevel` state variable
- Added `yearLevelOptions` array: ['1st Year', '2nd Year', '3rd Year', '4th Year']

### 2. **Data Enrichment**
- Payments now include `student_year_level` from the student record
- Enriched during data fetch from API

### 3. **Filter Logic**
- Updated `filterPayments()` function to filter by year level
- Works alongside existing filters (student, status, date range)
- All filters can be combined

### 4. **UI Components**
- Added "Filter by Year Level" dropdown
- Positioned between Status and Date filters
- Styled with JPCS blue theme
- Responsive grid layout (5 columns on large screens)

### 5. **Clear Filters**
- Updated to include year level in clear action
- Shows when any filter is active

---

## 🎨 UI Layout

**Filter Bar (5 columns on desktop):**
```
┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
│ Student      │ Status       │ Year Level   │ Date From    │ Date To      │
│ [All ▼]      │ [All ▼]      │ [All ▼]      │ [____]       │ [____]       │
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────┘
                                                        [Clear Filters]
```

---

## 💡 How to Use

### **Filter Payments by Year Level:**

1. Go to Payment Tracking page
2. Use the "Filter by Year Level" dropdown
3. Select a year level (1st, 2nd, 3rd, or 4th Year)
4. Table updates to show only payments from students in that year level

### **Combine Filters:**

You can combine multiple filters:
- **Student + Year Level**: See payments from a specific student in a specific year
- **Status + Year Level**: See pending payments from 1st year students
- **Year Level + Date Range**: See payments from 2nd year students in a date range
- **All Filters**: Combine all for very specific results

### **Clear Filters:**

Click "Clear Filters" button to reset all filters at once.

---

## 🔧 Technical Details

### **Data Flow:**

1. **Fetch Data**: Get payments and students from API
2. **Enrich**: Add `student_year_level` to each payment
3. **Filter**: Apply year level filter along with other filters
4. **Display**: Show filtered results in table

### **Filter Function:**

```javascript
const filterPayments = () => {
  let filtered = [...payments];

  // Filter by student
  if (filterStudent) {
    filtered = filtered.filter(payment => 
      payment.student === parseInt(filterStudent)
    );
  }

  // Filter by status
  if (filterStatus) {
    filtered = filtered.filter(payment => 
      payment.status === filterStatus
    );
  }

  // Filter by year level ← NEW
  if (filterYearLevel) {
    filtered = filtered.filter(payment => 
      payment.student_year_level === filterYearLevel
    );
  }

  // Filter by date range
  if (filterDateFrom) {
    filtered = filtered.filter(payment => 
      payment.payment_date >= filterDateFrom
    );
  }
  if (filterDateTo) {
    filtered = filtered.filter(payment => 
      payment.payment_date <= filterDateTo
    );
  }

  setFilteredPayments(filtered);
  setCurrentPage(1);
};
```

---

## 📊 Use Cases

### **Use Case 1: Track 1st Year Payments**
- Select "1st Year" from Year Level filter
- See all payments from first-year students
- Useful for monitoring new student payments

### **Use Case 2: Pending Payments by Year**
- Select "Pending" from Status filter
- Select "2nd Year" from Year Level filter
- See which 2nd year students have pending payments

### **Use Case 3: Year-End Reports**
- Select year level
- Set date range for academic year
- Generate payment reports by year level

### **Use Case 4: Specific Student Analysis**
- Select student from dropdown
- Year level auto-filters to that student's year
- See all payments for that student

---

## ✨ Benefits

1. **Better Organization**: Group payments by student year level
2. **Quick Filtering**: Instantly see payments by year
3. **Combined Filters**: Mix with other filters for specific queries
4. **Responsive Design**: Works on mobile and desktop
5. **Consistent Theme**: JPCS blue styling throughout
6. **Fast Performance**: Client-side filtering for instant results

---

## 🎯 Filter Combinations

**Popular Filter Combinations:**

| Student | Status | Year Level | Date Range | Result |
|---------|--------|------------|------------|--------|
| Any | Pending | 1st Year | - | All pending payments from 1st year |
| Any | Completed | 2nd Year | This Month | Completed 2nd year payments this month |
| Specific | Any | - | - | All payments from one student |
| Any | Any | 3rd Year | This Year | All 3rd year payments this year |
| Any | Failed | Any | - | All failed payments |

---

## 📍 Access

**Frontend**: http://localhost:5173/payments

**Refresh your browser** (Ctrl + Shift + R) to see the new Year Level filter!

---

## 🎓 Summary

The Payment Tracking page now has a Year Level filter that:
- ✅ Filters payments by student year level
- ✅ Works with all existing filters
- ✅ Styled with JPCS blue theme
- ✅ Responsive 5-column layout
- ✅ Client-side filtering (instant)
- ✅ Clear filters button included

Perfect for tracking payments by academic year! 💙
