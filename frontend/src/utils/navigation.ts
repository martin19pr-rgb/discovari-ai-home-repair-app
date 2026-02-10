/**
 * Navigation utility to ensure consistent routing throughout the app
 */

export const ROUTES = {
  // Public routes
  LANDING: '/',
  LOGIN: '/login',
  REGISTER: '/signup/homeowner',
  SIGNUP_HOMEOWNER: '/signup/homeowner',
  SIGNUP_CONTRACTOR: '/signup/contractor',
  FORGOT_PASSWORD: '/forgot-password',
  
  // Protected app routes
  APP: {
    HOME: '/app',
    DASHBOARD: '/app/dashboard',
    REPORT_DAMAGE: '/app/damage/report',
    DIAGNOSIS: (id?: string) => id ? `/app/damage/diagnosis/${id}` : '/app/damage/diagnosis',
    CONTRACTORS: '/app/contractors',
    BOOKINGS: '/app/bookings',
    CHAT: '/app/chat',
    PROFILE: '/app/profile',
    SETTINGS: '/app/settings',
    INSURANCE: '/app/insurance',
  },
} as const;

/**
 * Navigate with smooth scroll and loading state
 */
export const navigateWithTransition = (
  navigate: (path: string, options?: { state?: any; replace?: boolean }) => void,
  path: string,
  options?: { state?: any; replace?: boolean; scrollToTop?: boolean }
) => {
  // Show loading if needed
  if (options?.scrollToTop !== false) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  navigate(path, options);
};

/**
 * Get next step in workflow
 */
export const getNextStep = (currentPath: string): string | null => {
  const workflow = [
    ROUTES.APP.REPORT_DAMAGE,
    ROUTES.APP.DIAGNOSIS(),
    ROUTES.APP.CONTRACTORS,
    ROUTES.APP.BOOKINGS,
  ];
  
  const currentIndex = workflow.findIndex(path => 
    currentPath.includes(path.split('/app/')[1]?.split('/')[0] || '')
  );
  
  return currentIndex >= 0 && currentIndex < workflow.length - 1
    ? workflow[currentIndex + 1]
    : null;
};

/**
 * Validate workflow progression
 */
export const canProceedToStep = (
  currentStep: string,
  targetStep: string,
  userData?: {
    hasReportedDamage?: boolean;
    hasDiagnosis?: boolean;
    hasSelectedContractor?: boolean;
  }
): { canProceed: boolean; reason?: string } => {
  // Allow backward navigation
  const steps = [
    ROUTES.APP.REPORT_DAMAGE,
    ROUTES.APP.DIAGNOSIS(),
    ROUTES.APP.CONTRACTORS,
    ROUTES.APP.BOOKINGS,
  ];
  
  const currentIndex = steps.findIndex(s => currentStep.includes(s));
  const targetIndex = steps.findIndex(s => targetStep.includes(s));
  
  if (targetIndex <= currentIndex) {
    return { canProceed: true }; // Can always go back
  }
  
  // Forward navigation requires prerequisites
  if (targetStep.includes('diagnosis') && !userData?.hasReportedDamage) {
    return { 
      canProceed: false, 
      reason: 'Please report damage first' 
    };
  }
  
  if (targetStep.includes('contractors') && !userData?.hasDiagnosis) {
    return { 
      canProceed: false, 
      reason: 'Please complete diagnosis first' 
    };
  }
  
  if (targetStep.includes('bookings') && !userData?.hasSelectedContractor) {
    return { 
      canProceed: false, 
      reason: 'Please select a contractor first' 
    };
  }
  
  return { canProceed: true };
};
