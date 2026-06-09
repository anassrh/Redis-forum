- S’inscrire : GET, HSET, SET, XADD, PUBLISH
- Se connecter / authentifier : GET, HGETALL, SETEX, TTL, PUBLISH
- Se déconnecter : DEL
- Créer une catégorie : HSET, SADD, TYPE
- Suivre une catégorie : EXISTS, SADD, SMEMBERS
- Se désabonner d’une catégorie : SREM
- Créer un fil de discussion : EXISTS, HSET, RPUSH, ZADD, SET, TYPE, HGETALL
- Afficher les fils récents : ZREVRANGE, HGETALL
- Consulter un fil : HINCRBY, ZINCRBY, HGETALL, LRANGE, ZADD
- Publier un message : HGETALL, HSET, RPUSH, PUBLISH, SET
- Afficher l’historique des messages : LRANGE, HGETALL, GET, SCARD, SET
- Vérifier si un utilisateur a déjà liké : SISMEMBER
- Liker un message : SADD, INCR, GET, SCARD, SET
- Afficher le nombre de likes/message : GET, SCARD, SET
- Retirer un like : SREM, GET, DECR, SCARD, SET
- Classer les fils par popularité : ZADD, ZINCRBY, ZREVRANGE, HGETALL, ZREM
- Afficher les membres en ligne : ZREVRANGE, EXISTS, ZREM, HGETALL, SETEX
- Trier les membres par dernière activité : ZADD, ZREVRANGE
- Envoyer notification instantanée : PUBLISH
- Recevoir notification instantanée : SMEMBERS, SUBSCRIBE, UNSUBSCRIBE, QUIT

Nombre total de commandes Redis différentes utilisées dans le projet : 31

Toutes les commandes Redis utilisées : DECR, DEL, EXISTS, GET, HGETALL, HINCRBY, HSET, INCR, LRANGE, LREM, PING, PUBLISH, QUIT, RPUSH, SADD, SCARD, SET, SETEX, SISMEMBER, SMEMBERS, SREM, SUBSCRIBE, TTL, TYPE, UNSUBSCRIBE, XADD, ZADD, ZINCRBY, ZRANGE, ZREM, ZREVRANGE
