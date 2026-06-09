# Redis Business Code Map

### 1. S’inscrire

- Métier : S’inscrire
- Fichiers / fonctions :
  - `backend/src/services/authService.js` -> `registerUser()`
- Commandes Redis utilisées :
  - `GET`
  - `HSET`
  - `SET`
  - `XADD`
  - `PUBLISH`
- Clés Redis principales :
  - `user:email:{email}`
  - `user:{userId}`
  - `stream:user:registrations`
  - `auth:user:registered`

### 2. Se connecter / authentifier

- Métier : Se connecter / authentifier
- Fichiers / fonctions :
  - `backend/src/services/authService.js` -> `loginUser()`
  - `backend/src/middleware/auth.js` -> `authMiddleware()`
  - `backend/src/controllers/authController.js` -> `login()`, `me()`
- Commandes Redis utilisées :
  - `GET`
  - `HGETALL`
  - `SETEX`
  - `TTL`
  - `PUBLISH`
  - `ZADD`
- Clés Redis principales :
  - `user:email:{email}`
  - `user:{userId}`
  - `session:{token}`
  - `online:user:{userId}`
  - `users:online`
  - `auth:user:logged_in`

### 3. Se déconnecter

- Métier : Se déconnecter
- Fichiers / fonctions :
  - `backend/src/services/authService.js` -> `logoutUser()`
  - `backend/src/controllers/authController.js` -> `logout()`
- Commandes Redis utilisées :
  - `DEL`
- Clés Redis principales :
  - `session:{token}`

### 4. Créer une catégorie

- Métier : Créer une catégorie
- Fichiers / fonctions :
  - `backend/src/services/categoryService.js` -> `createCategory()`
  - `frontend/src/pages/HomePage.jsx` -> `createCategory()`
- Commandes Redis utilisées :
  - `HSET`
  - `SADD`
  - `TYPE`
- Clés Redis principales :
  - `category:{categoryId}`
  - `categories`

### 5. Suivre une catégorie

- Métier : Suivre une catégorie
- Fichiers / fonctions :
  - `backend/src/services/categoryService.js` -> `followCategory()`
  - `frontend/src/pages/HomePage.jsx` -> `toggleFollow()`
- Commandes Redis utilisées :
  - `EXISTS`
  - `SADD`
  - `SMEMBERS`
- Clés Redis principales :
  - `category:{categoryId}`
  - `category:{categoryId}:followers`
  - `user:{userId}:followedCategories`

### 6. Se désabonner d’une catégorie

- Métier : Se désabonner d’une catégorie
- Fichiers / fonctions :
  - `backend/src/services/categoryService.js` -> `unfollowCategory()`
  - `frontend/src/pages/HomePage.jsx` -> `toggleFollow()`
- Commandes Redis utilisées :
  - `SREM`
- Clés Redis principales :
  - `category:{categoryId}:followers`
  - `user:{userId}:followedCategories`

### 7. Créer un fil de discussion

- Métier : Créer un fil de discussion
- Fichiers / fonctions :
  - `backend/src/services/threadService.js` -> `createThread()`
- Commandes Redis utilisées :
  - `EXISTS`
  - `HSET`
  - `RPUSH`
  - `ZADD`
  - `SET`
  - `TYPE`
  - `HGETALL`
- Clés Redis principales :
  - `thread:{threadId}`
  - `category:{categoryId}:threads`
  - `threads:recent`
  - `threads:popular`
  - `thread:title:{normalizedTitle}`

### 8. Afficher les fils récents

- Métier : Afficher les fils récents
- Fichiers / fonctions :
  - `backend/src/services/threadService.js` -> `getRecentThreads()`
  - `frontend/src/pages/HomePage.jsx` -> `loadRecentThreads()`
- Commandes Redis utilisées :
  - `ZREVRANGE`
  - `HGETALL`
- Clés Redis principales :
  - `threads:recent`
  - `thread:{threadId}`

### 9. Consulter un fil

- Métier : Consulter un fil
- Fichiers / fonctions :
  - `backend/src/services/threadService.js` -> `getThreadById()`, `getThreadFullById()`
  - `backend/src/services/messageService.js` -> `listMessagesByThreadForUser()`
  - `frontend/src/pages/ThreadPage.jsx` -> `loadFullThread()`
- Commandes Redis utilisées :
  - `HINCRBY`
  - `ZINCRBY`
  - `HGETALL`
  - `ZADD`
  - `LRANGE`
  - `GET`
  - `SCARD`
  - `SET`
  - `SISMEMBER`
- Clés Redis principales :
  - `thread:{threadId}`
  - `threads:popular`
  - `users:online`
  - `thread:{threadId}:messages`
  - `message:{messageId}`
  - `message:{messageId}:likes`
  - `message:{messageId}:likes:count`

### 10. Publier un message

- Métier : Publier un message
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `createMessage()`, `ingestExternalRedisInsightMessage()`
  - `frontend/src/pages/ThreadPage.jsx` -> `sendMessage()`
- Commandes Redis utilisées :
  - `HGETALL`
  - `HSET`
  - `RPUSH`
  - `PUBLISH`
  - `SET`
- Clés Redis principales :
  - `thread:{threadId}`
  - `thread:{threadId}:messages`
  - `message:{messageId}`
  - `category:{categoryId}`
  - `thread:{threadId}:notifications`
  - `category:{categoryId}:notifications`
  - `message:{messageId}:likes:count`

### 11. Afficher l’historique des messages

- Métier : Afficher l’historique des messages
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `listMessagesByThread()`
  - `frontend/src/pages/ThreadPage.jsx` -> `loadMessages()`
- Commandes Redis utilisées :
  - `LRANGE`
  - `HGETALL`
  - `GET`
  - `SCARD`
  - `SET`
- Clés Redis principales :
  - `thread:{threadId}:messages`
  - `message:{messageId}`
  - `user:{authorId}`
  - `message:{messageId}:likes`
  - `message:{messageId}:likes:count`

### 12. Vérifier si un utilisateur a déjà liké

- Métier : Vérifier si un utilisateur a déjà liké
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `listMessagesByThreadForUser()`
- Commandes Redis utilisées :
  - `SISMEMBER`
- Clés Redis principales :
  - `message:{messageId}:likes`

### 13. Liker un message

- Métier : Liker un message
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `likeMessage()`
  - `frontend/src/pages/ThreadPage.jsx` -> `toggleLike()`
  - `frontend/src/components/MessageItem.jsx` -> `handleToggle()`
- Commandes Redis utilisées :
  - `SADD`
  - `INCR`
  - `GET`
  - `SCARD`
  - `SET`
- Clés Redis principales :
  - `message:{messageId}:likes`
  - `message:{messageId}:likes:count`

### 14. Afficher le nombre de likes/message

- Métier : Afficher le nombre de likes/message
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `getLikesCount()`, `countMessageLikes()`
  - `frontend/src/components/MessageItem.jsx`
- Commandes Redis utilisées :
  - `GET`
  - `SCARD`
  - `SET`
- Clés Redis principales :
  - `message:{messageId}:likes:count`
  - `message:{messageId}:likes`

### 15. Retirer un like

- Métier : Retirer un like
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `unlikeMessage()`
  - `frontend/src/pages/ThreadPage.jsx` -> `toggleLike()`
- Commandes Redis utilisées :
  - `SREM`
  - `GET`
  - `DECR`
  - `SCARD`
  - `SET`
- Clés Redis principales :
  - `message:{messageId}:likes`
  - `message:{messageId}:likes:count`

### 16. Classer les fils par popularité

- Métier : Classer les fils par popularité
- Fichiers / fonctions :
  - `backend/src/services/threadService.js` -> `createThread()`, `getThreadById()`, `getPopularThreads()`, `deleteThreadById()`
- Commandes Redis utilisées :
  - `ZADD`
  - `ZINCRBY`
  - `ZREVRANGE`
  - `HGETALL`
  - `ZREM`
- Clés Redis principales :
  - `threads:popular`
  - `thread:{threadId}`

### 17. Afficher les membres en ligne

- Métier : Afficher les membres en ligne
- Fichiers / fonctions :
  - `backend/src/services/userService.js` -> `getOnlineUsers()`
  - `backend/src/middleware/auth.js` -> `authMiddleware()`
- Commandes Redis utilisées :
  - `ZREVRANGE`
  - `EXISTS`
  - `ZREM`
  - `HGETALL`
  - `ZADD`
  - `SETEX`
- Clés Redis principales :
  - `users:online`
  - `online:user:{userId}`
  - `user:{userId}`

### 18. Trier les membres par dernière activité

- Métier : Trier les membres par dernière activité
- Fichiers / fonctions :
  - `backend/src/middleware/auth.js` -> `authMiddleware()`
  - `backend/src/services/threadService.js` -> `getThreadById()`
  - `backend/src/services/userService.js` -> `getOnlineUsers()`
- Commandes Redis utilisées :
  - `ZADD`
  - `ZREVRANGE`
- Clés Redis principales :
  - `users:online`

### 19. Envoyer notification instantanée

- Métier : Envoyer notification instantanée
- Fichiers / fonctions :
  - `backend/src/services/messageService.js` -> `createMessage()`, `ingestExternalRedisInsightMessage()`
  - `backend/src/services/authService.js` -> `registerUser()`, `loginUser()`
- Commandes Redis utilisées :
  - `PUBLISH`
- Clés Redis principales :
  - `thread:{threadId}:notifications`
  - `category:{categoryId}:notifications`
  - `auth:user:registered`
  - `auth:user:logged_in`

### 20. Recevoir notification instantanée

- Métier : Recevoir notification instantanée
- Fichiers / fonctions :
  - `backend/src/controllers/userController.js` -> `notificationsStream()`
  - `backend/src/services/userService.js` -> `createNotificationSubscriber()`
  - `backend/src/services/externalMessagesPubSubService.js` -> `startExternalMessagesSubscriber()`
  - `backend/src/app.js` -> `startServer()`
  - `frontend/src/components/NotificationToast.jsx`
  - `frontend/src/pages/ThreadPage.jsx`
  - `frontend/src/pages/HomePage.jsx`
  - `frontend/src/pages/CategoryPage.jsx`
- Commandes Redis utilisées :
  - `SMEMBERS`
  - `SUBSCRIBE`
  - `UNSUBSCRIBE`
  - `QUIT`
- Clés Redis principales :
  - `user:{userId}:followedThreads`
  - `user:{userId}:followedCategories`
  - `thread:{threadId}:notifications`
  - `category:{categoryId}:notifications`
  - `redisforum:external:messages`

## Liste unique finale des commandes Redis
- `DECR`
- `DEL`
- `EXISTS`
- `GET`
- `HGETALL`
- `HINCRBY`
- `HSET`
- `INCR`
- `LRANGE`
- `LREM`
- `PING`
- `PUBLISH`
- `QUIT`
- `RPUSH`
- `SADD`
- `SCARD`
- `SET`
- `SETEX`
- `SISMEMBER`
- `SMEMBERS`
- `SREM`
- `SUBSCRIBE`
- `TTL`
- `TYPE`
- `UNSUBSCRIBE`
- `XADD`
- `ZADD`
- `ZINCRBY`
- `ZRANGE`
- `ZREM`
- `ZREVRANGE`

## Résumé
- Nombre total de métiers couverts : 20
- Nombre total de commandes Redis différentes : 31
