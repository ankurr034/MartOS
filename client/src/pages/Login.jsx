import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiError } from '../lib/api.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showSlug, setShowSlug] = useState(false);
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  async function onSubmit(values) {
    try {
      // Only send slug if the user filled it in.
      const payload = { email: values.email, password: values.password };
      if (values.slug) payload.slug = values.slug.trim();
      await login(payload);
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // If the backend says the email spans multiple shops, reveal the slug field.
      const msg = apiError(err);
      if (/more than one shop/i.test(msg)) setShowSlug(true);
      toast.error(msg);
    }
  }

  return (
    <AuthLayout title="Sign in to MartOS" subtitle="Welcome back. Enter your details to continue.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label="Email"
          type="email"
          placeholder="owner@myshop.com"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password', { required: 'Password is required' })}
        />

        {showSlug && (
          <Input
            label="Shop ID (slug)"
            placeholder="sharma-mart"
            error={errors.slug?.message}
            {...register('slug')}
          />
        )}

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        New to MartOS?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Start your free trial
        </Link>
      </p>
    </AuthLayout>
  );
}
