import { useMutation } from '@tanstack/react-query';
import { useRef, type ReactNode } from 'react';
import { config } from '~/config';
import { track } from '~/lib/analytics';
import { submitInquiry } from '~/lib/site.functions';
import { Button } from '~/components/ui/button';
import {
  Field,
  focusError,
  FormError,
  formValues,
  PRIVACY,
  Sent,
  Small,
  Trap
} from './form';

/** Name, email, phone and message, for every form that isn't a viewing. */
export function InquiryForm({
  kind,
  slug,
  submit,
  messageLabel = 'Your message',
  messageOptional = false,
  done,
  children
}: {
  kind: 'message' | 'valuation' | 'contact';
  slug?: string;
  submit: string;
  messageLabel?: string;
  messageOptional?: boolean;
  done: string;
  children?: (errors: Record<string, string> | undefined) => ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const send = useMutation({
    mutationFn: (data: Record<string, string>) =>
      submitInquiry({ data: { ...data, kind, slug } }),
    onSuccess: (result) => {
      if (result.ok) track('inquiry_sent', { kind });
      else if (form.current) focusError(form.current);
    }
  });
  const errors = send.data && !send.data.ok ? send.data.errors : undefined;
  if (send.data?.ok)
    return (
      <Sent>
        <p className='title-2'>Thank you. I have it.</p>
        <p className='mt-2 text-soft'>{done}</p>
      </Sent>
    );
  return (
    <form
      ref={form}
      noValidate
      className='relative grid gap-4'
      onSubmit={(event) => {
        event.preventDefault();
        send.mutate(formValues(event.currentTarget));
      }}
    >
      <Trap />
      {children?.(errors)}
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Name' name='name' autoComplete='name' errors={errors} />
        <Field
          label='Email'
          name='email'
          type='email'
          autoComplete='email'
          errors={errors}
        />
      </div>
      <Field
        label='Phone'
        name='phone'
        type='tel'
        autoComplete='tel'
        optional
        errors={errors}
      />
      <Field
        label={messageLabel}
        name='message'
        multiline
        rows={5}
        optional={messageOptional}
        errors={errors}
      />
      <FormError>
        {errors?.form ??
          (send.isError
            ? `This didn’t send. Check your connection and try again, or call me on ${config.agent.phone}.`
            : null)}
      </FormError>
      <div className='flex flex-wrap items-center gap-x-5 gap-y-3'>
        <Button type='submit' disabled={send.isPending}>
          {send.isPending ? 'Sending…' : submit}
        </Button>
        <Small className='max-w-xs flex-1 basis-52'>{PRIVACY}</Small>
      </div>
    </form>
  );
}
