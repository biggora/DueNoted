'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { Loader2, User, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { PasswordStrengthIndicator } from '@/components/shared/password-strength-indicator';
import { clientLogger } from '@/lib/client-logger';

export function RegisterForm() {
  const { register } = useAuth();
  const { t } = useLocale();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [providers, setProviders] = useState<Array<{ slug: string; name: string }>>([]);

  useEffect(() => {
    fetch('/api/auth/providers')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProviders(data.data);
      })
      .catch((err) =>
        clientLogger.error('Failed to load auth providers', { context: 'RegisterForm', err })
      );
  }, []);

  const registerSchema = z.object({
    name: z.string().min(2, t('validation.nameMin', 'Name must be at least 2 characters')),
    email: z.string().email(t('validation.emailInvalid', 'Invalid email')),
    password: z
      .string()
      .min(8, t('validation.passwordMin', 'Password must be at least 8 characters')),
  });

  type RegisterFormValues = z.infer<typeof registerSchema>;

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  async function onSubmit(data: RegisterFormValues) {
    setLoading(true);
    try {
      await register(data);
      toast.success(t('auth.registerSuccess', 'Account created successfully'));
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('validation.genericError', 'Something went wrong'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        {/* Name Field */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-gray-700 font-medium">{t('auth.name')}</FormLabel>
              <FormControl>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t('auth.namePlaceholder', 'John Doe')}
                    className="pl-9 border-gray-300 focus:border-primary focus:ring-primary"
                    autoComplete="name"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Email Field */}
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-gray-700 font-medium">{t('auth.email')}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={t('auth.emailPlaceholder', 'name@example.com')}
                    className="pl-9 border-gray-300 focus:border-primary focus:ring-primary"
                    autoComplete="email"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Password Field */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-gray-700 font-medium">{t('auth.password')}</FormLabel>
              <FormControl>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('auth.passwordPlaceholder', '••••••••')}
                    className="pl-9 pr-10 border-gray-300 focus:border-primary focus:ring-primary"
                    autoComplete="new-password"
                    {...field}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </FormControl>
              <FormMessage />
              {/* Password Strength Indicator */}
              <PasswordStrengthIndicator password={form.watch('password')} />
            </FormItem>
          )}
        />

        {/* Sign Up Button */}
        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3"
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {loading
            ? t('auth.creatingAccount', 'Creating account...')
            : t('auth.registerButton', 'Create account')}
        </Button>

        {/* Social Login Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-gray-300"></span>
          </div>
          <span className="relative px-4 bg-white text-sm text-muted-foreground">
            {t('auth.orContinueWith', 'Or continue with')}
          </span>
        </div>

        {/* Social Login Buttons */}
        <div className="grid grid-cols-2 gap-4">
          {providers.map((provider) => (
            <Button
              key={provider.slug}
              variant="outline"
              type="button"
              className="w-full font-medium"
              onClick={() => (window.location.href = `/api/auth/${provider.slug}`)}
            >
              {/* Fallback Icon */}
              <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
              </svg>
              {provider.name}
            </Button>
          ))}
        </div>
      </form>
    </Form>
  );
}
