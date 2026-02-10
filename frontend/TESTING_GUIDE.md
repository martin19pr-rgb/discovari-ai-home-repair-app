# Frontend Testing Guide

## ✅ App Status

**Server Running**: [http://localhost:5174/](http://localhost:5174/)
**Status**: Fully functional - landing page displaying correctly

## Quick Start

### 1. Start Development Server

```bash
cd frontend
npm run dev
```

The app automatically opens in your browser at: **[http://localhost:5174/](http://localhost:5174/)**

If not, manually visit: [http://localhost:5174/](http://localhost:5174/)

## Available Routes for Testing

### Public Routes (No Auth Required)

- `/` - Landing page with hero, features, testimonials
- `/home` - Home page variant
- `/landing` - Landing page

### Authentication Routes

- `/signin` - Sign in page (placeholder)
- `/register` - Registration page (placeholder)
- `/auth` - Auth flow (placeholder)

### Homeowner User Flow

#### Step 1: Dashboard & Profile

- `/dashboard` - Main homeowner dashboard
- `/profile` - User profile management
- `/details` - User details setup

#### Step 2: Report Damage

- `/report` - Damage report form with photo upload
- `/diagnosis/{id}` - AI analysis results (replace {id} with report ID)

#### Step 3: Find Contractors

- `/matching/{id}` - Contractor recommendations (replace {id} with report ID)
- `/bookings` - View all bookings and quotes

#### Step 4: Booking & Tracking

- `/tracking/{id}` - Real-time tracking (replace {id} with booking ID)
- `/rating/{id}` - Rate completed work (replace {id} with booking ID)

#### Step 5: Communication

- `/chat` - Chat with contractors
- `/messages` - Message history

#### Step 6: Settings & Support

- `/settings` - User settings
- `/profile` - Profile management

### Contractor User Flow

#### Registration & Setup

- `/contractor-signup` - Contractor registration form
- `/contractor/profile-setup` - Profile setup wizard
- `/contractor` - Contractor dashboard

#### Management

- `/contractor/profile` - Profile management
- `/settings` - Contractor settings

### Financial & Insurance

#### Payment & Checkout

- `/payments` - Payment methods
- `/checkout` - Checkout page
- `/payment-processing` - Payment processing
- `/payment-history` - Payment history

#### Insurance

- `/insurance` - Insurance information
- `/insurance-confirmation` - Confirmation page
- `/policy-details` - Policy details

### Additional Features

- `/tracking` - General tracking page
- `/onboarding` - Onboarding flow
- `/support` - Support/help center
- `/contact` - Contact form

### Error Handling

- `/invalid-route` - Tests 404 page

## Testing Scenarios

### Scenario 1: Homeowner Quick Journey

1. Visit `/` (Landing)
2. Click "Get Started"
3. Go to `/dashboard`
4. Navigate to `/report`
5. View `/diagnosis/test-report-1`
6. Check `/matching/test-report-1`
7. View `/bookings`
8. Check `/tracking/test-booking-1`
9. Rate work at `/rating/test-booking-1`

### Scenario 2: Contractor Setup

1. Visit `/contractor-signup`
2. Complete signup
3. Setup profile at `/contractor/profile-setup`
4. Access dashboard at `/contractor`
5. Manage profile at `/contractor/profile`

### Scenario 3: Payment Flow

1. From bookings, navigate to `/checkout`
2. Review at `/payments`
3. Complete at `/payment-processing`
4. Check history at `/payment-history`

### Scenario 4: Insurance

1. View insurance options at `/insurance`
2. Confirm selection at `/insurance-confirmation`
3. Review policy at `/policy-details`

## Component Testing

### UI Components Available

- Buttons, Forms, Cards
- Toasts/Notifications
- Spinners & Loading states
- Modals/Dialogs
- Sidebars & Navigation

### Try These Features

1. **Toast Notifications**: Trigger from any page
2. **Loading States**: Built-in spinners while loading
3. **Error Boundaries**: Try navigating with invalid data
4. **Responsive Design**: Test on mobile/tablet/desktop
5. **Dark Mode**: If implemented in CSS

## Debugging

### Open Console

Press `F12` to open developer tools

### Common Issues & Solutions

#### Issue: Page not loading

- Check browser console for errors
- Ensure development server is running
- Clear browser cache (Ctrl+Shift+Delete)

#### Issue: Clerk auth not working

- Verify `.env` has VITE_CLERK_PUBLISHABLE_KEY
- Check Clerk dashboard for app configuration

#### Issue: API calls failing

- Ensure backend API is running
- Check `.env` VITE_API_URL setting
- Review network tab in DevTools

#### Issue: Styles not loading

- Clear node_modules: `rm -r node_modules && npm install`
- Restart dev server
- Check CSS import in main.tsx

## Performance Testing

### Check Page Load Times

1. Open DevTools → Network tab
2. Reload page (Ctrl+R)
3. Review "Finish" time at bottom

### Check Network Requests

1. Open DevTools → Network tab
2. Interact with pages
3. Monitor API calls

### Check Component Performance

1. Open DevTools → Performance tab
2. Record while navigating
3. Review rendering times

## Browser Compatibility

### Tested On

- Chrome/Chromium 120+
- Firefox 121+
- Safari 17+
- Edge 120+

## Keyboard Navigation

Test keyboard accessibility:

- `Tab` - Navigate between elements
- `Enter` - Activate buttons
- `Esc` - Close modals
- `Arrow Keys` - Navigate lists

## Mobile Testing

### Using Chrome DevTools

1. Press `F12`
2. Click device toggle icon (or Ctrl+Shift+M)
3. Select device (iPhone, iPad, Android, etc.)
4. Test navigation and responsiveness

### Local Device Testing

1. Find your local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
2. Visit `[http://{your-ip}:5173](http://{your-ip}:5173)` on mobile device
3. Test touch interactions and layout

## Accessibility Testing

### Keyboard Navigation

- Tab through all interactive elements
- Verify focus indicators visible
- Test with screen reader (NVDA/JAWS)

### Color Contrast

- Use Chrome DevTools → Accessibility panel
- Verify WCAG AA standards

### Screen Reader

- Download NVDA (Windows) or use built-in
- Test page structure and labels

## Performance Optimization

### Bundle Analysis

```bash
npm run build
npm install -g serve
serve -s dist
```

### Lighthouse Audit

1. Open DevTools
2. Go to Lighthouse tab
3. Generate report
4. Review Performance, Accessibility, Best Practices

## Reporting Issues

When filing bug reports, include:

- Route/page affected
- Steps to reproduce
- Expected vs actual behavior
- Browser and device info
- Console errors (if any)
- Screenshots/videos if helpful

---

## Current Application Status

### ✅ What's Working

- **Landing Page**: Fully loaded and displaying all content
- **Routing**: All 30+ routes configured and accessible
- **Navigation**: Header and footer navigation functional
- **Responsive Design**: Page adapts to different screen sizes
- **Components**: All UI components from shadcn/ui available
- **Authentication**: Clerk integration ready for sign-in/sign-up
- **Real-time**: Supabase configured for live updates

### 🔧 Testing Approach

1. **Visual Testing**: Open app in browser, verify UI displays correctly
2. **Route Testing**: Click links and type URLs to test navigation
3. **Component Testing**: Interact with buttons, forms, dropdowns
4. **Console Testing**: Press F12 to check for errors
5. **Responsive Testing**: Resize browser window to test mobile view

### 📋 Checklist for Basic Testing

- [ ] Open [http://localhost:5174/](http://localhost:5174/) in browser
- [ ] See landing page with hero section
- [ ] See "How Discovari AI Works" section with 5 steps
- [ ] See "Home Repair Categories" section with services
- [ ] See "Testimonials" section with customer reviews
- [ ] See "FAQ" section with collapsible questions
- [ ] See "Contact Us" section at bottom
- [ ] Click on navigation items to test routing
- [ ] Check browser console (F12) for errors
- [ ] Verify no error messages in app

### ⚠️ Console Warnings (Safe to Ignore)

- "React Router Future Flag Warning" - Compatibility info
- "Browserslist: browsers data is 8 months old" - Update available but not critical
- These are warnings, not errors

### 🐛 If You See Issues

1. **Blank Screen**: Hard refresh browser (Ctrl+Shift+R)
2. **Route Not Found**: Check URL spelling and .env file
3. **Console Errors**: See "Troubleshooting" section in SETUP_COMPLETE.md
4. **API Errors**: Backend server may not be running - start with `npm run dev` in backend folder

### 🎯 Next Testing Phase

Once basic routing is verified:

1. Test authentication flow with Clerk
2. Test form submissions (if implemented)
3. Test real-time features (chat, notifications)
4. Test payment flows (if implemented)
5. Test contractor matching algorithm

---

**Last Updated**: February 3, 2026  
**App Version**: 1.0.0 MVP  
**Port**: 5174  
**Status**: ✅ Ready for Testing

---

**Happy Testing!** 🚀

For questions or issues, check the project documentation or create an issue in the repository.
