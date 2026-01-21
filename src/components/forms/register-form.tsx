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
import { useState } from 'react';
import { useLocale } from '@/providers/locale-provider';
import { Loader2, User, Mail, Lock, Eye, EyeOff } from 'lucide-react';

export function RegisterForm() {
  const { register } = useAuth();
  const { t } = useLocale();

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
              <div className="flex gap-1 h-1 mt-2">
                <div
                  className={`flex-1 rounded-full bg-gray-200 ${form.watch('password')?.length > 0 ? (form.watch('password')?.length >= 8 ? 'bg-red-500' : 'bg-red-500') : ''}`}
                />
                <div
                  className={`flex-1 rounded-full bg-gray-200 ${form.watch('password')?.length >= 8 ? 'bg-yellow-500' : ''}`}
                />
                <div
                  className={`flex-1 rounded-full bg-gray-200 ${form.watch('password')?.length >= 10 && /[A-Z]/.test(form.watch('password')) && /[0-9]/.test(form.watch('password')) ? 'bg-green-500' : ''}`}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {t('validation.passwordStrength', 'Use 8+ chars, mix numbers & capitals')}
              </p>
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
      </form>
    </Form>
  );
}
