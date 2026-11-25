import { AlertProvider } from '@/context/AlertContext';
import { queryClient } from '@/lib/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';

export default function AppProvider({ children }: PropsWithChildren) {
    return (
        <QueryClientProvider client={queryClient}>
            <AlertProvider>{children}</AlertProvider>
        </QueryClientProvider>
    );
}
