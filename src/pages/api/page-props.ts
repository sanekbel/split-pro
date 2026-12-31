import { type NextApiRequest, type NextApiResponse } from 'next';

import i18nConfig from '@/next-i18next.config.js';
import { getSharedPageProps } from '~/server/pageProps';

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  const { locale } = req.query;
  if ('string' !== typeof locale || !i18nConfig.i18n.locales.includes(locale)) {
    res.status(400).json({ error: 'Unknown locale' });
    return;
  }
  res.setHeader('Cache-Control', 'no-cache');
  res.status(200).json(await getSharedPageProps(locale));
};

export default handler;
