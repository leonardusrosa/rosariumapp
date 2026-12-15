# Daily prayers: Latin source register

The Portuguese Dom Beda transcription and its devotional order are retained. Latin is the corresponding historical Roman prayer text, not a translation generated from Portuguese and not a claim that the abbreviated sequence is the complete 1962 office. Original Latin historical texts are public domain; source transcriptions were consulted via the following files (blob SHA recorded).

- [Common/Prayers.txt](https://github.com/DivinumOfficium/divinum-officium/blob/master/web/www/horas/Latin/Psalterium/Common/Prayers.txt): d1237245e84f1d5bb567de1e2879dae489eafd9a
- [Special/Prima Special.txt](https://github.com/DivinumOfficium/divinum-officium/blob/master/web/www/horas/Latin/Psalterium/Special/Prima%20Special.txt): 79617b9b861af6b223e763ea92290111ac757e90
- [Special/Minor Special.txt](https://github.com/DivinumOfficium/divinum-officium/blob/master/web/www/horas/Latin/Psalterium/Special/Minor%20Special.txt): 34dc6ce45b64442f36de81cfac6160e733e92316
- [Mariaant.txt](https://github.com/DivinumOfficium/divinum-officium/blob/master/web/www/horas/Latin/Psalterium/Mariaant.txt): 60c79005051f8d6a10d352b8e70ae92a77e37690
- Angelus, Regina caeli and Salve Regina: independent textual corroboration in [Enchiridion Indulgentiarum, concession 17 §2](https://www.vatican.va/roman_curia/tribunals/apost_penit/documents/rc_trib_appen_doc_20020826_enchiridion-indulgentiarum_lt.html); the traditional collect and antiphon transcriptions remain based on Mariaant.txt. This reference is used only for textual corroboration, not as the calendar or rubrical authority.
- Nunc dimittis: Luke 2:29–32 (Vulgate); traditional antiphon and versicles as in Roman Compline.
- Calendar reference: [FSSPX Ordo](https://ordo.fsspx.org/pt/office/2026-12-01).

Editorial decisions:
- The existing six seasonal variants are preserved. This does not add feast-specific responsories or additional Marian antiphons.
- The Apostle's Creed is used here, not the Nicene Creed.
- The Salve Regina retains Dom Beda's existing devotional collect (Gratiam tuam), not the different office collect in the source.
- Examination of conscience and explanatory rubrics remain Portuguese. No original Latin has been identified for the examination instructions. The Latin column retains Portuguese directions at the relevant points rather than inventing liturgical Latin.
- Source notation, chant markers and formatting were normalized; traditional spelling is retained. The Portuguese transcription was not independently checked against a scan of the missal in this change.
- Vercel reported success for c955362. Static comparison against 81fa1f7 verified that Portuguese prayer content and ordering are unchanged, apart from adding the Latin props. Browser verification and independent review against the original Dom Beda edition remain pending.
- Regression tests: `npx tsx --test scripts/daily-prayers-bilingual.test.mjs scripts/liturgical-season.test.mjs`.

## Evening devotional additions (2026-12-03)

- Spiritual communion: Portuguese transcribed from the supplied image, including the concluding invocation to Jesus; the Latin is an editorial translation of this exact version, not claimed to be a historical text.
- Angele Dei: traditional Latin formula, corroborated by https://preces-latinae.org/thesaurus/Basics/AngeleDei.html.
- Libera me, Domine: Roman responsory of the Office of the Dead, with its verses and repetitions, corroborated by https://repertoire.crccm.org/display?id=622237698e6e82481e7c661a. Portuguese is an editorial translation. The singular incipit is retained.
- The first two Marian petitions are user-provided devotions; grammar and capitalization were reviewed and their Latin translations are editorial, not historical attributions. The third is the traditional O Domina mea (https://www.preces-latinae.org/thesaurus/BVM/ODomMeaMater.html). Each includes one full Ave Maria. The Sign of the Cross closes the sequence.
- These additions are private devotions, not represented as part of Dom Beda's original transcription or the canonical office.
- Language selections persist locally per prayer card on the same browser/device, independently for the Rosary and daily prayers. The desktop bilingual layout and Latin-first default are retained.
- The existing custom Novena à Imaculada Conceição (database record 24) was separately corrected in place: the concluding Tota Pulchra versicle, response and collect from the supplied image were added to all nine days in both languages. A checksum-guarded update returned nine Latin and nine Portuguese matches; no other custom prayer rows were updated.

Regression tests: `npx tsx --test scripts/daily-prayers-bilingual.test.mjs scripts/daily-prayers-visual-parity.test.mjs scripts/prayer-language.test.mjs`.

- Follow-up (2026-12-03): removed the Salve Regina / Regina Caeli block from the evening devotional sequence at the user's request. The morning Angelus / Regina Caeli and Rosary remain unchanged; the historical Latin source text is retained.

- Follow-up: placed spiritual communion after Indulgentiam and before Converte nos, retaining the complete penitential sequence. The final full Libera me refrain was omitted in both languages at the user's request, as an abbreviated private devotion rather than the complete liturgical responsory.


## Morning devotional additions (2026-12-15)

- Three petitions to the Most Pure Heart of Mary, for purity of thoughts, words and actions, adapted from P. Adolpho de Doss, S.J., *A Pérola das Virtudes* (1906), section “Orações ao Coração puríssimo de Maria”: https://pt.scribd.com/document/499788985/A-Perola-Das-Virtudes-Pe-Adolpho-de-Doss. Portuguese spelling is normalized; the invocation “Coração Imaculado de Maria” follows the user's requested wording. Each petition is followed by the abbreviated Ave Maria, as in the existing evening devotional convention. The separate maternal blessing in the source is not included.
- The Latin of these three petitions is an editorial translation, not an attested historical original; the UI identifies it accordingly.
- Morning consecration uses the same traditional O Domina mea text already present in the evening prayers, without the additional Ave Maria. Both new cards follow the Angelus/Regina Caeli for every season. The evening sequence, calendar, and existing Prime text remain unchanged. These are devotional additions, not part of the canonical office.
