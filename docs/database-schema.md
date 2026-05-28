\# Database schema - PlanMe AI



Questo documento descrive la struttura iniziale del database di PlanMe AI.



L'obiettivo è salvare utenti, obiettivi, attività, routine, eventi calendario e avanzamento giornaliero.



Per l'MVP useremo PostgreSQL.



\---



\# Tabelle principali



\## 1. users



Contiene gli utenti registrati.



Campi:



\- id: UUID

\- name: VARCHAR

\- email: VARCHAR

\- password\_hash: VARCHAR

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



\---



\## 2. user\_preferences



Contiene le preferenze dell'utente.



Campi:



\- id: UUID

\- user\_id: UUID

\- preferred\_study\_time: VARCHAR

\- max\_study\_hours\_per\_day: INTEGER

\- preferred\_session\_duration: INTEGER

\- free\_days: TEXT\[]

\- busy\_days: TEXT\[]

\- notes: TEXT

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



\---



\## 3. goals



Contiene gli obiettivi principali dell'utente.



Esempi:



\- esame universitario

\- progetto

\- routine sportiva

\- scadenza personale



Campi:



\- id: UUID

\- user\_id: UUID

\- title: VARCHAR

\- description: TEXT

\- category: VARCHAR

\- deadline: DATE

\- status: VARCHAR

\- total\_units: INTEGER

\- completed\_units: INTEGER

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



Categorie possibili:



\- study

\- work

\- sport

\- personal



Stati possibili:



\- active

\- completed

\- paused

\- archived



\---



\## 4. tasks



Contiene le attività generate dall'IA o create dall'utente.



Campi:



\- id: UUID

\- user\_id: UUID

\- goal\_id: UUID

\- title: VARCHAR

\- description: TEXT

\- task\_date: DATE

\- start\_time: TIME

\- end\_time: TIME

\- type: VARCHAR

\- priority: VARCHAR

\- status: VARCHAR

\- source: VARCHAR

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



Tipi possibili:



\- study

\- review

\- simulation

\- sport

\- work

\- lesson

\- break

\- reminder

\- personal



Priorità possibili:



\- low

\- medium

\- high



Stati possibili:



\- todo

\- in\_progress

\- completed

\- skipped

\- rescheduled



Fonti possibili:



\- ai

\- manual

\- calendar



\---



\## 5. routines



Contiene attività ricorrenti dell'utente.



Esempi:



\- palestra lunedì e giovedì

\- lavoro sabato mattina

\- lezione ogni martedì

\- ripasso serale



Campi:



\- id: UUID

\- user\_id: UUID

\- title: VARCHAR

\- description: TEXT

\- type: VARCHAR

\- recurrence\_rule: VARCHAR

\- start\_time: TIME

\- end\_time: TIME

\- is\_active: BOOLEAN

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



\---



\## 6. calendar\_events



Contiene gli eventi sincronizzati o da sincronizzare con Google Calendar.



Campi:



\- id: UUID

\- user\_id: UUID

\- task\_id: UUID

\- provider: VARCHAR

\- provider\_event\_id: VARCHAR

\- title: VARCHAR

\- description: TEXT

\- start\_datetime: TIMESTAMP

\- end\_datetime: TIMESTAMP

\- sync\_status: VARCHAR

\- created\_at: TIMESTAMP

\- updated\_at: TIMESTAMP



Provider possibili:



\- google

\- internal



Stati sincronizzazione:



\- pending

\- synced

\- failed



\---



\## 7. progress\_logs



Contiene il riepilogo giornaliero dell'avanzamento.



Campi:



\- id: UUID

\- user\_id: UUID

\- goal\_id: UUID

\- log\_date: DATE

\- completed\_tasks: INTEGER

\- skipped\_tasks: INTEGER

\- study\_minutes: INTEGER

\- notes: TEXT

\- mood: VARCHAR

\- created\_at: TIMESTAMP



Mood possibili:



\- low

\- neutral

\- good



\---



\## 8. ai\_messages



Contiene lo storico minimo della chat IA.



Campi:



\- id: UUID

\- user\_id: UUID

\- role: VARCHAR

\- content: TEXT

\- created\_at: TIMESTAMP



Ruoli possibili:



\- user

\- assistant

\- system



\---



\# Relazioni principali



\- users.id -> goals.user\_id

\- users.id -> tasks.user\_id

\- users.id -> routines.user\_id

\- users.id -> user\_preferences.user\_id

\- users.id -> progress\_logs.user\_id

\- users.id -> ai\_messages.user\_id

\- goals.id -> tasks.goal\_id

\- goals.id -> progress\_logs.goal\_id

\- tasks.id -> calendar\_events.task\_id



\---



\# Tabelle minime per la versione 0.1



Per la primissima versione servono solo:



\- users

\- goals

\- tasks

\- ai\_messages



\---



\# Tabelle da aggiungere nella versione 0.2



\- user\_preferences

\- progress\_logs

\- routines



\---



\# Tabelle da aggiungere nella versione 0.3



\- calendar\_events



\---



\# Note tecniche



Tutti gli identificativi principali devono essere UUID.



Le password non devono mai essere salvate in chiaro. Va salvato solo password\_hash.



L'IA deve generare dati strutturati compatibili con la tabella tasks.



Ogni attività generata deve contenere almeno:



\- title

\- description

\- task\_date

\- start\_time

\- end\_time

\- type

\- priority

\- status

