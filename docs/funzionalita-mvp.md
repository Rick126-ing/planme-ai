# Funzionalità MVP - PlanMe AI

L'MVP di PlanMe AI è la prima versione funzionante del prodotto.  
L'obiettivo non è creare subito l'app completa, ma validare se gli studenti trovano utile un assistente IA che organizza studio, routine e promemoria nel calendario.

## Obiettivo dell'MVP

Permettere a uno studente universitario di:

1. Scrivere in chat cosa deve organizzare.
2. Ricevere un piano giornaliero o settimanale generato dall'IA.
3. Visualizzare il piano in modo chiaro.
4. Segnare le attività come completate o non completate.
5. Ripianificare il piano quando resta indietro.
6. Salvare gli eventi nel calendario.

---

# Funzioni incluse nella prima versione

## 1. Registrazione e login utente

L'utente deve poter creare un account e accedere all'app.

### Campi minimi

- Nome
- Email
- Password

### Funzioni

- Registrazione
- Login
- Logout
- Protezione delle pagine private

---

## 2. Chat con IA

La chat è il centro dell'app.

L'utente deve poter scrivere messaggi come:

- Ho un esame tra 20 giorni e devo studiare 12 capitoli.
- Domani lavoro dalle 9 alle 18, organizzami studio e palestra.
- Sono rimasto indietro, rifammi il piano.
- Questa settimana voglio allenarmi 3 volte e studiare 2 ore al giorno.

L'IA deve rispondere creando un piano organizzato.

---

## 3. Creazione piano studio

L'app deve poter creare un piano di studio partendo da:

- Nome esame o materia
- Data esame
- Numero capitoli o argomenti
- Ore disponibili al giorno
- Giorni non disponibili
- Impegni fissi
- Preferenze dell'utente

### Output previsto

Il piano deve contenere:

- Attività giornaliere
- Orario di inizio
- Orario di fine
- Tipo attività
- Priorità
- Note
- Eventuale promemoria

---

## 4. Creazione routine giornaliera

L'app deve creare una routine giornaliera ordinata.

Esempio:

| Orario | Attività |
|---|---|
| 08:00 | Sveglia |
| 09:00 - 10:30 | Studio capitolo 1 |
| 10:45 - 12:00 | Studio capitolo 2 |
| 13:00 | Pausa pranzo |
| 17:30 | Palestra |
| 20:00 | Ripasso leggero |

---

## 5. Dashboard giornaliera

L'utente deve vedere subito cosa deve fare oggi.

La dashboard deve mostrare:

- Data del giorno
- Obiettivo principale
- Attività di oggi
- Attività completate
- Attività in ritardo
- Progresso verso l'esame o obiettivo

---

## 6. Gestione attività

Ogni attività deve avere uno stato.

### Stati possibili

- Da fare
- In corso
- Completata
- Saltata
- Ripianificata

L'utente deve poter segnare manualmente un'attività come completata o saltata.

---

## 7. Ripianificazione

Se l'utente resta indietro, deve poter cliccare un bottone:

> Ripianifica

L'app deve analizzare:

- Attività saltate
- Tempo rimasto
- Data dell'esame
- Impegni futuri
- Carico giornaliero massimo

E deve generare un nuovo piano più realistico.

---

## 8. Vista calendario

L'app deve mostrare il piano in formato calendario settimanale.

La vista calendario deve contenere:

- Giorni della settimana
- Blocchi orari
- Attività studio
- Attività personali
- Sport
- Promemoria

---

## 9. Integrazione Google Calendar

Nella prima versione completa dell'MVP, l'utente deve poter collegare Google Calendar.

Funzioni minime:

- Collegamento account Google
- Creazione eventi sul calendario
- Titolo evento
- Data
- Ora inizio
- Ora fine
- Descrizione

---

## 10. Preferenze utente

L'utente deve poter impostare alcune preferenze base:

- Orario preferito per studiare
- Ore massime di studio al giorno
- Giorni liberi
- Giorni impegnati
- Attività ricorrenti
- Preferenza per sessioni brevi o lunghe

---

# Funzioni escluse dalla prima versione

Per evitare di complicare troppo il progetto, queste funzioni NON vanno sviluppate nel primo MVP:

- App mobile nativa iOS
- App mobile nativa Android
- Community/social
- Chat tra utenti
- Marketplace tutor
- Pagamenti online
- Abbonamenti
- Apple Calendar
- Outlook Calendar
- Notifiche push avanzate
- Gamification complessa
- Statistiche avanzate
- Integrazione WhatsApp
- Integrazione Telegram
- Upload file o dispense
- Generazione automatica riassunti
- Flashcard
- Quiz automatici

Queste funzioni potranno essere valutate solo dopo aver validato l'MVP.

---

# Criteri di successo dell'MVP

L'MVP è valido se almeno una parte degli utenti:

1. Crea un piano reale.
2. Torna nell'app nei giorni successivi.
3. Segna attività come completate.
4. Usa la ripianificazione.
5. Vuole salvare gli eventi nel calendario.
6. Dice che pagherebbe per la versione completa.

---

# Prima versione consigliata

La primissima versione può anche essere più semplice dell'MVP completo.

## Versione 0.1

- Chat IA
- Generazione piano in formato JSON
- Visualizzazione attività in lista
- Stato completata/non completata
- Bottone ripianifica
- Salvataggio su database

## Versione 0.2

- Vista calendario interna
- Preferenze utente
- Obiettivi/esami salvati

## Versione 0.3

- Integrazione Google Calendar
- Login completo
- Miglioramento dashboard

## Versione 1.0

- MVP completo testabile da utenti reali
