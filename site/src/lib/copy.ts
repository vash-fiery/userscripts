import { toast } from 'sonner';

/** Copies text, and says so. */
export async function copy(text: string | Promise<string>, what: string) {
  try {
    // Safari only allows a copy during the tap, so the clipboard gets a
    // promise of text that still has to load.
    const blob = Promise.resolve(text).then(
      (t) => new Blob([t], { type: 'text/plain' }),
    );
    await navigator.clipboard.write([
      new ClipboardItem({ 'text/plain': blob }),
    ]);
    toast.success(`${what} copied`);
  } catch {
    toast.error(`${what} couldn’t be copied`);
  }
}
