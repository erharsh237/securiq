import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import { detectWebsitePlatform, type WebsitePlatform } from './platformDetector';

export interface WebsiteAuditFinding {
  id: string;
  category: 'SSL' | 'Headers' | 'Exposure' | 'DNS' | 'Cookies' | 'MixedContent';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'PASS';
  title: string;
  plainLanguage: string;
  fix: string;
}

export interface MalwareSkimmerFinding {
  id: string;
  category: 'MagecartSkimmer' | 'ObfuscatedJS' | 'UnknownScript' | 'HiddenIframe' | 'BotCloaking';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  title: string;
  indicator: string;
  plainLanguage: string;
  fix: string;
}

export interface WebsiteAuditResult {
  targetUrl: string;
  domain: string;
  detectedPlatform: WebsitePlatform;
  auditScore: number;
  auditFindings: WebsiteAuditFinding[];
  malwareFindings: MalwareSkimmerFinding[];
  scriptsAnalyzed: number;
}

const TRUSTED_SCRIPT_DOMAINS = [
  'cdn.shopify.com',
  'static.wixstatic.com',
  'static.parastorage.com',
  'static1.squarespace.com',
  'assets.website-files.com',
  's0.wp.com',
  'stats.wp.com',
  'checkout.razorpay.com',
  'js.stripe.com',
  'www.googletagmanager.com',
  'www.google-analytics.com',
  'ajax.googleapis.com',
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'connect.facebook.net',
];

export function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const norm = ip.toLowerCase();
    return (
      norm === '::1' ||
      norm === '::' ||
      norm.startsWith('fc') ||
      norm.startsWith('fd') ||
      norm.startsWith('fe80')
    );
  }
  return true;
}

export async function validatePublicTargetUrl(rawUrl: string): Promise<URL> {
  const trimmed = rawUrl.trim();
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(normalized);

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only http and https URLs are supported.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Local or internal hostnames cannot be scanned.');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Private or reserved IP addresses cannot be scanned.');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('Target domain resolved to a private or unreachable IP address.');
  }

  return parsed;
}

export function inspectHtmlAndScriptsForMalware(params: {
  html: string;
  botHtml?: string;
  pageDomain: string;
  externalScripts?: Array<{ url: string; content: string }>;
}): { findings: MalwareSkimmerFinding[]; scriptsAnalyzed: number } {
  const findings: MalwareSkimmerFinding[] = [];
  const scriptTags = Array.from(params.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi));
  let scriptsAnalyzed = 0;

  for (const match of scriptTags) {
    scriptsAnalyzed += 1;
    const attrs = match[1] || '';
    const inlineBody = match[2] || '';
    const srcMatch = attrs.match(/src\s*=\s*["']([^"']+)["']/i);

    if (srcMatch?.[1]) {
      const src = srcMatch[1].trim();
      if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('//')) {
        try {
          const scriptUrl = new URL(src.startsWith('//') ? `https:${src}` : src);
          const host = scriptUrl.hostname.toLowerCase();
          const sameSite = host === params.pageDomain || host.endsWith(`.${params.pageDomain}`);
          const trusted = sameSite || TRUSTED_SCRIPT_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));

          if (!trusted) {
            findings.push({
              id: `script-${crypto.createHash('sha1').update(host).digest('hex').slice(0, 8)}`,
              category: 'UnknownScript',
              severity: 'MEDIUM',
              title: `Unverified external script domain: ${host}`,
              indicator: scriptUrl.href.slice(0, 180),
              plainLanguage: `Your website loads JavaScript from "${host}", which is not your own domain or a recognized CDN/payment provider.`,
              fix: `Verify whether "${host}" is an intentional integration. If not, remove it and restrict scripts using a Content-Security-Policy header.`,
            });
          }

          if (/(raz0rpay|razorpqy|str1pe|goog1e-analytics|paypa1)/i.test(host)) {
            findings.push({
              id: `typosquat-${crypto.createHash('sha1').update(host).digest('hex').slice(0, 8)}`,
              category: 'MagecartSkimmer',
              severity: 'CRITICAL',
              title: `Lookalike (typosquatted) script domain detected: ${host}`,
              indicator: scriptUrl.href.slice(0, 180),
              plainLanguage: `A script from "${host}" mimics a trusted payment/analytics brand. This is a common Magecart credit-card skimmer technique.`,
              fix: 'Remove this script tag immediately, rotate admin passwords, and audit recent theme/plugin edits.',
            });
          }
        } catch {
          // Ignore malformed script URI
        }
      }
    }

    if (inlineBody.trim()) {
      analyzeJsContent(inlineBody, 'inline <script>', findings);
    }
  }

  for (const ext of params.externalScripts || []) {
    analyzeJsContent(ext.content, ext.url, findings);
  }

  // Hidden 0x0 or display:none iframes pointing to external URLs
  const iframeMatches = Array.from(params.html.matchAll(/<iframe\b([^>]*)>/gi));
  for (const m of iframeMatches) {
    const attrs = m[1] || '';
    const isHidden =
      /display\s*:\s*none/i.test(attrs) ||
      /visibility\s*:\s*hidden/i.test(attrs) ||
      /(width|height)\s*=\s*["']?0["']?/i.test(attrs);
    const srcMatch = attrs.match(/src\s*=\s*["']([^"']+)["']/i);
    if (isHidden && srcMatch?.[1] && /^https?:\/\//i.test(srcMatch[1])) {
      findings.push({
        id: `iframe-${crypto.createHash('sha1').update(srcMatch[1]).digest('hex').slice(0, 8)}`,
        category: 'HiddenIframe',
        severity: 'HIGH',
        title: 'Hidden external iframe detected in page HTML',
        indicator: srcMatch[1].slice(0, 180),
        plainLanguage: 'A hidden (0px or invisible) iframe pointing to an external site was found in your HTML—a common malware injection technique.',
        fix: 'Inspect your HTML templates or CMS plugins and remove any unauthorized hidden iframes.',
      });
    }
  }

  // Bot-cloaking check (Googlebot sees injected spam/links hidden from regular users)
  if (params.botHtml) {
    const normalScripts = (params.html.match(/<script\b/gi) || []).length;
    const botScripts = (params.botHtml.match(/<script\b/gi) || []).length;
    if (botScripts - normalScripts >= 3) {
      findings.push({
        id: 'bot-cloaking-scripts',
        category: 'BotCloaking',
        severity: 'HIGH',
        title: 'Search-bot cloaking behavior detected',
        indicator: `Normal scripts: ${normalScripts}, Search-bot scripts: ${botScripts}`,
        plainLanguage: 'Your site serves extra scripts to search engines that are hidden from normal visitors—a sign of cloaked server-side malware.',
        fix: 'Scan your server files/plugins (or WordPress core checksums) for conditional User-Agent redirects or injected PHP.',
      });
    }
  }

  return { findings, scriptsAnalyzed };
}

function analyzeJsContent(code: string, sourceLabel: string, findings: MalwareSkimmerFinding[]) {
  const hasObfuscatedEval =
    /eval\s*\(\s*(atob|unescape|decodeURIComponent|String\.fromCharCode)\s*\(/i.test(code) ||
    /Function\s*\(\s*atob\s*\(/i.test(code);

  if (hasObfuscatedEval) {
    findings.push({
      id: `obf-${crypto.createHash('sha1').update(sourceLabel).digest('hex').slice(0, 8)}`,
      category: 'ObfuscatedJS',
      severity: 'HIGH',
      title: 'Heavily obfuscated dynamic JavaScript execution detected',
      indicator: sourceLabel.slice(0, 180),
      plainLanguage: `Obfuscated eval/atob decoding was found in ${sourceLabel}. Attackers use this to hide malicious code from simple text scans.`,
      fix: 'Review the exact script source. Remove it if it is not from a verified first-party build.',
    });
  }

  const readsSensitiveInputs =
    /(cardnumber|card_number|cc-number|cvv|cvc|creditcard|input\[type=['"]?password)/i.test(code);
  const exfiltratesData = /(sendBeacon|XMLHttpRequest|fetch\s*\(|new\s+Image\s*\()/i.test(code);

  if (readsSensitiveInputs && exfiltratesData && !/razorpay\.com|stripe\.com/i.test(sourceLabel)) {
    findings.push({
      id: `skimmer-${crypto.createHash('sha1').update(sourceLabel).digest('hex').slice(0, 8)}`,
      category: 'MagecartSkimmer',
      severity: 'CRITICAL',
      title: 'Potential payment / password skimmer behavior detected',
      indicator: sourceLabel.slice(0, 180),
      plainLanguage: `Script (${sourceLabel}) inspects card/password inputs alongside outbound network calls. Verify this immediately to rule out a Magecart skimmer.`,
      fix: 'Audit this script, confirm it belongs to your official payment SDK, and enforce strict Content-Security-Policy rules.',
    });
  }
}

async function checkTlsCertificate(hostname: string): Promise<WebsiteAuditFinding> {
  return new Promise((resolve) => {
    const socket = tls.connect(
      { host: hostname, port: 443, servername: hostname, timeout: 4500 },
      () => {
        const cert = socket.getPeerCertificate();
        const protocol = socket.getProtocol();
        socket.end();
        if (!cert || !cert.valid_to) {
          resolve({
            id: 'ssl-missing',
            category: 'SSL',
            severity: 'HIGH',
            title: 'SSL/TLS certificate details unavailable',
            plainLanguage: 'Could not read a valid SSL certificate on port 443.',
            fix: 'Ensure HTTPS is enabled with a valid SSL certificate (e.g. Let’s Encrypt or Cloudflare).',
          });
          return;
        }
        const daysLeft = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
        if (daysLeft < 0) {
          resolve({
            id: 'ssl-expired',
            category: 'SSL',
            severity: 'CRITICAL',
            title: 'SSL/TLS certificate is expired',
            plainLanguage: 'Visitors will see browser security warnings and attackers can intercept traffic.',
            fix: 'Renew your SSL certificate immediately.',
          });
        } else if (daysLeft < 14) {
          resolve({
            id: 'ssl-expiring',
            category: 'SSL',
            severity: 'MEDIUM',
            title: `SSL certificate expires in ${daysLeft} day(s)`,
            plainLanguage: 'Your HTTPS certificate is close to expiring.',
            fix: 'Enable auto-renewal for your SSL certificate.',
          });
        } else {
          resolve({
            id: 'ssl-valid',
            category: 'SSL',
            severity: 'PASS',
            title: `Valid SSL/TLS certificate (${protocol || 'TLS'}, ${daysLeft} days left)`,
            plainLanguage: 'HTTPS encryption is active and valid.',
            fix: 'No action needed.',
          });
        }
      }
    );

    socket.on('error', () => {
      resolve({
        id: 'ssl-unreachable',
        category: 'SSL',
        severity: 'HIGH',
        title: 'HTTPS (port 443) failed TLS handshake',
        plainLanguage: 'Your site did not complete a secure HTTPS connection.',
        fix: 'Enable HTTPS on your web server or CDN.',
      });
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve({
        id: 'ssl-timeout',
        category: 'SSL',
        severity: 'MEDIUM',
        title: 'TLS check timed out',
        plainLanguage: 'Port 443 took too long to respond.',
        fix: 'Verify firewall and SSL configuration.',
      });
    });
  });
}

export async function runWebsiteSecurityAudit(rawUrl: string): Promise<WebsiteAuditResult> {
  const url = await validatePublicTargetUrl(rawUrl);
  const domain = url.hostname.toLowerCase();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const response = await fetch(url.toString(), {
    signal: controller.signal,
    redirect: 'follow',
    headers: { 'User-Agent': 'SecuriqAuditBot/1.0 (+https://securiq.co)' },
  });
  clearTimeout(timeout);

  const html = (await response.text()).slice(0, 500_000);
  const headers: Record<string, string> = {};
  response.headers.forEach((v, k) => {
    headers[k.toLowerCase()] = v;
  });

  const detectedPlatform = detectWebsitePlatform({ html, headers });
  const auditFindings: WebsiteAuditFinding[] = [];

  // 1. SSL / TLS
  auditFindings.push(await checkTlsCertificate(domain));

  // 2. Security Headers
  const headerChecks: Array<{ key: string; name: string; sev: 'HIGH' | 'MEDIUM' | 'LOW'; fix: string }> = [
    {
      key: 'strict-transport-security',
      name: 'HSTS (Strict-Transport-Security)',
      sev: 'MEDIUM',
      fix: 'Add header: Strict-Transport-Security: max-age=31536000; includeSubDomains',
    },
    {
      key: 'content-security-policy',
      name: 'Content-Security-Policy (CSP)',
      sev: 'HIGH',
      fix: 'Add a Content-Security-Policy header restricting which script domains can run on your site.',
    },
    {
      key: 'x-frame-options',
      name: 'X-Frame-Options',
      sev: 'MEDIUM',
      fix: 'Add header: X-Frame-Options: SAMEORIGIN to prevent clickjacking.',
    },
    {
      key: 'x-content-type-options',
      name: 'X-Content-Type-Options',
      sev: 'LOW',
      fix: 'Add header: X-Content-Type-Options: nosniff',
    },
  ];

  for (const hc of headerChecks) {
    if (headers[hc.key]) {
      auditFindings.push({
        id: `hdr-${hc.key}`,
        category: 'Headers',
        severity: 'PASS',
        title: `${hc.name} header present`,
        plainLanguage: `${hc.name} protection is enabled.`,
        fix: 'No action needed.',
      });
    } else {
      auditFindings.push({
        id: `hdr-${hc.key}`,
        category: 'Headers',
        severity: hc.sev,
        title: `Missing ${hc.name} security header`,
        plainLanguage: `Without ${hc.name}, browsers have weaker protection against script injection or clickjacking.`,
        fix: hc.fix,
      });
    }
  }

  // 3. DNS Spoofing (SPF + DMARC)
  try {
    const spfTxt = await dns.resolveTxt(domain);
    const hasSpf = spfTxt.flat().some((t) => t.toLowerCase().includes('v=spf1'));
    auditFindings.push({
      id: 'dns-spf',
      category: 'DNS',
      severity: hasSpf ? 'PASS' : 'MEDIUM',
      title: hasSpf ? 'SPF email record configured' : 'Missing SPF DNS record',
      plainLanguage: hasSpf
        ? 'Your domain specifies authorized email senders.'
        : 'Without an SPF record, attackers can more easily spoof emails from your domain.',
      fix: hasSpf ? 'No action needed.' : 'Add a TXT SPF record (v=spf1 ...) in your DNS provider.',
    });
  } catch {
    auditFindings.push({
      id: 'dns-spf',
      category: 'DNS',
      severity: 'MEDIUM',
      title: 'Could not verify SPF DNS record',
      plainLanguage: 'No readable SPF TXT record found for this domain.',
      fix: 'Configure an SPF TXT record in your DNS settings.',
    });
  }

  try {
    const dmarcTxt = await dns.resolveTxt(`_dmarc.${domain}`);
    const hasDmarc = dmarcTxt.flat().some((t) => t.toLowerCase().includes('v=dmarc1'));
    auditFindings.push({
      id: 'dns-dmarc',
      category: 'DNS',
      severity: hasDmarc ? 'PASS' : 'MEDIUM',
      title: hasDmarc ? 'DMARC record configured' : 'Missing DMARC DNS record',
      plainLanguage: hasDmarc
        ? 'DMARC email anti-spoofing policy is present.'
        : 'Missing DMARC makes phishing emails pretending to be your company harder to block.',
      fix: hasDmarc ? 'No action needed.' : 'Add a _dmarc TXT record (v=DMARC1; p=quarantine;).',
    });
  } catch {
    auditFindings.push({
      id: 'dns-dmarc',
      category: 'DNS',
      severity: 'MEDIUM',
      title: 'Missing DMARC DNS record',
      plainLanguage: 'No _dmarc TXT record found to prevent domain spoofing.',
      fix: 'Add a _dmarc TXT record in your DNS provider.',
    });
  }

  // 4. Sensitive Path Exposure (.env, .git/config, wp-config backup)
  const sensitivePaths = [
    { path: '/.env', signature: /^(APP_KEY|DB_PASSWORD|AWS_ACCESS_KEY_ID|DATABASE_URL|SUPABASE_|RAZORPAY_)=/m, label: '.env secrets file' },
    { path: '/.git/config', signature: /\[core\]|\[remote\s+"origin"\]/i, label: '.git repository config' },
  ];
  if (detectedPlatform === 'WordPress') {
    sensitivePaths.push({ path: '/wp-config.php.bak', signature: /DB_NAME|DB_PASSWORD/i, label: 'WordPress config backup' });
  }

  for (const sp of sensitivePaths) {
    try {
      const probe = await fetch(new URL(sp.path, url.origin).toString(), {
        signal: AbortSignal.timeout(3500),
        redirect: 'manual',
      });
      if (probe.status === 200) {
        const body = (await probe.text()).slice(0, 4096);
        if (sp.signature.test(body)) {
          auditFindings.push({
            id: `exp-${sp.path}`,
            category: 'Exposure',
            severity: 'CRITICAL',
            title: `Publicly exposed ${sp.label} (${sp.path})`,
            plainLanguage: `Anyone on the internet can download your ${sp.label}, which often contains database passwords or API keys.`,
            fix: `Block public access to ${sp.path} immediately in your web server/CDN and rotate any exposed keys.`,
          });
        }
      }
    } catch {
      // Unreachable / blocked is safe
    }
  }

  // 5. Mixed Content
  if (url.protocol === 'https:' && /<(script|iframe)\b[^>]*src\s*=\s*["']http:\/\//i.test(html)) {
    auditFindings.push({
      id: 'mixed-content',
      category: 'MixedContent',
      severity: 'MEDIUM',
      title: 'Insecure http:// script or iframe loaded on HTTPS page',
      plainLanguage: 'Loading unencrypted scripts on an HTTPS site weakens security and can trigger browser warnings.',
      fix: 'Update all http:// script and iframe URLs to https://.',
    });
  }

  // 6. Side-by-side Malware / Magecart Skimmer Detection (with bot-cloaking check)
  let botHtml = '';
  try {
    const botResp = await fetch(url.toString(), {
      signal: AbortSignal.timeout(4500),
      headers: { 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
    });
    botHtml = (await botResp.text()).slice(0, 250_000);
  } catch {
    // Non-fatal
  }

  const malwareAnalysis = inspectHtmlAndScriptsForMalware({
    html,
    botHtml,
    pageDomain: domain,
  });

  // Compute 0-100 Audit Score from Audit Findings
  let penalty = 0;
  for (const f of auditFindings) {
    if (f.severity === 'CRITICAL') penalty += 30;
    else if (f.severity === 'HIGH') penalty += 15;
    else if (f.severity === 'MEDIUM') penalty += 8;
    else if (f.severity === 'LOW') penalty += 3;
  }
  const auditScore = Math.max(0, 100 - penalty);

  return {
    targetUrl: url.toString(),
    domain,
    detectedPlatform,
    auditScore,
    auditFindings,
    malwareFindings: malwareAnalysis.findings,
    scriptsAnalyzed: malwareAnalysis.scriptsAnalyzed,
  };
}
