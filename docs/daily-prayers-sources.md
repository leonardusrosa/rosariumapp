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
