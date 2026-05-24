import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import React, { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { LoginFormValues, loginSchema } from '../auth/authSchema';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { authApi } from '../services/authApi';
import { useAuthStore } from '../store/authStore';

const getErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }
  return 'Unable to sign in. Please try again.';
};

export default function LoginScreen() {
  const [showPassword, setShowPassword] = useState(false);
  const setSession = useAuthStore((state) => state.setSession);
  const setLoading = useAuthStore((state) => state.setLoading);
  const setAuthError = useAuthStore((state) => state.setError);
  const isLoading = useAuthStore((state) => state.isLoading);
  const authError = useAuthStore((state) => state.error);

  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
    mode: 'onSubmit',
  });

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onMutate: () => {
      setLoading(true);
      setAuthError(null);
    },
    onSuccess: async (session) => {
      await setSession(session);
    },
    onError: (error) => {
      const message = getErrorMessage(error);
      setAuthError(message);
      setError('password', { type: 'server', message });
    },
    onSettled: () => {
      setLoading(false);
    },
  });

  const logoSource = useMemo(
    () => require('../../assets/images/icon.png'),
    []
  );

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center mb-6">
            <View className="w-16 h-16 bg-orange-50 rounded-2xl items-center justify-center mb-3">
              <Image source={logoSource} style={{ width: 36, height: 36 }} />
            </View>
            <Text className="text-slate-800 text-lg font-extrabold">Welcome back</Text>
            <Text className="text-slate-500 text-xs font-semibold mt-1">
              Sign in to manage billing and inventory
            </Text>
          </View>

          <View className="bg-white border border-slate-100 rounded-2xl p-4">
            <Controller
              control={control}
              name="identifier"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Email or phone"
                  placeholder="you@company.com or +91"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.identifier?.message}
                  leftIcon={
                    <MaterialCommunityIcons name="account" size={18} color="#94A3B8" />
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <AppInput
                  label="Password"
                  placeholder="Enter your password"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  value={value}
                  onBlur={onBlur}
                  onChangeText={onChange}
                  error={errors.password?.message}
                  leftIcon={
                    <MaterialCommunityIcons name="lock" size={18} color="#94A3B8" />
                  }
                  rightIcon={
                    <TouchableOpacity
                      onPress={() => setShowPassword((prev) => !prev)}
                      activeOpacity={0.7}
                    >
                      <MaterialCommunityIcons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color="#94A3B8"
                      />
                    </TouchableOpacity>
                  }
                />
              )}
            />

            {authError && (
              <Text className="text-red-500 text-xs font-semibold mb-3 ml-1">
                {authError}
              </Text>
            )}

            <AppButton
              title="Login"
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              disabled={isLoading}
              className="mt-1"
            />
          </View>

          <View className="items-center mt-6">
            <Text className="text-slate-400 text-[11px] font-medium">
              Authorized staff only
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
