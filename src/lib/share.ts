/** Native share sheet when available, otherwise copy to clipboard. 'failed' = neither worked: show the text for manual copy. */
export async function shareOrCopy(data: { title?: string; text?: string; url?: string }): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText([data.text, data.url].filter(Boolean).join(' '));
    return 'copied';
  } catch {
    return 'failed';
  }
}
