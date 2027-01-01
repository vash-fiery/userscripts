/// <reference types="vite/client" />

declare module '@fontsource-variable/*';

declare module 'virtual:userscripts' {
  import type { Userscript } from '@/lib/userscript';
  const scripts: Userscript[];
  export default scripts;
}
