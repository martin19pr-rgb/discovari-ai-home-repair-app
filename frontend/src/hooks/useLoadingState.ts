import { useState, useCallback } from 'react';

/**
 * Hook for managing loading states during navigation and async operations
 */
export const useLoadingState = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');

  const startLoading = useCallback((message?: string) => {
    setIsLoading(true);
    setLoadingMessage(message || 'Loading...');
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
    setLoadingMessage('');
  }, []);

  return {
    isLoading,
    loadingMessage,
    startLoading,
    stopLoading,
  };
};
