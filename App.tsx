import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/index';
import AppNavigation from '@/navigation/AppNavigation';
import { FONTS } from '@/theme/fonts';
import useAuthStore from '@/store/authStore';
import { useEffect } from 'react';

function App() {
  const loadAuth = useAuthStore.getState().loadAuth;

  useEffect(() => {
    const init = async () => {
      await loadAuth();
    };

    init();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle={'dark-content'} />
        <AppNavigation />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    fontFamily: FONTS.semiBold,
  },
});

export default App;
