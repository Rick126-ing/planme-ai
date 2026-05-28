\# Roadmap - PlanMe AI



Questo documento definisce il percorso di sviluppo di PlanMe AI.



L'obiettivo è partire da una versione semplice, testabile e utile, evitando di costruire troppe funzioni prima di validare il prodotto.



\---



\# Fase 0 - Organizzazione progetto



\## Obiettivo



Creare la struttura iniziale del progetto e definire chiaramente idea, MVP, flusso utente, database e comportamento IA.



\## Stato



In corso.



\## Attività



\- Creazione cartella progetto

\- Creazione documentazione

\- Definizione MVP

\- Definizione flusso utente

\- Definizione database

\- Definizione prompt IA

\- Definizione roadmap



\## Output atteso



\- README.md

\- docs/idea-progetto.md

\- docs/funzionalita-mvp.md

\- docs/flusso-utente.md

\- docs/database-schema.md

\- docs/prompt-ai.md

\- docs/roadmap.md

\- database/schema.sql

\- database/seed.sql



\---



\# Fase 1 - Backend base



\## Obiettivo



Creare un backend funzionante con Node.js ed Express.



\## Funzioni



\- Server Express

\- Configurazione variabili ambiente

\- Rotte base

\- Middleware errori

\- Connessione database

\- Struttura controller/service

\- Endpoint di test



\## Output atteso



\- backend/server.js

\- backend/app.js

\- backend/routes

\- backend/controllers

\- backend/services

\- backend/config

\- backend/middleware



\## Endpoint iniziali



\- GET /api/health

\- GET /api/tasks

\- POST /api/tasks

\- PATCH /api/tasks/:id/status



\---



\# Fase 2 - Database reale



\## Obiettivo



Collegare PostgreSQL al backend.



\## Funzioni



\- Creazione database locale

\- Esecuzione schema.sql

\- Esecuzione seed.sql

\- Query iniziali

\- Lettura attività

\- Creazione attività

\- Aggiornamento stato attività



\## Tabelle minime



\- users

\- goals

\- tasks

\- ai\_messages



\---



\# Fase 3 - Frontend base



\## Obiettivo



Creare una prima interfaccia web mobile-first.



\## Funzioni



\- Setup React

\- Layout principale

\- Dashboard giornaliera

\- Lista attività

\- Stato attività

\- Pagina chat

\- Servizio API frontend



\## Schermate



\- Dashboard

\- ChatPlanner

\- CalendarView provvisoria

\- Settings provvisoria



\---



\# Fase 4 - IA planner



\## Obiettivo



Integrare l'IA per generare piani studio e routine.



\## Funzioni



\- Endpoint POST /api/planner/generate

\- Prompt planner

\- Risposta testuale

\- Output JSON strutturato

\- Salvataggio goal

\- Salvataggio tasks

\- Storico messaggi IA



\## Output atteso



L'utente scrive:



> Ho un esame di patologia il 20 giugno e devo studiare 12 capitoli.



Il sistema crea:



\- goal

\- tasks

\- risposta leggibile

\- JSON salvabile



\---



\# Fase 5 - Ripianificazione



\## Obiettivo



Permettere all'utente di aggiornare il piano quando resta indietro.



\## Funzioni



\- Stato task completata/saltata

\- Endpoint POST /api/planner/reschedule

\- Analisi attività saltate

\- Nuovo piano aggiornato

\- Aggiornamento tasks



\## Output atteso



L'utente clicca:



> Ripianifica



Il sistema genera un piano aggiornato.



\---



\# Fase 6 - Vista calendario interna



\## Obiettivo



Mostrare il piano in formato settimanale.



\## Funzioni



\- Vista settimana

\- Blocchi orari

\- Task per giorno

\- Modifica orario base

\- Visualizzazione priorità

\- Visualizzazione stato attività



\---



\# Fase 7 - Google Calendar



\## Obiettivo



Sincronizzare le attività confermate con Google Calendar.



\## Funzioni



\- OAuth Google

\- Collegamento calendario

\- Creazione eventi

\- Salvataggio provider\_event\_id

\- Stato sincronizzazione

\- Gestione errori



\## Output atteso



L'utente conferma il piano e clicca:



> Salva su Google Calendar



Il sistema crea gli eventi nel calendario.



\---



\# Fase 8 - Login e sicurezza



\## Obiettivo



Rendere l'app utilizzabile da più utenti.



\## Funzioni



\- Registrazione

\- Login

\- Hash password

\- JWT

\- Middleware autenticazione

\- Protezione API

\- Logout frontend



\---



\# Fase 9 - Test con utenti reali



\## Obiettivo



Capire se il prodotto è davvero utile.



\## Target test



20-50 studenti universitari.



\## Metriche



\- Numero piani creati

\- Numero utenti che tornano dopo 3 giorni

\- Numero task completate

\- Uso della ripianificazione

\- Richieste salvataggio calendario

\- Interesse a pagare



\## Domande



\- Il piano generato era realistico?

\- Hai usato davvero la dashboard?

\- Hai segnato attività completate?

\- Ti è servita la ripianificazione?

\- Pagheresti 3,99 euro al mese?



\---



\# Fase 10 - MVP pubblico



\## Obiettivo



Preparare una prima versione pubblicabile.



\## Funzioni finali MVP



\- Login

\- Dashboard

\- Chat IA

\- Generazione piano

\- Salvataggio task

\- Stato attività

\- Ripianificazione

\- Vista calendario interna

\- Google Calendar

\- Preferenze base



\---



\# Funzioni post-MVP



Da valutare solo dopo la validazione:



\- App mobile nativa

\- Apple Calendar

\- Outlook Calendar

\- Notifiche push avanzate

\- Pagamenti

\- Abbonamenti

\- Statistiche avanzate

\- Integrazione WhatsApp

\- Integrazione Telegram

\- Upload dispense

\- Flashcard

\- Quiz automatici

\- Community studenti

\- Marketplace tutor

