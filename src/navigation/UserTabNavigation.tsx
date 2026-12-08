import CustomTabBar from '@/components/CustomTabBar';
import MyBookingScreen from '@/features/booking/screen/MyBookingScreen';
import UserDashboardScreen from '@/features/dashboard/screen/UserDashboardScreen';
import ReelScreen from '@/features/reel/screen/ReelScreen';
import ServiceScreen from '@/features/vendor/screen/ServicesScreen';
import VenueScreen from '@/features/venue/screen/VenueScreen';
import AlertToastTestScreen from '@/screens/TestScreen';
import { UserTabParamList } from '@/types/UserTabParamList';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
    BriefcaseBusiness,
    CalendarCheck,
    FilmIcon,
    House,
    MapPin,
    UserRound,
} from 'lucide-react-native';

const Tab = createBottomTabNavigator<UserTabParamList>();

const UserTabNavigation = () => {
    return (
        <Tab.Navigator
            screenOptions={{ headerShown: false }}
            tabBar={props => <CustomTabBar {...props} />}
        >
            <Tab.Screen
                name="Home"
                component={UserDashboardScreen}
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Venues"
                component={VenueScreen}
                options={{
                    title: 'Venues',
                    tabBarIcon: ({ color, size }) => <MapPin color={color} size={size} />,
                }}
            />
            <Tab.Screen
                name="Reel"
                component={ReelScreen}
                options={{
                    title: 'Reels',
                    tabBarIcon: ({ color, size }) => <FilmIcon color={color} size={size} />,
                }}
            />
            <Tab.Screen
                name="Bookings"
                component={MyBookingScreen}
                options={{
                    title: 'Bookings',
                    tabBarIcon: ({ color, size }) => <CalendarCheck color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Services"
                component={ServiceScreen}
                options={{
                    title: 'Services',
                    tabBarIcon: ({ color, size }) => (
                        <BriefcaseBusiness color={color} size={size} />
                    ),
                }}
            />
        </Tab.Navigator>
    );
};

export default UserTabNavigation;
