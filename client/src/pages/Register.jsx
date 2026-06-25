import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import Input, { Select } from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { apiError } from '../lib/api.js';

// Two-step shop-setup wizard:
//   Step 1 -> shop details, Step 2 -> owner account.
export default function Register() {
  const { register: registerShop } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  const {
    register, handleSubmit, trigger, watch,
    formState: { errors, isSubmitting },
  } = useForm({ mode: 'onTouched', defaultValues: { businessType: 'mart' } });

  // Validate step-1 fields before advancing.
  async function next() {
    const ok = await trigger(['shopName', 'businessType', 'phone']);
    if (ok) setStep(2);
  }

  async function onSubmit(values) {
    try {
      await registerShop({
        shopName: values.shopName,
        businessType: values.businessType,
        phone: values.phone,
        ownerName: values.ownerName,
        email: values.email,
        password: values.password,
      });
      toast.success('Shop created! Your 14-day trial has started.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(apiError(err));
    }
  }

  return (
    <AuthLayout
      title="Start your free trial"
      subtitle="Set up your shop in two quick steps — no credit card needed."
    >
      {/* Step indicator */}
      <div className="mb-8 flex items-center gap-3">
        {[1, 2].map((s) => (
          <div key={s} className="flex flex-1 items-center gap-3">
            <span
              className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold
                ${step >= s ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-500'}`}
            >
              {s}
            </span>
            <span className={`text-sm font-medium ${step >= s ? 'text-ink-800' : 'text-ink-400'}`}>
              {s === 1 ? 'Shop details' : 'Your account'}
            </span>
            {s === 1 && <div className="h-px flex-1 bg-ink-100" />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {step === 1 && (
          <>
            <Input
              label="Shop name"
              placeholder="Sharma Mart"
              error={errors.shopName?.message}
              {...register('shopName', { required: 'Shop name is required' })}
            />
            <Select
              label="Business type"
              error={errors.businessType?.message}
              {...register('businessType', { required: true })}
            >
              <option value="mart">Supermarket / Mart</option>
              <option value="grocery">Kirana / Grocery</option>
              <option value="retail">Retail shop</option>
              <option value="wholesale">Wholesale</option>
              <option value="other">Other</option>
            </Select>
            <Input
              label="Phone"
              type="tel"
              placeholder="9876543210"
              error={errors.phone?.message}
              {...register('phone', {
                required: 'Phone is required',
                minLength: { value: 10, message: 'Enter a valid phone number' },
              })}
            />

            <Button type="button" size="lg" className="w-full" onClick={next}>
              Continue <ArrowRight size={18} />
            </Button>
          </>
        )}

        {step === 2 && (
          <>
            <Input
              label="Your name"
              placeholder="Ramesh Sharma"
              error={errors.ownerName?.message}
              {...register('ownerName', { required: 'Your name is required' })}
            />
            <Input
              label="Email"
              type="email"
              placeholder="owner@myshop.com"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
              })}
            />
            <Input
              label="Password"
              type="password"
              placeholder="At least 6 characters"
              error={errors.password?.message}
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters' },
              })}
            />
            <Input
              label="Confirm password"
              type="password"
              placeholder="Re-enter password"
              error={errors.confirm?.message}
              {...register('confirm', {
                required: 'Please confirm your password',
                validate: (v) => v === watch('password') || 'Passwords do not match',
              })}
            />

            <div className="flex gap-3">
              <Button type="button" variant="secondary" size="lg" onClick={() => setStep(1)}>
                <ArrowLeft size={18} /> Back
              </Button>
              <Button type="submit" size="lg" className="flex-1" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : 'Create my shop'}
              </Button>
            </div>
          </>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
