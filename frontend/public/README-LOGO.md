# BSIT Logo Setup Instructions

## To add the BSIT logo:

1. Save the BSIT logo image (the circular badge with "BACHELOR OF SCIENCE IN INFORMATION TECHNOLOGY" text) as `bsit-logo.png`

2. Place the file in the `frontend/public/` directory

3. The logo should be:
   - Format: PNG with transparent background (or the circular design)
   - Recommended size: 200x200 pixels or larger (square aspect ratio)
   - The image will be displayed as a 56x56px circle in the navbar

## Current Setup:

The Navbar component (`frontend/src/components/Navbar.jsx`) is configured to:
- Display the logo image from `/bsit-logo.png`
- Show it as a circular image (14rem / 56px diameter)
- Have a white background with a blue ring border
- Fall back to "BSIT" text if the image fails to load

## File Location:

Place your logo file here:
```
frontend/public/bsit-logo.png
```

The public folder contents are served at the root URL, so `/bsit-logo.png` will work correctly.
