/** One HTML file of the built site. */
export interface PageFile {
  file: string;
  title: string;
  description: string;
  /** Public address. The not-found page has none. */
  url?: string;
  image?: string;
  html: string;
}
