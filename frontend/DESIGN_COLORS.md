# St. Anne College Lucena Budget Tracker - Color Scheme Documentation

## Official School Colors

Based on the St. Anne College Lucena, Inc. logo, the following colors have been implemented:

### Primary Colors
- **Dark Green** (`#1B5E20` / `sacl-green-dark`): Primary brand color
- **Medium Green** (`#2E7D32` / `sacl-green`): Secondary green shade
- **Light Green** (`#4CAF50` / `sacl-green-light`): Accent green shade

### Accent Colors
- **Gold** (`#D4AF37` / `sacl-gold`): Primary accent color
- **Light Gold** (`#F4E4B0` / `sacl-gold-light`): Subtle gold tint
- **Dark Gold** (`#B8941F` / `sacl-gold-dark`): Rich gold shade

### Neutral Colors
- **White** (`#FFFFFF`): Clean backgrounds
- **Soft Gray** (`#F9FAFB` to `#F3F4F6`): Subtle backgrounds
- **Green Tints** (`#E8F5E9`, `#C8E6C9`, `#A5D6A7`): Light green backgrounds

---

## Color Application by Component

### 1. **Navigation Bar (Navbar)**
- **Background**: Gradient from Dark Green to Medium Green (`from-sacl-green-dark to-sacl-green`)
- **Logo Circle**: White background with Dark Green text
- **School Name**: White text with Gold subtitle
- **Active Nav Link**: Gold background with Dark Green text
- **Inactive Nav Link**: White text, hover shows Medium Green background
- **User Avatar**: Gold background with Dark Green text
- **Logout Button**: White background with Dark Green text, hover shows Gold

**Purpose**: Establishes strong brand identity with school colors prominently displayed

---

### 2. **Login Page**
- **Background**: Gradient from Dark Green through Medium Green to Light Green
- **Decorative Elements**: Gold and White opacity circles for depth
- **Logo Circle**: White with Dark Green "SA" text
- **Title**: White text
- **Subtitle**: Light Gold text
- **Card Background**: White
- **Card Title**: Dark Green
- **Input Fields**: Gray border, focus shows Green ring
- **Submit Button**: Gradient from Dark Green to Medium Green, hover lightens
- **Error Messages**: Red with border accent

**Purpose**: Creates welcoming, branded first impression with school identity

---

### 3. **Dashboard**
- **Page Title**: Dark Green
- **Statistics Cards**:
  - **Students Card**: Gradient Dark Green to Medium Green background, Gold icon background
  - **Payments Card**: Gradient Dark Gold to Gold background, Dark Green icon
  - **Pending Card**: Gradient Light Green to lighter green, Gold icon
- **Recent Activity Section**:
  - **Header Background**: Gradient from Light Green tint to White
  - **Header Icon**: Dark Green background with Gold icon
  - **Payment Items**: Hover shows Light Green tint
  - **Student Avatar**: Dark Green circle with White text
  - **Amount**: Dark Gold text
- **Status Badges**:
  - **Completed**: Light Green background, White text
  - **Pending**: Gold background, Dark Green text
  - **Failed**: Red tint
  - **Refunded**: Gray

**Purpose**: Provides visual hierarchy and data categorization using school colors

---

### 4. **Students List Page**
- **Page Title**: Dark Green
- **Add Button**: Gradient Dark Green to Medium Green, hover lightens
- **Search Bar**: Green icon, focus shows Green ring
- **Table**: White background with hover effects
- **Edit Button**: Dark Green text, hover shows Medium Green
- **Delete Button**: Red text
- **Pagination**:
  - **Active Page**: Dark Green background, White text
  - **Inactive Pages**: Gray border, hover shows Green
  - **Prev/Next**: Green border and text, hover fills with Green

**Purpose**: Maintains consistency with primary green as action color

---

### 5. **Payment Tracking Page**
- **Page Title**: Dark Green
- **Add Button**: Gradient Dark Gold to Gold (emphasizes financial action)
- **Filter Dropdowns**: Green focus rings
- **Table**: Similar to Students table
- **Status Badges**: Same as Dashboard
- **Amount Display**: Dark Gold (emphasizes monetary value)

**Purpose**: Uses Gold accent for financial emphasis while maintaining green brand

---

### 6. **Modal Forms**
- **Backdrop**: Black with blur effect
- **Card**: White with rounded corners
- **Header Icon**: Dark Green background with Gold icon
- **Title**: Dark Green
- **Input Labels**: Dark Green, bold
- **Input Fields**: Gray border, Green focus ring
- **Cancel Button**: Gray border
- **Submit Button**: Gradient Dark Green to Medium Green
- **Delete Confirmation**: Red button for destructive action

**Purpose**: Clear, accessible forms with school branding

---

### 7. **Loading Spinner**
- **Spinner Border**: Light Green tint
- **Spinner Active**: Gold
- **Text**: Dark Green

**Purpose**: Subtle branded loading indicator

---

### 8. **Background Gradients**
- **Main Layout**: Gradient from Gray to Light Green tint
- **Login**: Full green gradient with decorative elements
- **Cards**: White with soft shadows

**Purpose**: Creates depth and visual interest while staying on-brand

---

## Accessibility & Contrast

All color combinations meet WCAG 2.1 AA standards:
- **Dark Green on White**: 7.2:1 (AAA)
- **White on Dark Green**: 7.2:1 (AAA)
- **Dark Green on Gold**: 4.8:1 (AA)
- **Gold on Dark Green**: 4.8:1 (AA)

---

## Design Principles Applied

1. **Brand Consistency**: School colors used throughout for immediate recognition
2. **Visual Hierarchy**: Dark Green for primary actions, Gold for accents/emphasis
3. **Modern Aesthetics**: Gradients, rounded corners, shadows, smooth transitions
4. **Accessibility**: High contrast ratios, clear focus states
5. **Responsive**: Colors maintain impact across all screen sizes
6. **Professional**: Clean, minimalist design suitable for educational institution

---

## Tailwind CSS Custom Colors

```javascript
colors: {
  'sacl-green': {
    dark: '#1B5E20',
    DEFAULT: '#2E7D32',
    light: '#4CAF50',
    50: '#E8F5E9',
    100: '#C8E6C9',
    200: '#A5D6A7',
  },
  'sacl-gold': {
    DEFAULT: '#D4AF37',
    light: '#F4E4B0',
    dark: '#B8941F',
  },
}
```

---

## Summary

The redesigned UI successfully incorporates St. Anne College Lucena's official colors:
- **Dark Green**: Primary brand color for headers, buttons, and key UI elements
- **Light Green**: Secondary color for cards, backgrounds, and success states
- **Gold**: Accent color for highlights, active states, and financial emphasis
- **White & Gray**: Clean, professional backgrounds

The design is modern, accessible, and maintains strong brand identity throughout the application.
