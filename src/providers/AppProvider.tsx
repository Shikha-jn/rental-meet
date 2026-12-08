import queryClient from '@/lib/queryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import { PropsWithChildren } from 'react';
import AlertProvider from './AlertProvider';
import ToastProvider from './ToastProvider';

const AppProvider = ({ children }: PropsWithChildren) => {
    return (
        <QueryClientProvider client={queryClient}>
            <AlertProvider>
                <ToastProvider>{children}</ToastProvider>
            </AlertProvider>
        </QueryClientProvider>
    );
};

export default AppProvider;
