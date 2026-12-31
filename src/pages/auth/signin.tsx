import Image from 'next/image';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  SiAuth0,
  SiAuthelia,
  SiAuthentik,
  SiGithub,
  SiGitlab,
  SiGoogle,
  SiKeycloak,
} from '@icons-pack/react-simple-icons';
import { type GetServerSideProps, type NextPage } from 'next';
import { type ClientSafeProvider, getProviders, signIn } from 'next-auth/react';
import { type TFunction, useTranslation } from 'next-i18next';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { LanguageSelector } from '~/components/LanguageSelector';
import { Button } from '~/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormMessage,
} from '~/components/ui/form';
import { Input } from '~/components/ui/input';
import { Skeleton } from '~/components/ui/skeleton';
import { env } from '~/env';
import { VERIFICATION_REQUEST_LIMITED_ERROR } from '~/lib/verificationCode';
import { getServerAuthSession } from '~/server/auth';
import { customServerSideTranslations } from '~/utils/i18n/server';
import VerificationStep from './VerificationStep';

const providerSvgs = {
  github: <SiGithub />,
  google: <SiGoogle />,
  authentik: <SiAuthentik />,
  authelia: <SiAuthelia />,
  auth0: <SiAuth0 />,
  keycloak: <SiKeycloak />,
  gitlab: <SiGitlab />,
};

const providerTypeGuard = (providerId: string): providerId is keyof typeof providerSvgs =>
  providerId in providerSvgs;

const emailSchema = (t: TFunction) =>
  z.object({
    email: z
      .string({
        error: (issue) => (undefined === issue.input ? t('errors.email_required') : undefined),
      })
      .email({ message: t('errors.email_invalid') }),
  });

type EmailFormValues = z.infer<ReturnType<typeof emailSchema>>;

const Home: NextPage<{
  error: string;
  feedbackEmail: string;
  providers: ClientSafeProvider[];
  callbackUrl?: string;
  oauthAutoRedirect: boolean;
}> = ({ error, providers: serverProviders, feedbackEmail, callbackUrl, oauthAutoRedirect }) => {
  const { t } = useTranslation();
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'success'>('idle');
  const [showVerificationStep, setShowVerificationStep] = useState(false);
  // The normalised address the code was issued to; the callback must use the same identifier.
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [providers, setProviders] = useState<ClientSafeProvider[]>(serverProviders);
  const [isLoadingProviders, setIsLoadingProviders] = useState(false);

  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema(t)),
    defaultValues: {
      email: '',
    },
  });

  // Client-side fallback for getProviders when server-side call fails
  useEffect(() => {
    if (serverProviders.length > 0) {
      return;
    }

    void (async () => {
      setIsLoadingProviders(true);
      try {
        const clientProviders = await getProviders();
        if (clientProviders && Object.keys(clientProviders).length > 0) {
          setProviders(Object.values(clientProviders));
        } else {
          throw new Error('No providers returned from getProviders()');
        }
      } catch (providerError) {
        console.error('Error fetching providers client-side:', providerError);
        toast.error(t('errors.no_providers'), { duration: 8000 });
      } finally {
        setIsLoadingProviders(false);
      }
    })();
  }, [serverProviders.length, t]);

  const showSignInError = useCallback(
    (signInError: string) => {
      if ('SignupDisabled' === signInError) {
        toast.error(t('errors.signup_disabled'), { duration: 5000 });
      } else if (VERIFICATION_REQUEST_LIMITED_ERROR === signInError) {
        toast.error(t('errors.email_rate_limited'), { duration: 8000 });
      } else if ('SessionRequired' === signInError) {
        return;
      } else {
        toast.error(t('errors.signin_error', { error: signInError }));
        console.error('Error during sign-in:', signInError);
      }
    },
    [t],
  );

  useEffect(() => {
    if (error) {
      showSignInError(error);
    }
  }, [error, showSignInError]);

  useEffect(() => {
    const oauthProviders = providers.filter((provider) => 'oauth' === provider.type);
    // SessionRequired indicates an unauthenticated route redirect, not a failed sign-in.
    const hasSignInError = Boolean(error && 'SessionRequired' !== error);
    const shouldAutoRedirect =
      oauthAutoRedirect && !hasSignInError && 1 === oauthProviders.length && 1 === providers.length;

    const oauthProvider = oauthProviders[0];
    if (shouldAutoRedirect && oauthProvider && !showVerificationStep && !isLoadingProviders) {
      void signIn(oauthProvider.id, { callbackUrl }).catch(() => {
        toast.error(t('errors.signin_failed'));
      });
    }
  }, [
    oauthAutoRedirect,
    error,
    showVerificationStep,
    providers,
    isLoadingProviders,
    callbackUrl,
    t,
  ]);

  const onEmailSubmit = useCallback(async () => {
    setEmailStatus('sending');
    const email = emailForm.getValues().email.trim().toLowerCase();
    setSubmittedEmail(email);
    setShowVerificationStep(true);
    const result = await signIn('email', { email, callbackUrl, redirect: false });
    if (result?.error) {
      // No code was sent (throttled, sign-up disabled or the e-mail failed): go back to the form.
      setShowVerificationStep(false);
      setEmailStatus('idle');
      showSignInError(result.error);
      return;
    }
    setEmailStatus('success');
  }, [emailForm, setShowVerificationStep, callbackUrl, showSignInError]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (showVerificationStep) {
        e.preventDefault();
        setShowVerificationStep(false);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
    };
  }, [showVerificationStep]);

  const handleProviderSignIn = useCallback(
    (providerId: string) => () => signIn(providerId, { callbackUrl }),
    [callbackUrl],
  );

  const renderField = useCallback(
    ({ field: formField }: any) => (
      <FormItem>
        <FormControl>
          <Input
            placeholder={t('auth.email_placeholder')}
            className="h-12 w-[300px] text-base"
            type="email"
            {...formField}
          />
        </FormControl>
        <FormDescription />
        <FormMessage />
      </FormItem>
    ),
    [t],
  );

  const feedbackEmailLink = useMemo(() => `mailto:${feedbackEmail}`, [feedbackEmail]);

  if (showVerificationStep) {
    return (
      <VerificationStep
        feedbackEmail={feedbackEmail}
        email={submittedEmail}
        callbackUrl={callbackUrl}
      />
    );
  }

  return (
    <>
      <main className="flex h-full flex-col justify-center lg:justify-normal">
        <div className="flex flex-col items-center lg:mt-20">
          <div className="mb-4 flex flex-col items-center gap-3">
            <Image src="/logo.svg" alt="" width={56} height={56} priority />
            <p className="text-foreground text-[2rem] font-bold tracking-tight">
              {t('meta.application_name')}
            </p>
          </div>
          <div className="mb-10 flex items-center gap-4">
            <LanguageSelector />
          </div>

          {isLoadingProviders ? (
            <div className="flex w-[300px] flex-col gap-3">
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
            </div>
          ) : (
            <>
              {providers.length === 0 ? (
                <div className="text-muted-foreground flex w-[300px] flex-col items-center gap-4 text-center">
                  <p className="text-lg font-semibold">{t('auth.no_providers_configured')}</p>
                  <p className="text-sm">
                    {t('auth.no_providers_instructions')}{' '}
                    <a
                      className="text-primary underline"
                      href="https://github.com/oss-apps/split-pro/blob/main/docker/README.md"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t('auth.setup_instructions')}
                    </a>
                    .
                  </p>
                </div>
              ) : (
                <>
                  {providers
                    .filter((provider) => 'email' !== provider.id)
                    .map((provider) => (
                      <Button
                        variant="outline"
                        className="mx-auto my-2 flex h-12 w-[300px] items-center gap-3 text-base"
                        onClick={handleProviderSignIn(provider.id)}
                        key={provider.id}
                      >
                        {providerTypeGuard(provider.id) && providerSvgs[provider.id]}
                        {t('auth.continue_with', { provider: provider.name })}
                      </Button>
                    ))}
                  {providers && 2 === providers.length && (
                    <div className="mt-6 flex w-[300px] items-center justify-between gap-2">
                      <p className="bg-background z-10 ml-[150px] -translate-x-1/2 px-4 text-sm">
                        {t('ui.or')}
                      </p>
                      <div className="bg-border absolute h-px w-[300px]" />
                    </div>
                  )}
                  {providers.find((provider) => 'email' === provider.id) ? (
                    <>
                      <Form {...emailForm}>
                        <form
                          onSubmit={emailForm.handleSubmit(onEmailSubmit)}
                          className="mt-4 flex flex-col gap-3"
                        >
                          <FormField
                            control={emailForm.control}
                            name="email"
                            render={renderField}
                          />
                          <Button
                            className="h-12 w-[300px] text-base"
                            type="submit"
                            disabled={'sending' === emailStatus}
                          >
                            {'sending' === emailStatus
                              ? t('auth.sending')
                              : t('auth.send_magic_link')}
                          </Button>
                        </form>
                      </Form>
                    </>
                  ) : null}
                </>
              )}
              {feedbackEmail && (
                <p className="text-muted-foreground mt-6 w-[300px] text-center text-sm">
                  {t('auth.trouble_logging_in')}
                  <br />
                  {/* oxlint-disable-next-line next/no-html-link-for-pages */}
                  <a className="underline" href={feedbackEmailLink}>
                    {feedbackEmail ?? ''}
                  </a>
                </p>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
};

export default Home;

export const getServerSideProps: GetServerSideProps = async (context) => {
  const session = await getServerAuthSession(context);
  let providers: Record<string, ClientSafeProvider> | null = null;
  try {
    providers = await getProviders();
  } catch (error) {
    console.error(error);
  }
  const { callbackUrl, error } = context.query;

  if (session) {
    const redirectUrl = env.DEFAULT_HOMEPAGE == '/home' ? '/balances' : env.DEFAULT_HOMEPAGE;
    const destination = callbackUrl && !Array.isArray(callbackUrl) ? callbackUrl : redirectUrl;

    return {
      redirect: {
        destination: destination ?? '/balances',
        permanent: false,
      },
    };
  }

  return {
    props: {
      ...(await customServerSideTranslations(context.locale, ['common'])),
      error: typeof error === 'string' ? error : '',
      feedbackEmail: env.FEEDBACK_EMAIL ?? '',
      providers: Object.values(providers ?? {}),
      callbackUrl: callbackUrl && !Array.isArray(callbackUrl) ? callbackUrl : '',
      oauthAutoRedirect: env.OAUTH_AUTO_REDIRECT,
    },
  };
};
