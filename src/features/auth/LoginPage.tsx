import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Feedback';
import { FormField } from '@/components/ui/Form';
import { Input, PasswordInput } from '@/components/ui/Input';
import { AuthLayout } from '@/layouts/AuthLayout';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!username.trim() || !password) {
      setFormError('Please enter your Admission ID or registered mobile number and password.');
      return;
    }
    setFormError('Authentication integration will be enabled in Phase 04.');
  };

  return (
    <AuthLayout>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Sign in to LMS v3</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your Admission ID or registered mobile number to access your portal.
        </p>
      </div>

      {formError ? (
        <div className="mb-4">
          <Alert variant="info">{formError}</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormField label="Admission ID or Mobile Number" htmlFor="login-username" required>
          <Input
            id="login-username"
            name="username"
            autoComplete="username"
            placeholder="e.g. ADM2026001 or 9876543210"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </FormField>

        <FormField label="Password" htmlFor="login-password" required>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <Button type="submit" className="w-full">
          Sign In
        </Button>
      </form>
    </AuthLayout>
  );
}
