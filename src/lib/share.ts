export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export type ShareNavigator = {
  share?: (data: ShareData) => Promise<void>;
  clipboard?: { writeText: (text: string) => Promise<void> };
};

const isAbortError = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'name' in error &&
  error.name === 'AbortError';

export const shareLink = async (
  url: string,
  nav: ShareNavigator = navigator,
): Promise<ShareOutcome> => {
  if (nav.share) {
    try {
      await nav.share({ title: 'Decide for Me', url });
      return 'shared';
    } catch (error) {
      if (isAbortError(error)) return 'cancelled';
    }
  }
  if (!nav.clipboard) return 'failed';
  try {
    await nav.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
};
