import { useMutation } from '@tanstack/react-query';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { config } from '~/config';
import { FormError } from '~/components/site/form';
import { Page } from '~/components/site/page';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { authClient } from '~/lib/auth-client';
import { getOwnerSession } from '~/lib/owner.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/sign-in')({
  beforeLoad: async () => {
    if (await getOwnerSession()) throw redirect({ to: '/dashboard' });
  },
  head: () =>
    seo({ title: `Agent sign-in | ${config.brand.name}`, noindex: true }),
  component: SignInPage
});

function SignInPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: 'sign-in'
      });
      if (error) throw new Error(error.message ?? 'The code was not sent.');
    },
    onSuccess: () =>
      navigate({ to: '/sign-in/otp', search: { email: email.trim() } })
  });
  return (
    <Page footer={false}>
      <div className='sheet py-14 md:py-24'>
        <div className='max-w-md'>
          <h1 className='title-1'>Agent sign-in</h1>
          <p className='mt-4 text-soft'>
            Enter your work email and I’ll send a six-digit code. Visitors don’t
            need an account.
          </p>
          <form
            className='mt-8 grid gap-4'
            onSubmit={(event) => {
              event.preventDefault();
              send.mutate();
            }}
          >
            <div>
              <label htmlFor='email' className='mb-1.5 block text-sm'>
                Email
              </label>
              <Input
                id='email'
                type='email'
                autoComplete='email'
                required
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  send.reset();
                }}
              />
            </div>
            <FormError>{send.error?.message}</FormError>
            <Button type='submit' disabled={send.isPending} className='w-fit'>
              {send.isPending ? 'Sending…' : 'Send me a code'}
            </Button>
          </form>
        </div>
      </div>
    </Page>
  );
}
