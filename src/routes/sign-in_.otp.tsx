import { useMutation } from '@tanstack/react-query';
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate
} from '@tanstack/react-router';
import { useState } from 'react';
import { config } from '~/config';
import { FormError } from '~/components/site/form';
import { Page } from '~/components/site/page';
import { Button } from '~/components/ui/button';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '~/components/ui/input-otp';
import { authClient } from '~/lib/auth-client';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-in_/otp')({
  validateSearch: (search: Record<string, unknown>) => ({
    email: typeof search.email === 'string' ? search.email.trim() : ''
  }),
  beforeLoad: ({ search }) => {
    if (!search.email) throw redirect({ to: '/sign-in' });
  },
  head: () =>
    seo({ title: `Enter your code | ${config.brand.name}`, noindex: true }),
  component: CodePage
});

function CodePage() {
  const navigate = useNavigate();
  const { email } = Route.useSearch();
  const [otp, setOtp] = useState('');
  const verify = useMutation({
    mutationFn: async (code: string) => {
      const { error } = await authClient.signIn.emailOtp({ email, otp: code });
      if (error)
        throw new Error('That code didn’t work. Check it, or send a new one.');
    },
    onSuccess: () => navigate({ to: '/dashboard' })
  });
  const resend = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: 'sign-in'
      });
      if (error) throw new Error(error.message ?? 'The code was not sent.');
    }
  });
  return (
    <Page footer={false}>
      <div className='sheet py-14 md:py-24'>
        <div className='max-w-md'>
          <h1 className='title-1'>Enter your code</h1>
          <p className='mt-4 text-soft'>
            If <span className='text-ink'>{email}</span> belongs to the agent, a
            six-digit code is on its way. It works for five minutes.
          </p>
          <form
            className='mt-8 grid gap-5'
            onSubmit={(event) => {
              event.preventDefault();
              verify.mutate(otp);
            }}
          >
            <InputOTP
              // The only thing to do here, and the page says so first.
              // oxlint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              aria-label='Six-digit code'
              autoComplete='one-time-code'
              maxLength={6}
              value={otp}
              onChange={(value) => {
                setOtp(value);
                verify.reset();
              }}
              onComplete={(value: string) => verify.mutate(value)}
            >
              <InputOTPGroup>
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
            <FormError>
              {verify.error?.message ?? resend.error?.message}
            </FormError>
            <div className='flex items-center gap-5'>
              <Button
                type='submit'
                disabled={otp.length < 6 || verify.isPending}
              >
                {verify.isPending ? 'Checking…' : 'Sign in'}
              </Button>
              <button
                type='button'
                className='link text-sm'
                disabled={resend.isPending}
                onClick={() => resend.mutate()}
              >
                {resend.isPending
                  ? 'Sending…'
                  : resend.isSuccess
                    ? 'New code sent'
                    : 'Send a new code'}
              </button>
            </div>
            <Link to='/sign-in' className='link text-sm text-soft'>
              Use a different email
            </Link>
          </form>
        </div>
      </div>
    </Page>
  );
}
