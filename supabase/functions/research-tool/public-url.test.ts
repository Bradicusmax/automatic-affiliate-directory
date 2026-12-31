import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  checkPublicProductUrl,
  isPrivateIPv4,
  isPrivateIPv6,
} from "./public-url.ts";

Deno.test("accepts explicit public http(s) product URLs", () => {
  for (
    const u of [
      "https://example-product.com",
      "http://shop.acme.io/pricing?ref=1",
      "https://acme.com:443/x",
    ]
  ) {
    assertEquals(checkPublicProductUrl(u).ok, true, u);
  }
});

Deno.test("rejects URLs without an explicit http(s) scheme", () => {
  for (
    const u of [
      "acme.com",
      "ftp://acme.com",
      "javascript:alert(1)",
      "file:///etc/passwd",
      "//acme.com",
      "",
    ]
  ) {
    assertEquals(checkPublicProductUrl(u).ok, false, u);
  }
});

Deno.test("rejects credentials", () => {
  for (
    const u of [
      "https://user:pass@acme.com",
      "https://user@acme.com",
      "https://acme.com@127.0.0.1/",
    ]
  ) {
    assertEquals(checkPublicProductUrl(u).ok, false, u);
  }
});

Deno.test("rejects private, local and IP hosts", () => {
  for (
    const u of [
      "http://localhost",
      "http://localhost:8080",
      "http://app.localhost",
      "http://127.0.0.1",
      "http://2130706433",
      "http://0x7f.0.0.1",
      "http://10.0.0.5",
      "http://192.168.1.1",
      "http://169.254.169.254/latest/meta-data",
      "http://172.16.0.1",
      "http://[::1]",
      "http://[fd00::1]",
      "http://[::ffff:10.0.0.1]",
      "http://8.8.8.8",
      "http://intranet",
      "http://db.internal",
      "http://printer.local",
      "http://router.lan",
      "https://acme.com:8443",
      "http://metadata.google.internal",
    ]
  ) {
    assertEquals(checkPublicProductUrl(u).ok, false, u);
  }
});

Deno.test("classifies private addresses for the DNS check", () => {
  assertEquals(isPrivateIPv4("10.1.2.3"), true);
  assertEquals(isPrivateIPv4("100.64.0.1"), true);
  assertEquals(isPrivateIPv4("93.184.216.34"), false);
  assertEquals(isPrivateIPv6("::1"), true);
  assertEquals(isPrivateIPv6("fe80::1"), true);
  assertEquals(isPrivateIPv6("fc00::1"), true);
  assertEquals(isPrivateIPv6("::ffff:192.168.0.1"), true);
  assertEquals(isPrivateIPv6("2606:4700:4700::1111"), false);
});
