import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '@features/auth/screens/LoginScreen';
import { ClientTabNavigation } from './tabNavigations/ClientTabNavigation';
import { OwnerTabNavigation } from './tabNavigations/OwnerTabNavigation';
import { AlertProvider } from '../context/AlertContext';
import OnboardingScreen from '../screens/OnBoarding';
import SplashScreen from '../screens/splashScreen';
import { RootStackParamList } from '@/types/RootStackParamList';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import ModifyBookingScreen from '@/features/booking/screens/ModifyBookingScreen';
import RegisterScreen from '@/features/auth/screens/RegisterScreen';
import BookingDetailScreen from '@/features/booking/screens/BookingDetailScreen';
import VenueDetailScreen from '@/features/venue/screens/VenueDetailScreen';
import BrowseCategoryScreen from '@/features/venueType/screens/VenueTypeScreen';
import RegisterTypeScreen from '@/features/auth/screens/RoleTypeScreen';
import VenueBookingScreen from '@/features/booking/screens/VenueBookingScreen';
import RegisterVenueScreen from '@/features/venue/screens/AddVenueScreen';
import UpdateVenueScreen from '@/features/venue/screens/UpdataVenueScreen';
import { VendorTabNavigation } from './tabNavigations/VendorTabNavigation';
import AddServiceScreen from '@/features/vendor/screens/AddServiceScreen';
import VendorDetailScreen from '@/features/vendor/screens/VendorDetailScreen';
import ServiceBookingScreen from '@/features/booking/screens/ServiceBookingScreen';
import GetQuotationScreen from '@/features/quotation/screens/GetQuotationScreen';
import { updateVendorService } from '@/features/vendor/service/vendorService';
import UpdateServiceScreen from '@/features/vendor/screens/UpdateServiceScreen';
import ServiceBookingDetailScreen from '@/features/booking/screens/ServiceBookingDetailScreen';
import ForgotPasswordScreen from '@/features/auth/screens/ForgotPasswordScreen';
import ReferralScreen from '@/features/profile/screen/RefferralScreen';
import SplashScreen2 from '@/screens/SplashScreen2';
import { Colors } from '@/theme/theme';
import QuotationDownloadsScreen from '@/features/quotation/screens/QuotationDownloadScreen';
import { NotificationScreen } from '@/features/notification/screens/NotificationScreen';
import { VenueCouponScreen } from '@/features/coupon/screens/VenueCouponScreen';
import AmbassadorRegistrationScreen from '@/features/auth/screens/AmbassadorRegistrationScreen';
import { AmbassadorTabNavigation } from './tabNavigations/AmbassadorTabNavigation';
import { VenueOwnerRegistrationScreen } from '@/features/auth/screens/VenueOwnerRegistrationScreen';
import VenueEnquiryScreen from '@/features/enquiry/screens/VenueEnquiryScreen';
import { AmbassadorAddVenueScreen } from '@/features/ambassador/screens/AmbassadorAddVenueScreeen';
import AppProvider from '@/providers/AppProvider';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
    return (
        <AppProvider>
            <NavigationContainer>
                <Stack.Navigator
                    initialRouteName="splash"
                    screenOptions={{
                        headerShown: false,
                        animation: 'fade',
                        statusBarStyle: 'light',
                        statusBarBackgroundColor: Colors.primary,
                    }}
                >
                    <Stack.Screen name="splash" component={SplashScreen2} />
                </Stack.Navigator>
            </NavigationContainer>
        </AppProvider>
    );
}
