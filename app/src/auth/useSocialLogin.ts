import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-auth-session/providers/facebook';

WebBrowser.maybeCompleteAuthSession();

type Provider = 'google' | 'facebook';
type Handlers = {
  onToken: (provider: Provider, token: string) => void;
  onError: (message: string) => void;
};

const googleIds = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
};
const facebookAppId = process.env.EXPO_PUBLIC_FACEBOOK_APP_ID;

const googleReady = Platform.select({
  web: !!googleIds.webClientId,
  ios: !!googleIds.iosClientId,
  android: !!googleIds.androidClientId,
  default: false,
});
const facebookReady = !!facebookAppId;

function useGoogleOn({ onToken, onError }: Handlers) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(googleIds);

  useEffect(() => {
    if (response?.type === 'success') {
      const token = response.params?.id_token;
      if (token) onToken('google', token);
      else onError('Google sign-in failed.');
    } else if (response?.type === 'error') {
      onError('Google sign-in failed.');
    }
  }, [response, onError, onToken]);

  return () => {
    if (request) void promptAsync();
  };
}

const useGoogleOff = ({ onError }: Handlers) => () =>
  onError('Google sign-in is coming soon.');

function useFacebookOn({ onToken, onError }: Handlers) {
  const [request, response, promptAsync] =
    Facebook.useAuthRequest({ clientId: facebookAppId! });

  useEffect(() => {
    if (response?.type === 'success') {
      const token =
        response.authentication?.accessToken ??
        response.params?.access_token;
      if (token) onToken('facebook', token);
      else onError('Facebook sign-in failed.');
    } else if (response?.type === 'error') {
      onError('Facebook sign-in failed.');
    }
  }, [response, onError, onToken]);

  return () => {
    if (request) void promptAsync();
  };
}

const useFacebookOff = ({ onError }: Handlers) => () =>
  onError('Facebook sign-in is coming soon.');

const useGoogle = googleReady ? useGoogleOn : useGoogleOff;
const useFacebook = facebookReady ? useFacebookOn : useFacebookOff;

export function useSocialLogin(handlers: Handlers) {
  const google = useGoogle(handlers);
  const facebook = useFacebook(handlers);

  return (provider: 'google' | 'facebook' | 'apple') => {
    if (provider === 'google') return google();
    if (provider === 'facebook') return facebook();
    handlers.onError('Apple sign-in is coming soon.');
  };
}
