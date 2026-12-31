/** @jest-environment jsdom */

import { loadSharedPageProps } from '~/utils/pageProps';

describe('loadSharedPageProps', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('asks the server once per locale', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: () => ({ enableSendingInvites: true }) });
    await Promise.all([loadSharedPageProps('de'), loadSharedPageProps('de')]);
    await loadSharedPageProps('de');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await loadSharedPageProps('fr');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries after a failure', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(loadSharedPageProps('it')).rejects.toThrow('500');

    fetchMock.mockResolvedValue({ ok: true, json: () => ({}) });
    await expect(loadSharedPageProps('it')).resolves.toEqual({});
  });
});
