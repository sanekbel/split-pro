import { useTheme } from 'next-themes';
import Head from 'next/head';
import React from 'react';

/** Matches the browser and status bar to `--background` of the current theme. */
export const ThemeColor: React.FC = () => {
  const { resolvedTheme } = useTheme();

  return (
    <Head>
      <meta
        key="theme-color"
        name="theme-color"
        content={'light' === resolvedTheme ? '#f2f5fa' : '#070a10'}
      />
    </Head>
  );
};
