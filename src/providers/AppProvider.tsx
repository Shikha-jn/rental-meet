import AlertProvider from '@/context/AlertProvider';
import ToastProvider from '@/context/ToastProvider';
import { queryClient } from '@/lib/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';

export default function AppProvider({ children }: PropsWithChildren) {
    return (
        <QueryClientProvider client={queryClient}>
            <AlertProvider>
                <ToastProvider>{children}</ToastProvider>
            </AlertProvider>
        </QueryClientProvider>
    );
}
