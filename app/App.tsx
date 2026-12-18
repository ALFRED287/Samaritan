import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { authApi } from './src/api/auth';
import { ApiError } from './src/api/client';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { colors } from './src/theme';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignupScreen } from './src/screens/SignupScreen';
import { VerifyPhoneScreen } from './src/screens/VerifyPhoneScreen';
import { ForgotPasswordScreen } from './src/screens/ForgotPasswordScreen';
import { LegalScreen } from './src/screens/LegalScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { useSocialLogin } from './src/auth/useSocialLogin';

type Route =
  | { name: 'login' }
  | { name: 'signup' }
  | { name: 'forgot' }
  | { name: 'verify'; phone: string }
  | { name: 'legal'; kind: 'terms' | 'privacy' };

function Root() {
  const { status, signIn, signInWithSocial } = useAuth();
  const [route, setRoute] = useState<Route>({ name: 'login' });
  const [notice, setNotice] = useState('');

  const say = useCallback((message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(''), 4000);
  }, []);
  const guest = () =>
    say('Guest browsing arrives with the campaigns phase.');
  const handleSocialToken = useCallback(
    async (provider: 'google' | 'facebook', token: string) => {
      try {
        await signInWithSocial(provider, token);
      } catch (error) {
        say(
          error instanceof Error
            ? error.message
            : 'Sign-in failed. Please try again.',
        );
      }
    },
    [say, signInWithSocial],
  );

  const social = useSocialLogin({
    onToken: handleSocialToken,
    onError: say,
  });

  if (status === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (status === 'signedIn') return <HomeScreen />;

  switch (route.name) {
    case 'legal':
      return (
        <LegalScreen
          kind={route.kind}
          onBack={() => setRoute({ name: 'signup' })}
        />
      );
    case 'verify':
      return (
        <VerifyPhoneScreen
          phone={route.phone}
          onBack={() => setRoute({ name: 'signup' })}
          onVerified={() => {
            setRoute({ name: 'login' });
            say('Phone verified. Please log in.');
          }}
        />
      );
    case 'forgot':
      return (
        <ForgotPasswordScreen
          onBack={() => setRoute({ name: 'login' })}
          onDone={() => {
            setRoute({ name: 'login' });
            say('Password reset. Log in with your new password.');
          }}
        />
      );
    case 'signup':
      return (
        <SignupScreen
          notice={notice}
          onSocial={social}
          onGuest={guest}
          onGoLogin={() => setRoute({ name: 'login' })}
          onOpenLegal={(kind) => setRoute({ name: 'legal', kind })}
          onSubmit={async (data) => {
            await authApi.register(data);
            setRoute({ name: 'verify', phone: data.phone });
          }}
        />
      );
    default:
      return (
        <LoginScreen
          notice={notice}
          onSocial={social}
          onGuest={guest}
          onForgot={() => setRoute({ name: 'forgot' })}
          onGoSignup={() => setRoute({ name: 'signup' })}
          onSubmit={async (phone, password) => {
            try {
              await signIn(phone, password);
            } catch (error) {
              if (
                error instanceof ApiError &&
                error.code === 'PHONE_NOT_VERIFIED'
              ) {
                await authApi.resendOtp(phone, 'PHONE_VERIFY').catch(() => {});
                setRoute({ name: 'verify', phone });
                return;
              }
              throw error;
            }
          }}
        />
      );
  }
}

export default function App() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const style = document.createElement('style');
    style.textContent = `
      input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus {
        -webkit-box-shadow: 0 0 0 1000px #FFFFFF inset !important;
        -webkit-text-fill-color: #111111 !important;
        caret-color: #111111;
        transition: background-color 9999s ease-in-out 0s;
      }
      input { background-color: transparent; }
      ::selection { background: #D9D9D9; color: #111111; }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
