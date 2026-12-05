import { parseUrlAnatomyPreview, validateWebsiteUrl } from './url-validator.util';

describe('url-validator.util', () => {
  it('rejects empty or whitespace-only URLs', () => {
    expect(validateWebsiteUrl('').valid).toBe(false);
    expect(validateWebsiteUrl('   ').valid).toBe(false);
    expect(validateWebsiteUrl('https://bad url.com').valid).toBe(false);
  });

  it('accepts well-formed http and https URLs and IPv4 hosts', () => {
    expect(validateWebsiteUrl('https://www.wikipedia.org/wiki/Logistic_regression').valid).toBe(
      true,
    );
    expect(validateWebsiteUrl('http://192.168.1.50/login').valid).toBe(true);
  });

  it('rejects unsupported protocols and incomplete hostnames', () => {
    expect(validateWebsiteUrl('ftp://example.com/file').valid).toBe(false);
    expect(validateWebsiteUrl('https://localhost').valid).toBe(false);
  });

  it('parses RFC 3986 URL anatomy accurately', () => {
    const anatomy = parseUrlAnatomyPreview(
      'http://secure-login.paypal.com.example.net/verify?id=1',
    );
    expect(anatomy).not.toBeNull();
    expect(anatomy?.scheme).toBe('http');
    expect(anatomy?.subdomains).toEqual(['secure-login', 'paypal', 'com']);
    expect(anatomy?.domain).toBe('example');
    expect(anatomy?.tld).toBe('net');
    expect(anatomy?.path).toBe('/verify');
    expect(anatomy?.query).toBe('id=1');
    expect(anatomy?.isIpAddress).toBe(false);
  });
});
