# Redis Forum - Mapping technique Redis

Ce document mappe les besoins metier du projet Redis Forum avec:
- les structures Redis utilisees,
- les commandes Redis effectivement executees,
- les emplacements dans le code.

> Perimetre analyse: `backend/src/services/*`, `backend/src/middleware/auth.js`, `backend/src/controllers/userController.js`, `backend/src/app.js`, et composants frontend lies au temps reel/auth.

---

### 1. S'inscrire

- Metier : S'inscrire
- Structure Redis prevue : Hash
- Cles Redis utilisees :
  - `user:{userId}`
  - `user:email:{email}`
- Commandes Redis utilisees :
  - `HSET`
  - `SET`
- Ou dans le code :
  - `backend/src/services/authService.js` -> `registerUser()`
- Explication :
  - `HSET user:{userId}` stocke le profil (username, email, hash mot de passe, date).
  - `SET user:email:{email}` indexe l'email pour login rapide.
- Statut :
  - Conforme

### 2. Se connecter / authentifier

- Metier : Se connecter / authentifier
- Structure Redis prevue : Session + TTL
- Cles Redis utilisees :
  - `session:{token}`
  - `user:email:{email}`
  - `user:{userId}`
- Commandes Redis utilisees :
  - `GET`
  - `SETEX`
  - `TTL`
- Ou dans le code :
  - `backend/src/services/authService.js` -> `loginUser()`
  - `backend/src/middleware/auth.js`
- Explication :
  - Le token est genere puis stocke en session Redis via `SETEX session:{token} 86400 {userId}`.
  - Le middleware verifie ensuite la session via `GET session:{token}`.
- Statut :
  - Conforme

### 3. Se deconnecter

- Metier : Se deconnecter
- Structure Redis prevue : TTL / DEL
- Cles Redis utilisees :
  - `session:{token}`
- Commandes Redis utilisees :
  - `DEL`
- Ou dans le code :
  - `backend/src/services/authService.js` -> `logoutUser()`
- Explication :
  - `DEL session:{token}` invalide la session immediatement.
- Statut :
  - Conforme

### 4. Creer une categorie

- Metier : Creer une categorie
- Structure Redis prevue : Set / Hash
- Cles Redis utilisees :
  - `category:{categoryId}`
  - `categories`
- Commandes Redis utilisees :
  - `HSET`
  - `SADD`
- Ou dans le code :
  - `backend/src/services/categoryService.js` -> `createCategory()`
- Explication :
  - Le Hash stocke la categorie, et le Set global maintient l'index des categories.
- Statut :
  - Conforme

### 5. Suivre une categorie

- Metier : Suivre une categorie
- Structure Redis prevue : Set
- Cles Redis utilisees :
  - `user:{userId}:followedCategories`
  - `category:{categoryId}:followers`
- Commandes Redis utilisees :
  - `SADD`
  - `SMEMBERS` (verification/debug)
- Ou dans le code :
  - `backend/src/services/categoryService.js` -> `followCategory()`
- Explication :
  - Le lien est bidirectionnel (user -> categories, category -> followers).
- Statut :
  - Conforme

### 6. Se desabonner d'une categorie

- Metier : Se desabonner d'une categorie
- Structure Redis prevue : Set
- Cles Redis utilisees :
  - `user:{userId}:followedCategories`
  - `category:{categoryId}:followers`
- Commandes Redis utilisees :
  - `SREM`
- Ou dans le code :
  - `backend/src/services/categoryService.js` -> `unfollowCategory()`
- Explication :
  - Suppression symetrique des deux ensembles.
- Statut :
  - Conforme

### 7. Creer un fil de discussion

- Metier : Creer un fil de discussion
- Structure Redis prevue : Hash + Sorted Set
- Cles Redis utilisees :
  - `thread:{threadId}`
  - `category:{categoryId}:threads`
  - `threads:recent`
  - `threads:popular`
  - `thread:title:{normalizedTitle}`
- Commandes Redis utilisees :
  - `HSET`
  - `RPUSH`
  - `ZADD`
  - `SET`
- Ou dans le code :
  - `backend/src/services/threadService.js` -> `createThread()`
- Explication :
  - Hash pour le thread, list pour l'ordre dans la categorie, zsets pour recent/popular, index titre pour recherche externe.
- Statut :
  - Conforme

### 8. Afficher les fils recents

- Metier : Afficher les fils recents
- Structure Redis prevue : Sorted Set
- Cles Redis utilisees :
  - `threads:recent`
  - `thread:{threadId}`
- Commandes Redis utilisees :
  - `ZREVRANGE ... WITHSCORES`
  - `HGETALL`
- Ou dans le code :
  - `backend/src/services/threadService.js` -> `getRecentThreads()`
- Explication :
  - Le classement est donne par score timestamp.
- Statut :
  - Conforme

### 9. Consulter un fil

- Metier : Consulter un fil
- Structure Redis prevue : List / Stream
- Cles Redis utilisees :
  - `thread:{threadId}`
  - `thread:{threadId}:messages`
- Commandes Redis utilisees :
  - `HGETALL`
  - `HINCRBY` (views)
  - `LRANGE` (via chargement full)
- Ou dans le code :
  - `backend/src/services/threadService.js` -> `getThreadById()`, `getThreadFullById()`
  - `backend/src/services/messageService.js` -> `listMessagesByThreadForUser()`
- Explication :
  - Les messages sont recuperes via List, pas via Stream.
- Statut :
  - Partiel (List implementee, Stream non utilise ici)

### 10. Publier un message

- Metier : Publier un message
- Structure Redis prevue : List / Stream
- Cles Redis utilisees :
  - `message:{messageId}`
  - `thread:{threadId}:messages`
- Commandes Redis utilisees :
  - `HSET`
  - `RPUSH`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `createMessage()`
  - `backend/src/services/messageService.js` -> `ingestExternalRedisInsightMessage()`
- Explication :
  - Chaque message est un Hash et son ID est ajoute dans la List du thread.
- Statut :
  - Partiel (List implementee, Stream non utilise ici)

### 11. Afficher l'historique des messages

- Metier : Afficher l'historique des messages
- Structure Redis prevue : List / Stream
- Cles Redis utilisees :
  - `thread:{threadId}:messages`
  - `message:{messageId}`
- Commandes Redis utilisees :
  - `LRANGE`
  - `HGETALL`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `listMessagesByThread()`
- Explication :
  - La List garantit l'ordre chronologique des IDs messages.
- Statut :
  - Partiel (List implementee, Stream non utilise)

### 12. Verifier si un utilisateur a deja like

- Metier : Verifier si un utilisateur a deja like
- Structure Redis prevue : Set
- Cles Redis utilisees :
  - `message:{messageId}:likes`
- Commandes Redis utilisees :
  - `SISMEMBER`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `listMessagesByThreadForUser()`
- Explication :
  - Test de membership par utilisateur sur le Set de likes.
- Statut :
  - Conforme

### 13. Liker un message

- Metier : Liker un message
- Structure Redis prevue : Set
- Cles Redis utilisees :
  - `message:{messageId}:likes`
- Commandes Redis utilisees :
  - `SADD`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `likeMessage()`
- Explication :
  - `SADD` evite naturellement les doublons.
- Statut :
  - Conforme

### 14. Afficher le nombre de likes/message

- Metier : Afficher le nombre de likes/message
- Structure Redis prevue : Counter / String
- Cles Redis utilisees :
  - `message:{messageId}:likes:count`
  - `message:{messageId}:likes`
- Commandes Redis utilisees :
  - `GET`
  - `SET`
  - `INCR`
  - `DECR`
  - `SCARD` (fallback exact)
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `getLikesCount()`, `likeMessage()`, `unlikeMessage()`
- Explication :
  - Compteur cache en String et fallback sur cardinalite du Set.
- Statut :
  - Conforme

### 15. Retirer un like

- Metier : Retirer un like
- Structure Redis prevue : Set
- Cles Redis utilisees :
  - `message:{messageId}:likes`
  - `message:{messageId}:likes:count`
- Commandes Redis utilisees :
  - `SREM`
  - `GET`
  - `DECR`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `unlikeMessage()`
- Explication :
  - Retrait de membership et decrementation protegee du compteur.
- Statut :
  - Conforme

### 16. Classer les fils par popularite

- Metier : Classer les fils par popularite
- Structure Redis prevue : Sorted Set
- Cles Redis utilisees :
  - `threads:popular`
  - `thread:{threadId}`
- Commandes Redis utilisees :
  - `ZADD`
  - `ZINCRBY`
  - `ZREVRANGE ... WITHSCORES`
  - `HGETALL`
- Ou dans le code :
  - `backend/src/services/threadService.js` -> `createThread()`, `getThreadById()`, `getPopularThreads()`
- Explication :
  - Initialisation a 0 puis incrementation sur consultation.
- Statut :
  - Conforme

### 17. Afficher les membres en ligne

- Metier : Afficher les membres en ligne
- Structure Redis prevue : Sorted Set + TTL
- Cles Redis utilisees :
  - `users:online`
  - `online:user:{userId}`
  - `user:{userId}`
- Commandes Redis utilisees :
  - `ZADD`
  - `SETEX`
  - `ZREVRANGE ... WITHSCORES`
  - `EXISTS`
  - `ZREM`
  - `HGETALL`
- Ou dans le code :
  - `backend/src/middleware/auth.js`
  - `backend/src/services/userService.js` -> `getOnlineUsers()`
  - `backend/src/services/threadService.js` -> `getThreadById()`
- Explication :
  - Presence en TTL + classement activite, avec nettoyage des expirees.
- Statut :
  - Conforme

### 18. Trier les membres par derniere activite

- Metier : Trier les membres par derniere activite
- Structure Redis prevue : Sorted Set
- Cles Redis utilisees :
  - `users:online`
- Commandes Redis utilisees :
  - `ZADD`
  - `ZREVRANGE ... WITHSCORES`
- Ou dans le code :
  - `backend/src/middleware/auth.js`
  - `backend/src/services/userService.js`
- Explication :
  - Le score du ZSET est le timestamp de derniere activite.
- Statut :
  - Conforme

### 19. Envoyer notification instantanee

- Metier : Envoyer notification instantanee
- Structure Redis prevue : Pub/Sub
- Cles Redis utilisees :
  - `thread:{threadId}:notifications`
  - `category:{categoryId}:notifications`
  - `auth:user:registered`
  - `auth:user:logged_in`
- Commandes Redis utilisees :
  - `PUBLISH`
- Ou dans le code :
  - `backend/src/services/messageService.js` -> `createMessage()`, `ingestExternalRedisInsightMessage()`
  - `backend/src/services/authService.js` -> `registerUser()`, `loginUser()`
- Explication :
  - Les evenements sont publies par thread/categorie (forum) et auth (login/register).
- Statut :
  - Conforme

### 20. Recevoir notification instantanee

- Metier : Recevoir notification instantanee
- Structure Redis prevue : Pub/Sub / Stream
- Cles Redis utilisees :
  - `thread:{threadId}:notifications`
  - `category:{categoryId}:notifications`
  - `redisforum:external:messages` (injection externe)
- Commandes Redis utilisees :
  - `SUBSCRIBE`
  - `UNSUBSCRIBE`
- Ou dans le code :
  - `backend/src/controllers/userController.js` -> `notificationsStream()`
  - `backend/src/services/userService.js` -> `createNotificationSubscriber()`
  - `backend/src/services/externalMessagesPubSubService.js` -> `startExternalMessagesSubscriber()`
  - `frontend/src/components/NotificationToast.jsx`
  - `frontend/src/pages/ThreadPage.jsx`
- Explication :
  - Le backend recoit Pub/Sub et retransmet via SSE au navigateur.
- Statut :
  - Partiel (Pub/Sub + SSE implemente, Stream non utilise pour notification live)

---

## Section speciale - Authentification Redis

- Creation du token :
  - `backend/src/services/authService.js` -> `loginUser()` (`uuidv4()`).
- Stockage token cote frontend :
  - `frontend/src/context/AuthContext.jsx`
  - Cle Local Storage: `redisforum_token`.
- Stockage session cote Redis :
  - `SETEX session:{token} 86400 {userId}` dans `loginUser()`.
- Verification session sur requetes protegees :
  - `backend/src/middleware/auth.js`:
    - lecture `Authorization: Bearer ...` (ou query token SSE),
    - `GET session:{token}`,
    - `HGETALL user:{userId}`.
- TTL session :
  - TTL defini via `SETEX`, verification log via `TTL session:{token}` dans `loginUser()`.
- Deconnexion :
  - `DEL session:{token}` dans `logoutUser()`.
- Endpoint debug :
  - `GET /api/debug/auth` (route protegee), retourne presence session + TTL + user/email.

Commandes de verification:

```bash
redis-cli KEYS session:*
redis-cli TTL session:{token}
redis-cli GET session:{token}
```

---

## Section speciale - Notifications temps reel

- Transport evenement Redis:
  - `PUBLISH thread:{threadId}:notifications`
  - `PUBLISH category:{categoryId}:notifications`
  - `PUBLISH auth:user:registered`
  - `PUBLISH auth:user:logged_in`
- Reception serveur:
  - `SUBSCRIBE` des channels suivis dans `userController.js` (subscriber dedie via `redis.duplicate()`).
- Forward navigateur:
  - SSE endpoint `/api/notifications/stream`.
  - Frontend `NotificationToast.jsx` ouvre `EventSource`.
  - Frontend `ThreadPage.jsx` ecoute l'event global `redisforum:new-notification` puis recharge le thread courant.
- Canal externe de test professeur:
  - `redisforum:external:messages` (subscriber dedie) -> materialise un vrai message Redis puis republie sur channels thread/categorie.

Resume:
- Redis Pub/Sub transporte l'evenement live dans le backend.
- SSE transmet cet evenement vers le navigateur.

---

## Section speciale - File d'attente inscription

- Etat actuel :
  - Implemente.
- Structure :
  - Stream Redis.
- Cle :
  - `stream:user:registrations`
- Commandes :
  - `XADD` a l'inscription (`registerUser()`).
  - Verification recommandee: `XRANGE stream:user:registrations - +`
- Champs publies :
  - `type=REGISTERED`, `userId`, `email`, `createdAt`.

---

## Section speciale - Commandes Redis de verification

### Sessions
```bash
redis-cli KEYS session:*
redis-cli TTL session:{token}
redis-cli GET session:{token}
```

### Users
```bash
redis-cli KEYS user:*
redis-cli HGETALL user:{id}
```

### Categories
```bash
redis-cli SMEMBERS categories
redis-cli HGETALL category:{id}
redis-cli SMEMBERS category:{id}:followers
```

### Threads
```bash
redis-cli HGETALL thread:{id}
redis-cli LRANGE category:{categoryId}:threads 0 -1
redis-cli ZREVRANGE threads:recent 0 10 WITHSCORES
redis-cli ZREVRANGE threads:popular 0 10 WITHSCORES
```

### Messages
```bash
redis-cli LRANGE thread:{threadId}:messages 0 -1
redis-cli HGETALL message:{id}
```

### Likes
```bash
redis-cli SMEMBERS message:{messageId}:likes
redis-cli GET message:{messageId}:likes:count
```

### Online users
```bash
redis-cli ZREVRANGE users:online 0 -1 WITHSCORES
redis-cli TTL online:user:{userId}
```

### Notifications Pub/Sub
```bash
redis-cli SUBSCRIBE thread:{threadId}:notifications
redis-cli SUBSCRIBE category:{categoryId}:notifications
redis-cli SUBSCRIBE redisforum:external:messages
```

### Auth Pub/Sub
```bash
redis-cli SUBSCRIBE auth:user:registered auth:user:logged_in
```

### Inscription queue (Stream)
```bash
redis-cli XRANGE stream:user:registrations - +
```

### External message test
```bash
redis-cli PUBLISH redisforum:external:messages '{"threadId":"THREAD_ID","authorName":"RedisInsight","content":"hello depuis redis"}'
```

---

## Conclusion

- Redis est utilise comme socle de donnees metier du forum.
- Les Hash stockent les objets metier (user, category, thread, message).
- Les Sets gerent les relations sans doublons (followers, likes, suivis).
- Les Lists gerent l'ordre chronologique des messages/threads par categorie.
- Les Sorted Sets gerent les classements (recent, popularite, activite en ligne).
- Les Strings/Counters gerent index, sessions et compteurs rapides.
- Les TTL gerent expiration session/auth et presence online.
- Pub/Sub gere les notifications instantanees et les evenements auth.
- SSE connecte le Pub/Sub backend au navigateur pour l'affichage temps reel.
