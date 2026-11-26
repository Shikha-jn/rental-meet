import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useEffect } from 'react';
import requestNotificationPermission from '@/utils/requestNotificationPermission';
import AppNavigation from '@/navigations/AppNavigation';

function App() {
    const isDarkMode = useColorScheme() === 'dark';

    useEffect(() => {
        requestNotificationPermission();
    }, []);

    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.container}>
                <AppNavigation />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});

export default App;
