# PRD — Apri Facile

## Visione
App mobile (Expo / React Native, target APK Android) che apre e converte molti formati di file. Assistente: **Aperìon**. Lingua: **italiano**. Stile: elegante, sobrio, minimalista (Soft Utility, base off-white, testo carboncino, bordi 1px).

## Utente
robS — maestro maieuta.

## Fase 1 (COMPLETATA)
### Funzionalità
- **Libreria**: elenco file recenti (da MongoDB), ricerca, stato vuoto, pull-to-refresh, rimozione con long-press.
- **Apri**: selezione file da dispositivo/cloud (expo-document-picker, che include Drive/Dropbox); nota su WhatsApp/Telegram via "Condividi → Apri Facile".
- **Converti**: Testo→PDF, PDF→Testo, Word→PDF, Estrai testo da Office (Word/Excel/PPT).
- **Visualizzatore universale**: immagini, audio (expo-audio), video (expo-video), testo/codice, anteprima testo di PDF/Word/Excel/PowerPoint; condivisione/apertura esterna.
- **Editor testo**: modifica testo ed esporta in PDF.

### Backend (FastAPI + MongoDB)
- `GET/POST/DELETE /api/files` — cronologia file (risposte senza `_id`).
- `POST /api/convert/text-to-pdf` (reportlab)
- `POST /api/convert/pdf-to-text` (pypdf)
- `POST /api/extract` — pdf/docx/xlsx/pptx/txt (python-docx, openpyxl, python-pptx)
- `POST /api/convert/word-to-pdf`

### Stack
- Frontend: Expo Router (tab: Libreria/Apri/Converti + viewer/editor), react-native-keyboard-controller, @expo/vector-icons (Feather).
- Storage locale persistente file: expo-file-system (documentDirectory).

## Limiti noti (onesti)
- Conversioni Office richiedono internet e backend; fedeltà non garantita su layout complessi.
- Editing Office = editing del testo estratto (non editor Office fedele).
- PDF scansionati (immagini) non danno testo (OCR non ancora presente).
- Document picker e share non testabili su web preview: validare su Expo Go / build.

## Fasi successive (proposte)
- Fase 2: OCR per PDF scansionati; rendering PDF fedele (non solo testo).
- Fase 3: integrazione cloud diretta, condivisione avanzata, organizzazione in cartelle/preferiti.

## Build
APK Android generabile tramite il pulsante "Publish" di Emergent (deploy + build).
