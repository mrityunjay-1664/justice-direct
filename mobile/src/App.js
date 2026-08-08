import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LanguageProvider, useLang } from './i18n/LanguageContext';
import { COLORS } from './theme';

import HomeScreen from './screens/HomeScreen';
import RightsScreen from './screens/RightsScreen';
import CasesScreen from './screens/CasesScreen';
import CaseDetailScreen from './screens/CaseDetailScreen';
import HelpScreen from './screens/HelpScreen';
import EntryDetailScreen from './screens/EntryDetailScreen';
import CategoryListScreen from './screens/CategoryListScreen';
import AssistantScreen from './screens/AssistantScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ route, color, size }) {
  const map = {
    Home: 'home',
    Rights: 'shield-checkmark',
    Cases: 'folder-open',
    Help: 'call',
  };
  const focused = map[route.name];
  const outline = {
    Home: 'home-outline',
    Rights: 'shield-checkmark-outline',
    Cases: 'folder-open-outline',
    Help: 'call-outline',
  };
  return <Ionicons name={focused} size={size} color={color} />;
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeMain" component={HomeScreen} />
      <Stack.Screen name="EntryDetail" component={EntryDetailScreen} />
      <Stack.Screen name="CategoryList" component={CategoryListScreen} />
      <Stack.Screen name="Assistant" component={AssistantScreen} />
    </Stack.Navigator>
  );
}

function CasesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CasesMain" component={CasesScreen} />
      <Stack.Screen name="CaseDetail" component={CaseDetailScreen} />
    </Stack.Navigator>
  );
}

function Tabs() {
  const { t } = useLang();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => <TabIcon route={route} color={color} size={size} />,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6 },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} options={{ tabBarLabel: t('tab_home') }} />
      <Tab.Screen name="Rights" component={RightsScreen} options={{ tabBarLabel: t('tab_rights') }} />
      <Tab.Screen name="Cases" component={CasesStack} options={{ tabBarLabel: t('tab_cases') }} />
      <Tab.Screen name="Help" component={HelpScreen} options={{ tabBarLabel: t('tab_help') }} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <StatusBar style="light" />
        <NavigationContainer>
          <Tabs />
        </NavigationContainer>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}