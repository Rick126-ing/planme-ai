# Flusso utente - PlanMe AI

Questo documento descrive il percorso principale dell'utente dentro PlanMe AI.

L'obiettivo è definire il flusso dell'MVP in modo semplice, prima di iniziare lo sviluppo delle schermate e delle API.

---

# Flusso principale MVP

Il flusso principale è:

1. Registrazione/Login
2. Prima configurazione
3. Chat con IA
4. Generazione piano
5. Conferma piano
6. Salvataggio attività
7. Dashboard giornaliera
8. Vista calendario
9. Completamento attività
10. Ripianificazione

---

# 1. Registrazione/Login

L'utente entra nell'app e può:

- creare un nuovo account;
- accedere con email e password;
- uscire dall'account.

## Dati minimi richiesti

- Nome
- Email
- Password

## Dopo il login

L'utente viene portato alla dashboard oppure alla prima configurazione, se è il primo accesso.

---

# 2. Prima configurazione

Al primo accesso, l'app chiede alcune informazioni di base.

## Domande iniziali

- Sei uno studente universitario?
- Qual è il tuo obiettivo principale?
- Hai un esame o una scadenza?
- Quante ore puoi dedicare al giorno?
- In quali giorni sei meno disponibile?
- Hai attività ricorrenti come sport, lavoro o lezioni?
- Preferisci studiare la mattina, il pomeriggio o la sera?

## Obiettivo

Creare un profilo iniziale dell'utente, utile all'IA per generare piani realistici.

---

# 3. Chat con IA

La chat è il punto centrale dell'app.

L'utente può scrivere in modo naturale, senza compilare moduli complessi.

## Esempi messaggi utente

- Ho un esame di patologia il 20 giugno e devo studiare 12 capitoli.
- Domani lavoro dalle 9 alle 18, organizzami studio e palestra.
- Questa settimana voglio allenarmi 3 volte.
- Sono rimasto indietro, rifammi il piano.
- Voglio studiare 2 ore al giorno fino all'esame.

---

# 4. Generazione piano

L'IA interpreta il messaggio dell'utente e genera un piano.

## Il piano deve contenere

- Obiettivo principale
- Attività da svolgere
- Giorni assegnati
- Orario inizio
- Orario fine
- Tipo attività
- Priorità
- Note
- Eventuale promemoria

## Tipi di attività

- Studio
- Ripasso
- Simulazione
- Sport
- Lavoro
- Lezione
- Pausa
- Promemoria personale

---

# 5. Conferma piano

Prima di salvare il piano, l'app lo mostra all'utente.

L'utente può scegliere:

- Conferma piano
- Modifica piano
- Rigenera piano
- Annulla

## Esempi modifica

- Rendilo più leggero.
- Sposta lo studio alla mattina.
- Aggiungi palestra lunedì e giovedì.
- Lascia libera la domenica.
- Riduci le sessioni a massimo 90 minuti.

---

# 6. Salvataggio attività

Quando l'utente conferma, il piano viene salvato nel database.

Ogni attività salvata deve avere:

- Titolo
- Descrizione
- Data
- Ora inizio
- Ora fine
- Tipo
- Priorità
- Stato
- Obiettivo collegato
- Utente collegato

## Stati attività

- Da fare
- In corso
- Completata
- Saltata
- Ripianificata

---

# 7. Dashboard giornaliera

La dashboard è la schermata principale dopo il login.

## Deve mostrare

- Data di oggi
- Saluto personalizzato
- Obiettivo principale
- Attività di oggi
- Attività urgenti
- Attività completate
- Attività saltate
- Progresso verso l'obiettivo

## Azioni rapide

- Apri chat IA
- Segna attività completata
- Segna attività saltata
- Ripianifica
- Apri calendario

---

# 8. Vista calendario

L'utente può vedere il piano in formato calendario.

## Vista iniziale

Per l'MVP basta una vista settimanale.

## Il calendario deve mostrare

- Giorni della settimana
- Blocchi orari
- Attività studio
- Attività sport
- Attività personali
- Promemoria

## Azioni calendario

- Visualizzare attività
- Modificare orario
- Eliminare attività
- Segnare attività completata
- Salvare su Google Calendar

---

# 9. Completamento attività

L'utente può aggiornare lo stato delle attività.

## Azioni possibili

- Completa
- Salta
- Sposta
- Modifica
- Elimina

## Se l'utente completa

L'attività viene segnata come completata e il progresso aumenta.

## Se l'utente salta

L'attività viene segnata come saltata e può essere recuperata con la ripianificazione.

---

# 10. Ripianificazione

La ripianificazione è una funzione centrale del prodotto.

L'utente può usarla quando:

- ha saltato una o più attività;
- è rimasto indietro;
- cambia disponibilità;
- cambia la data dell'esame;
- vuole alleggerire il piano.

## Input per la ripianificazione

- Attività saltate
- Attività completate
- Giorni rimasti
- Ore disponibili
- Impegni futuri
- Carico massimo giornaliero

## Output della ripianificazione

- Nuovo piano aggiornato
- Attività spostate
- Attività ridistribuite
- Eventuali giorni di recupero
- Avviso se il piano è troppo pesante

---

# Flusso esempio completo

## Scenario

L'utente deve preparare un esame.

## Passaggi

1. L'utente entra nell'app.
2. Fa login.
3. Scrive in chat:

   Devo preparare l'esame di patologia entro il 20 giugno. Ho 12 capitoli da studiare, posso studiare 2 ore al giorno e vado in palestra lunedì e giovedì.

4. L'IA genera un piano.
5. L'app mostra il piano.
6. L'utente chiede:

   Lasciami libera la domenica.

7. L'IA modifica il piano.
8. L'utente conferma.
9. Il piano viene salvato.
10. L'utente vede le attività nella dashboard.
11. L'utente completa alcune attività.
12. L'utente salta una sessione.
13. L'app propone di ripianificare.
14. L'IA crea un piano aggiornato.
15. L'utente salva il nuovo piano.

---

# Schermate necessarie per l'MVP

## Schermata 1 - Login

Serve per accedere o registrarsi.

## Schermata 2 - Prima configurazione

Serve per raccogliere preferenze iniziali.

## Schermata 3 - Dashboard

Mostra la giornata dell'utente.

## Schermata 4 - Chat Planner

Permette di parlare con l'IA.

## Schermata 5 - Piano generato

Mostra il piano prima della conferma.

## Schermata 6 - Calendario settimanale

Mostra il piano in formato calendario.

## Schermata 7 - Impostazioni

Permette di modificare preferenze, account e collegamento calendario.

---

# Priorità di sviluppo

## Prima priorità

- Login base
- Chat IA
- Generazione piano
- Salvataggio attività
- Dashboard giornaliera

## Seconda priorità

- Vista calendario interna
- Stato attività
- Ripianificazione

## Terza priorità

- Google Calendar
- Preferenze avanzate
- Notifiche
