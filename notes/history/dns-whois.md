# DNS, WHOIS and certificates

Sources: lookup sites (H16, H18, H20, H24) plus raw data the scanner pulled on walt's Mac on 20 Dec 2026 (H26-H28): `raw/dns-2026-12-20.txt`, `raw/crtsh-lhohq.json`, `raw/whois-lhohq.info.txt`.

**About the "created 2001-06-26" WHOIS line.** `raw/whois-lhohq.info.txt` holds only `created: 2001-06-26`. That is the date the whole **.info top-level domain** was delegated (the IANA record for .info), not lhohq.info. The lookup returned the TLD record instead of the registrar's record. lhohq.info itself was created 2007-11-11 (registrar WHOIS via whois.com and ipaddress.com), and the first Wayback capture is 2008-02-01, which fits. No conflict.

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

## Live DNS, 20 Dec 2026 (raw/dns-2026-12-20.txt)
| Name | A | Note |
|---|---|---|
| lhohq.info, www | 69.163.178.14 | PTR apache2-argon.pdx1-shared-a1-32.dreamhost.com (DreamHost shared hosting, Portland region) |
| in-numeris-artem | 69.163.178.14 | same server as www |
| octagon | 69.163.180.247 | |
| phonograph | 69.163.182.27 | **same IP as appliedchaosdynamicscontrolassociation.net** |
| symbology | 69.163.179.110 | |
| orifice | 69.163.176.206 | |
| kek-ordo-salutis | 69.163.183.143 | |
| dirty-francis | 69.163.177.215 | |
| appliedchaosdynamicscontrolassociation.info | (none) | NS at DreamHost, no A record |

NS ns1-3.dreamhost.com; MX mailchannels; SPF `v=spf1 mx include:netblocks.dreamhost.com include:relay.mailchannels.net -all`; no CAA, no DMARC. SOA serial 2026120503: the zone was edited again on 5 Dec 2026 (after the 9 Oct change). Both appliedchaosdynamicscontrolassociation domains also use DreamHost name servers, so all three sit in the same hosting setup.

## Certificate transparency (raw/crtsh-lhohq.json, 477 certs)
- **No certificate before 20 Feb 2021.** Until then the site was HTTP-only. All 477 certs are Let's Encrypt.
- 20-21 Feb 2021: first certs for lhohq.info, www, octagon, kek-ordo-salutis, orifice, in-numeris-artem, symbology, phonograph.
- 29 Oct 2021 to Apr 2024: certs also cover cpanel., webmail., webdisk., mail., autodiscover., cpcalendars., cpcontacts. on each host. That is the cPanel AutoSSL pattern, so the site was on cPanel hosting (Bluehost) in that period. Those names stop in Oct 2023 (symbology) and Apr 2024 (the rest), which dates the move to DreamHost to about **April 2024**.
- 11 Dec 2021: **dirty-francis** (and www.) first cert; still renewed.
- 21 Jul 2023: **moof** (and www.) got one cert, expiring 19 Oct 2023, never renewed. No DNS record now and no Wayback captures; a short-lived or abandoned subdomain.
- Latest certs run to Nov 2026 - Jan 2027, so all main hosts are actively renewed.

## Hosts known so far
www, octagon, phonograph, orifice, symbology, kek-ordo-salutis, in-numeris-artem, dirty-francis, moof (dead), mail (old cPanel). Outside the domain: appliedchaosdynamicscontrolassociation.net/.info, americajones.blogspot.com, possibly synt.us.

## TLS (lookup site)
- webrate saw a Let's Encrypt (R10) certificate for lhohq.info and www.lhohq.info, valid 2025-06-09 to 2025-09-07 (90-day auto-renewing cert).
- Subdomains known from the site itself and the visit log (not from CT, which was blocked): www, octagon, mail. Other hosts in the network: appliedchaosdynamicscontrolassociation.net/.info and its lhohq.* subdomain, americajones.blogspot.com.

## Still to pull
- RDAP for both domains (exact registrar events).
- crt.sh for appliedchaosdynamicscontrolassociation.net/.info.
