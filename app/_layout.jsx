import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { MD3DarkTheme, PaperProvider, useTheme } from 'react-native-paper';

const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#8B5CF6',
    background: '#121212',
    surface: '#1E1E1E',
  },
};

function TabLayout() {
  const paperTheme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        tabBarActiveTintColor: '#8B5CF6',
        tabBarInactiveTintColor: '#888',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="home" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={styles.fabWrapper}>
              <View style={styles.fabButton}>
                <MaterialCommunityIcons name="plus" size={32} color="#fff" />
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="charts"
        options={{
          title: 'Charts',
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="chart-pie" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="Components/home"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="Components/addnew"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="Components/charts"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="Components/categories"
        options={{ href: null }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    height: 65,
    marginHorizontal: 20,
    marginBottom: 5,
    borderRadius: 35,
    backgroundColor: '#2b2a2aff',
    borderTopWidth: 0,
    elevation: 10,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    paddingBottom: 8,
    paddingTop: 8,
  },
  label: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '600',
  },
  fabWrapper: {
    position: 'absolute',
    top: -20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});

export default function RootLayout() {
  return (
    <PaperProvider theme={theme}>
      <TabLayout />
    </PaperProvider>
  );
}
