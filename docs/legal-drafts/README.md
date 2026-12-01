# Spanish legal drafts (Terms of Service and Privacy Policy)

> **STATUS: DRAFT. Not for publication until legal review is done.**
> These are machine-assisted translations. They are not legal advice and have not been checked by a lawyer.

## Files

| File | Source | Spanish title |
|---|---|---|
| `terms-of-service.es.draft.html` | production `content_pages` slug `terms-of-service` (English, Effective Date March 25, 2026, ~26,000 chars) | Términos de Servicio |
| `privacy-policy.es.draft.html` | production `content_pages` slug `privacy-policy` (English, Effective Date March 25, 2026, ~22,600 chars) | Política de Privacidad |

The English source was exported from the production database on 2026-11-30.

Each draft is a full translation. No section, clause, list item or heading was summarized, merged or left out. The HTML tag sequence matches the English exactly. The only change is one added first element, the translation notice:

```html
<p><em>Esta traducción se proporciona solo para su conveniencia. En caso de discrepancia, prevalecerá la versión en inglés.</em></p>
```

**Legal must confirm this "English prevails" clause is wanted.** Some Mexican consumer-protection rules (LFPC / PROFECO) expect consumer contracts to be in Spanish, so making the English text controlling may not be enforceable or appropriate for Mexican consumers.

### Structure check (source vs draft)

| Element | ToS EN | ToS ES | Privacy EN | Privacy ES |
|---|---|---|---|---|
| h1 | 1 | 1 | 1 | 1 |
| h2 | 21 | 21 | 16 | 16 |
| h3 | 37 | 37 | 14 | 14 |
| p | 60 | 61 (+notice) | 34 | 35 (+notice) |
| ul | 6 | 6 | 13 | 13 |
| li | 34 | 34 | 74 | 74 |
| strong | 11 | 11 | 55 | 55 |
| br | 3 | 3 | 3 | 3 |

Once the notice paragraph is set aside, the full open/close tag sequence of each draft matches its source exactly.

## How the drafts will be applied (after approval)

Store each one in `content_pages` as `title_es` / `content_es`:

- slug `terms-of-service`: `title_es = 'Términos de Servicio'`, `content_es` = body of `terms-of-service.es.draft.html`
- slug `privacy-policy`: `title_es = 'Política de Privacidad'`, `content_es` = body of `privacy-policy.es.draft.html`

Do not change the English `title` / `content` columns. Nothing has been written to any database.

## Translation choices

- Register: formal legal Spanish for Mexico and Latin America, using the "usted" form.
- Dates are written in Spanish words ("25 de marzo de 2026"). URLs, emails, company names, numbers and amounts ($100, 18 años, 30 días, AES-256, TLS 1.2) are unchanged.
- Governing law, venue and arbitration (California, Orange County, AAA Consumer Arbitration Rules) are kept exactly as in the source. Nothing is localized to Mexican law.
- On first use, defined and statutory terms keep the English term in parentheses.
- Text in ALL CAPS (disclaimers, limitation of liability, class-action waiver) stays in ALL CAPS.

### Glossary

| English | Spanish used |
|---|---|
| Terms | «Términos» ("Terms") |
| Platform | «Plataforma» ("Platform") |
| Hosts | «Anfitriones» ("Hosts") |
| Guests | «Huéspedes» ("Guests") |
| Listing(s) | Anuncio(s) («Anuncios» ("Listings")) |
| Booking / reservation | Reserva / reservación (both appear in the source, and both are kept) |
| Slip | Amarre |
| Mooring / anchorage | Boya de amarre / fondeadero |
| Dock | Muelle |
| Vessel | Embarcación |
| Overall length / beam / draft | Eslora total / manga / calado |
| Check-in / check-out | Llegada (check-in) / salida (check-out) |
| Payout | Pago (al Anfitrión) |
| Service fee | Tarifa de servicio |
| Host dashboard | Panel de Anfitrión |
| Extenuating circumstances | Circunstancias atenuantes |
| No-show | No presentación («no-show») |
| Chargeback | Contracargo |
| Hold harmless | Sacar en paz y a salvo |
| Injunctive / equitable relief | Medidas cautelares / medidas de equidad |
| Class action | Demanda colectiva (class action) |
| Opt-out | Exclusión voluntaria |
| Severability / Assignment / No Waiver | Divisibilidad / Cesión / No renuncia |
| Acts of God / force majeure | Casos fortuitos / fuerza mayor |
| "AS IS" / "AS AVAILABLE" | «TAL CUAL» ("AS IS") / «SEGÚN DISPONIBILIDAD» ("AS AVAILABLE") |
| Personal data / processing | Datos personales / tratamiento |
| Right to be Forgotten | Derecho al olvido |
| Standard Contractual Clauses | Cláusulas Contractuales Tipo |
| Supervisory authority | Autoridad de control |
| GDPR / CCPA / CPRA | RGPD/GDPR; CCPA/CPRA with the Spanish statute name and the English name in parentheses |
| Do Not Track | No rastrear (Do Not Track) |
| Mexico FMM Concierge | Servicio de asistencia FMM para México (Mexico FMM Concierge) |

## Items for legal review

These issues are in the English source. The translation keeps the source meaning as written.

1. **"English prevails" notice.** Is it wanted, and can it be enforced against Mexican consumers (LFPC / PROFECO)? See above.
2. **ToS 15–16, arbitration, class-action waiver and California venue for Mexican users.** The translation keeps these as written. Legal should check whether they can be enforced against consumers in Mexico.
3. **ToS 4.3 points Hosts to Section 6.4 (Extenuating Circumstances),** but 6.4 is written only for Guests (Guest illness, claims filed by the Guest). It is unclear which extenuating circumstances excuse a Host.
4. **ToS 6.1, "Moderate" tier.** "At least 5 days" (full refund) overlaps with "1–5 days" (50%) at exactly 5 days. It also does not say what happens between 0 and 24 hours before check-in when the cancellation is not on the same day.
5. **ToS 6.4 and 6.5, 24-hour claim deadlines** (within 24 hours of the event or departure). These are very short and may be challenged as unfair to consumers.
6. **ToS 7.4, all prices in USD.** Check this against Mexican marinas, which may price in MXN, and against Mexican price-display rules.
7. **ToS 4.4 / 5.5 cite US-only regimes** ("Coast Guard", "USCG", "federal, state"). These were translated literally. Users in Mexico deal with SEMAR / Capitanía de Puerto instead.
8. **The FMM sections in both documents have no section number,** unlike every other section. They look appended, so legal should confirm where they belong.
9. **Privacy 9 mentions a "dedicated privacy line at the contact information below",** but Section 15 lists no phone number.
10. **Privacy factual claims to confirm against the real product and vendors:** cloud hosting named as "Amazon Web Services" (the app actually runs on Vercel and TiDB Cloud), two-factor authentication in account settings, a "cookie preference center", Google Analytics, marketing cookies, background-check and identity-verification vendors, and AES-256 encryption at rest of identity documents.
11. **Privacy covers the EU (GDPR) and California (CCPA/CPRA) but has no section for Mexico's personal-data law** (LFPDPPP: *aviso de privacidad*, ARCO rights). It also processes passport data for FMM. With a large Mexican user base this is probably the most important gap.
12. **Different notice periods for changes:** 30 days in ToS 18 and 14 days in Privacy 14. Legal should confirm this is intentional.
13. **Privacy 7, FMM passport-data retention** ("deleted after the stay") may conflict with the general rule of keeping identity-verification documents for 5 years. Legal should confirm which rule applies.
