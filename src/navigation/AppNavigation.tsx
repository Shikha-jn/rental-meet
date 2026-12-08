import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import { NavigationContainer } from '@react-navigation/native';
import LoginScreen from '@/features/auth/screen/LoginScreen';
import SplashScreen from '@/screens/SplashScreen';
import WelcomeScreen from '@/screens/WelcomeScreen';
import RoleSelectScreen from '@/features/auth/screen/RoleSelectScreen';
import RegistrationScreen from '@/features/auth/screen/RegistrationScreen';
import AppProvider from '@/providers/AppProvider';
import UserTabNavigation from './UserTabNavigation';
import DrawerNavigation from './DrawerNavigation';
import VenueDetailScreen from '@/features/venue/screen/VenueDetailScreen';
import ServiceDetailScreen from '@/features/vendor/screen/ServiceDetailScreen';
import EditProfileScreen from '@/features/profile/screen/EditProfileScreen';
import VenueDrawerNavigation from './VenueDrawerNavigation';
import VendorDrawerNavigation from './VendorDrawerNavigation';
import AmbassadorDrawerNavigation from './AmbassadorDrawerNavigation';
import VendorCreateCouponScreen from '@/features/vendor/screen/VendorCreateCouponScreen';
import NotificationScreen from '@/features/notification/screen/NotificationScreen';
import BookingScreen from '@/features/booking/screen/BookingScreen';
import BookingReviewScreen from '@/features/booking/screen/BookingReviewScreen';
import BookingConfirmed from '@/features/booking/screen/BookingConfirmeScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigation = () => {
    return (
        <AppProvider>
            <NavigationContainer>
                <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="Splash" component={SplashScreen} />
                    <Stack.Screen name="Welcome" component={WelcomeScreen} />
                    <Stack.Screen name="Login" component={LoginScreen} />
                    <Stack.Screen name="RoleSelect" component={RoleSelectScreen} />
                    <Stack.Screen name="Register" component={RegistrationScreen} />
                    <Stack.Screen name="User" component={DrawerNavigation} />
                    <Stack.Screen name="Venue" component={VenueDrawerNavigation} />
                    <Stack.Screen name="Vendor" component={VendorDrawerNavigation} />
                    <Stack.Screen name="Ambassador" component={AmbassadorDrawerNavigation} />
                    <Stack.Screen name="VenueDetail" component={VenueDetailScreen} />
                    <Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} />
                    <Stack.Screen name="VendorCreateCoupon" component={VendorCreateCouponScreen} />
                    <Stack.Screen name="Notification" component={NotificationScreen} />
                    <Stack.Screen name="Booking" component={BookingScreen} />
                    <Stack.Screen name="BookingReview" component={BookingReviewScreen} />
                    <Stack.Screen name="BookingConfirmed" component={BookingConfirmed} />
                </Stack.Navigator>
            </NavigationContainer>
        </AppProvider>
    );
};

export default AppNavigation;
