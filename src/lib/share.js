export const shareLink = async (url, nav = navigator) => {
  if (nav.share) {
    try {
      await nav.share({ title: 'Decide for Me', url });
      return 'shared';
    } catch (error) {
      if (error && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await nav.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
};
