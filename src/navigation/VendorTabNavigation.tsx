import CustomTabBar from '@/components/CustomTabBar';
import VendorDashboardScreen from '@/features/dashboard/screen/VendorDashboardScreen';
import VendorQuotationScreen from '@/features/quotation/screen/VendorQuotationScreen';
import MyServiceScreen from '@/features/vendor/screen/MyServiceScreen';
import VendorBookingScreeen from '@/features/vendor/screen/VendorBookingScreen';
import VendorCouponScreen from '@/features/vendor/screen/VendorCouponScreen';
import VendorCustomerScreen from '@/features/vendor/screen/VendorCustomerScreen';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import {
    House,
    BriefcaseBusiness,
    CalendarDays,
    TicketPercent,
    FileText,
    Users,
} from 'lucide-react-native';

const Tab = createBottomTabNavigator<VendorTabParamList>();

const VendorTabNavigation = () => {
    return (
        <Tab.Navigator
            screenOptions={{ headerShown: false }}
            tabBar={props => <CustomTabBar {...props} />}
        >
            <Tab.Screen
                name="Home"
                component={VendorDashboardScreen}
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="MyService"
                component={MyServiceScreen}
                options={{
                    title: 'Services',
                    tabBarIcon: ({ color, size }) => (
                        <BriefcaseBusiness color={color} size={size} />
                    ),
                }}
            />

            <Tab.Screen
                name="Booking"
                component={VendorBookingScreeen}
                options={{
                    title: 'Bookings',
                    tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Coupons"
                component={VendorCouponScreen}
                options={{
                    title: 'Coupons',
                    tabBarIcon: ({ color, size }) => <TicketPercent color={color} size={size} />,
                }}
            />

            <Tab.Screen
                name="Customer"
                component={VendorCustomerScreen}
                options={{
                    title: 'Customers',
                    tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
                }}
            />
        </Tab.Navigator>
    );
};

export default VendorTabNavigation;
