# DNS, WHOIS and certificates

Sources: whois.com (H16), ipaddress.com (H20), webrate.org (H18), urlert (H24). Direct DNS, RDAP and certificate-transparency (crt.sh) lookups were blocked in this session, so nothing here was queried live. Treat each line as "this lookup site says".

## Registration
| Field | Value | Source |
|---|---|---|
| Created | 2007-11-11 (urlscan, per EverybodyWiki, says 2007-11-10) | whois.com, ipaddress.com, webrate |
| Registry | Donuts (.info), domain ID b988331ddc3c45278b7bd292d1e01ac5-DONUTS | webrate |
| Registrar, older snapshot | Fastdomain Inc. (IANA 1154, the Bluehost registrar); WHOIS updated 2022-06-09; expiry 2023-11-11 | webrate |
| Registrar, later | DreamHost, LLC (IANA 431); WHOIS updated 2024-02-14 | ipaddress.com |
| Registrar, now | DreamHost; updated 2026-10-15; expires 2027-11-11; clientTransferProhibited | whois.com |
| Registrant | Privacy/proxy service (redacted). webrate shows state "Florida" for the redacted record, which is likely the proxy's address. | whois.com, webrate |
| DNSSEC | unsigned | webrate |

## Hosting
| Period (as reported) | A record | Name servers | MX | Source |
|---|---|---|---|---|
| ~2022-2025 snapshot | 162.241.219.218 (webrate labels it DREAMHOST-AS 26347, but 162.241.x is normally Bluehost/Unified Layer, so the label is doubtful) | ns1/ns2.bluehost.com | mail.lhohq.info | webrate |
| Dec 2026 | 69.163.178.14 (Hillsboro, OR) | ns1/ns2/ns3.dreamhost.com; SOA serial 2026100903 | mx1/mx2.mailchannels.net (DreamHost's mail relay) | ipaddress.com |

Reading: the domain sat at Bluehost/Fastdomain at least through mid-2022 and moved to DreamHost around early 2024. The SOA serial shows a DNS zone change on 9 Oct 2026, and WHOIS changed 15 Oct 2026 (likely a renewal).

## TLS
- webrate saw a Let's Encrypt (R10) certificate for lhohq.info and www.lhohq.info, valid 2025-06-09 to 2025-09-07 (90-day auto-renewing cert).
- Subdomains known from the site itself and the visit log (not from CT, which was blocked): www, octagon, mail. Other hosts in the network: appliedchaosdynamicscontrolassociation.net/.info and its lhohq.* subdomain, americajones.blogspot.com.

## Still to pull (needs network access)
- crt.sh full CT history for lhohq.info and appliedchaosdynamicscontrolassociation.net/.info (all subdomains ever issued a cert).
- RDAP for both domains (exact event dates).
- Live A/NS/MX/TXT records via dns.google.
