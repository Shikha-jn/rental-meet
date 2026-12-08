import CustomTabBar from '@/components/CustomTabBar';
import AmbassadorChallengesScreen from '@/features/ambassador/screen/AmbassadorChallengesScreen';
import AmbassadorListVenueScreen from '@/features/ambassador/screen/AmbassadorListVenueScreen';
import AmbassadorVenueBookingScreen from '@/features/ambassador/screen/AmbassadorVenueBookingScreen';
import MyListedVenueScreen from '@/features/ambassador/screen/MyListedVenueScreen';
import AmbassadorDashboardScreen from '@/features/dashboard/screen/AmbassadorDashboardScreen';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { House, Trophy, PlusCircle, CalendarDays, Building2 } from 'lucide-react-native';

const Tab = createBottomTabNavigator<AmbassadorTabParamList>();

const AmbassadorTabNavigation = () => {
    return (
        <Tab.Navigator
            screenOptions={{ headerShown: false }}
            tabBar={props => <CustomTabBar {...props} />}
        >
            <Tab.Screen
                name="Home"
                component={AmbassadorDashboardScreen}
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Challenges"
                component={AmbassadorChallengesScreen}
                options={{
                    title: 'Challenges',
                    tabBarIcon: ({ color, size }) => <Trophy color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="ListNewVenue"
                component={AmbassadorListVenueScreen}
                options={{
                    title: 'List Venue',
                    tabBarIcon: ({ color, size }) => <PlusCircle color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="VenueBooking"
                component={AmbassadorVenueBookingScreen}
                options={{
                    title: 'Bookings',
                    tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="MyListedVenue"
                component={MyListedVenueScreen}
                options={{
                    title: 'My Venues',
                    tabBarIcon: ({ color, size }) => <Building2 color={color} size={size} />,
                }}
            />
        </Tab.Navigator>
    );
};

export default AmbassadorTabNavigation;
