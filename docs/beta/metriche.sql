-- Numbers of the beta for the course report: aggregate counts only, no nickname, email or id.
-- Run with the read-only account (docs/deploy/azure.md, "Looking at the database"), for example:
--   ssh -i ~/.ssh/sapd_key.pem -N -L 15432:127.0.0.1:5432 sapd@sapd-lucera.spaincentral.cloudapp.azure.com
--   psql -h localhost -p 15432 -U sapd_lettura -d sapd -f docs/beta/metriche.sql
-- Facts are dated by the phone (`at`) and stamped by the server on arrival (`received_at`, ADR 0005).

\echo '== 1. Partecipanti'
SELECT count(*)                                         AS account,
       count(*) FILTER (WHERE google_sub IS NOT NULL)   AS con_google,
       count(*) FILTER (WHERE password_hash IS NULL)    AS solo_google
FROM players;

\echo '== 2. Registrazioni per settimana'
SELECT date_trunc('week', created_at)::date AS settimana, count(*) AS nuovi_account
FROM players GROUP BY 1 ORDER BY 1;

\echo '== 3. Giocatori attivi (almeno un timbro) e ritorni (attivi in più giorni)'
WITH days AS (
  SELECT player_id, count(DISTINCT (at AT TIME ZONE 'Europe/Rome')::date) AS giorni
  FROM facts GROUP BY player_id
)
SELECT count(*)                              AS giocatori_attivi,
       count(*) FILTER (WHERE giorni >= 2)   AS tornati_almeno_un_altro_giorno,
       round(avg(giorni), 1)                 AS giorni_medi
FROM days;

\echo '== 4. Timbri per luogo (giocatori distinti)'
SELECT poi_id AS luogo, count(DISTINCT player_id) AS giocatori
FROM facts WHERE type = 'poi:visited'
GROUP BY poi_id ORDER BY giocatori DESC, luogo;

\echo '== 5. Quanti luoghi ha timbrato ciascuno (distribuzione)'
WITH per_player AS (
  SELECT player_id, count(DISTINCT poi_id) AS luoghi FROM facts WHERE type = 'poi:visited' GROUP BY player_id
)
SELECT luoghi, count(*) AS giocatori FROM per_player GROUP BY luoghi ORDER BY luoghi;

\echo '== 6. Giocate offline: azioni arrivate al server più di 2 minuti dopo essere state fatte'
SELECT count(*)                                                                   AS azioni,
       count(*) FILTER (WHERE received_at - at > interval '2 minutes')            AS arrivate_dopo_2_min,
       round(100.0 * count(*) FILTER (WHERE received_at - at > interval '2 minutes') / nullif(count(*), 0), 1) AS percentuale,
       percentile_cont(0.9) WITHIN GROUP (ORDER BY greatest(extract(epoch FROM received_at - at), 0)) AS ritardo_p90_secondi,
       max(received_at - at)                                                      AS ritardo_massimo
FROM facts;

\echo '== 7. Quiz: risposte per luogo e giocatori che hanno risposto'
SELECT poi_id AS luogo, count(*) AS risposte, count(DISTINCT player_id) AS giocatori
FROM facts WHERE type = 'quiz:answered'
GROUP BY poi_id ORDER BY risposte DESC, luogo;

\echo '== 8. Quiz: scelte per domanda (la risposta giusta è nel file dei contenuti, luceraContent.ts)'
SELECT question_id AS domanda, choice AS scelta, count(*) AS volte
FROM facts WHERE type = 'quiz:answered'
GROUP BY question_id, choice ORDER BY question_id, choice;

\echo '== 9. Attività per giorno della settimana e ora (ora italiana)'
SELECT to_char(at AT TIME ZONE 'Europe/Rome', 'ID Dy') AS giorno,
       extract(hour FROM at AT TIME ZONE 'Europe/Rome') AS ora,
       count(*) AS azioni
FROM facts GROUP BY 1, 2 ORDER BY 1, 2;
