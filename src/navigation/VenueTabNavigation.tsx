import CustomTabBar from '@/components/CustomTabBar';
import VenueOfflineBookingScreen from '@/features/booking/screen/VenueOfflineBookingScreen';
import VenueOnlineBookingScreen from '@/features/booking/screen/VenueOnlineBookingScreen';
import CustomerScreen from '@/features/customers/screen/CustomerScreen';
import VenueDashboardScreen from '@/features/dashboard/screen/VenueDashboardScreen';
import MediaProfileScreen from '@/features/mediaPlayer/screen/MediaProfileScreen';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { House, Clapperboard, CalendarCheck, CalendarPlus, Users } from 'lucide-react-native';

const Tab = createBottomTabNavigator<VenueTabParamList>();

const VenueTabNavigation = () => {
    return (
        <Tab.Navigator
            screenOptions={{ headerShown: false }}
            tabBar={props => <CustomTabBar {...props} />}
        >
            <Tab.Screen
                name="Home"
                component={VenueDashboardScreen}
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="MediaPlayer"
                component={MediaProfileScreen}
                options={{
                    title: 'Media',
                    tabBarIcon: ({ color, size }) => <Clapperboard color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="OnlineBooking"
                component={VenueOnlineBookingScreen}
                options={{
                    title: 'Online',
                    tabBarIcon: ({ color, size }) => <CalendarCheck color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="OfflineBooking"
                component={VenueOfflineBookingScreen}
                options={{
                    title: 'Offline',
                    tabBarIcon: ({ color, size }) => <CalendarPlus color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Customers"
                component={CustomerScreen}
                options={{
                    title: 'Customers',
                    tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
                }}
            />
        </Tab.Navigator>
    );
};

export default VenueTabNavigation;
