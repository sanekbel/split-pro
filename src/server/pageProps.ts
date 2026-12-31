import { env } from '~/env';
import {
  isBankConnectionConfigured,
  whichBankConnectionConfigured,
} from '~/server/bankTransactionHelper';
import { customServerSideTranslations } from '~/utils/i18n/server';

/** Public settings and translations: `/api/page-props` serves them without a session. */
export const getSharedPageProps = async (locale: string) => ({
  feedbackPossible: Boolean(env.FEEDBACK_EMAIL),
  enableSendingInvites: env.ENABLE_SENDING_INVITES,
  bankConnectionEnabled: isBankConnectionConfigured(),
  bankConnection: whichBankConnectionConfigured(),
  maxUploadFileSizeMB: env.UPLOAD_MAX_FILE_SIZE_MB,
  ...(await customServerSideTranslations(locale, ['common', 'categories', 'currencies'])),
});

export type SharedPageProps = Awaited<ReturnType<typeof getSharedPageProps>>;
