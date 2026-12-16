export type WebsitePlatform =
  | 'WordPress'
  | 'Shopify'
  | 'Wix'
  | 'Squarespace'
  | 'Webflow'
  | 'Next.js / React'
  | 'Custom / Other';

export function detectWebsitePlatform(params: {
  html: string;
  headers: Record<string, string>;
}): WebsitePlatform {
  const htmlLower = params.html.toLowerCase();
  const poweredBy = (params.headers['x-powered-by'] || '').toLowerCase();
  const server = (params.headers['server'] || '').toLowerCase();

  if (
    htmlLower.includes('/wp-content/') ||
    htmlLower.includes('/wp-includes/') ||
    htmlLower.includes('name="generator" content="wordpress')
  ) {
    return 'WordPress';
  }
  if (
    htmlLower.includes('cdn.shopify.com') ||
    htmlLower.includes('shopify.theme') ||
    Boolean(params.headers['x-shopid'])
  ) {
    return 'Shopify';
  }
  if (
    htmlLower.includes('static.wixstatic.com') ||
    htmlLower.includes('static.parastorage.com') ||
    Boolean(params.headers['x-wix-request-id'])
  ) {
    return 'Wix';
  }
  if (htmlLower.includes('static1.squarespace.com') || server.includes('squarespace')) {
    return 'Squarespace';
  }
  if (htmlLower.includes('website-files.com') || htmlLower.includes('data-wf-domain')) {
    return 'Webflow';
  }
  if (htmlLower.includes('__next_data__') || poweredBy.includes('next.js') || htmlLower.includes('/_next/static/')) {
    return 'Next.js / React';
  }
  return 'Custom / Other';
}
