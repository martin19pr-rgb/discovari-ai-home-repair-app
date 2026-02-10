/**
 * Workflow Context - Tracks user progress through the repair workflow
 * Ensures proper sequencing and state management
 */

import { createContext, useContext, useState, ReactNode } from 'react';

interface WorkflowState {
  // Auth state
  isAuthenticated: boolean;
  userRole: 'homeowner' | 'contractor' | null;
  
  // Damage reporting
  hasReportedDamage: boolean;
  currentReportId: string | null;
  
  // Diagnosis
  hasDiagnosis: boolean;
  diagnosisId: string | null;
  diagnosisCategory: string | null;
  diagnosisSeverity: 'Low' | 'Medium' | 'High' | 'Emergency' | null;
  
  // Insurance
  hasInsuranceSelection: boolean;
  insurancePlanId: string | null;
  
  // Matching
  hasSelectedContractor: boolean;
  selectedContractorId: string | null;
  
  // Booking
  hasBooking: boolean;
  bookingId: string | null;
  
  // Payment
  hasPayment: boolean;
  paymentId: string | null;
}

interface WorkflowContextType extends WorkflowState {
  updateWorkflow: (updates: Partial<WorkflowState>) => void;
  resetWorkflow: () => void;
  canProceedToStep: (step: string) => boolean;
  getCurrentStep: () => string;
}

const initialState: WorkflowState = {
  isAuthenticated: false,
  userRole: null,
  hasReportedDamage: false,
  currentReportId: null,
  hasDiagnosis: false,
  diagnosisId: null,
  diagnosisCategory: null,
  diagnosisSeverity: null,
  hasInsuranceSelection: false,
  insurancePlanId: null,
  hasSelectedContractor: false,
  selectedContractorId: null,
  hasBooking: false,
  bookingId: null,
  hasPayment: false,
  paymentId: null,
};

const WorkflowContext = createContext<WorkflowContextType | undefined>(undefined);

export const WorkflowProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<WorkflowState>(initialState);

  const updateWorkflow = (updates: Partial<WorkflowState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  const resetWorkflow = () => {
    setState(initialState);
  };

  const canProceedToStep = (step: string): boolean => {
    if (step.includes('diagnosis') && !state.hasReportedDamage) return false;
    if (step.includes('contractors') && !state.hasDiagnosis) return false;
    if (step.includes('bookings') && !state.hasSelectedContractor) return false;
    return true;
  };

  const getCurrentStep = (): string => {
    if (state.hasPayment) return 'completed';
    if (state.hasBooking) return 'booking';
    if (state.hasSelectedContractor) return 'contractor_selected';
    if (state.hasDiagnosis) return 'diagnosed';
    if (state.hasReportedDamage) return 'reported';
    return 'start';
  };

  return (
    <WorkflowContext.Provider
      value={{
        ...state,
        updateWorkflow,
        resetWorkflow,
        canProceedToStep,
        getCurrentStep,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
};

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) {
    throw new Error('useWorkflow must be used within WorkflowProvider');
  }
  return context;
};
