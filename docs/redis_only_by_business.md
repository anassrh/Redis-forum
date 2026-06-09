# Redis uniquement par metier

## 1) S'inscrire
```redis
GET user:email:{email}
HSET user:{userId} id {userId} username {username} email {email} passwordHash {hash} createdAt {isoDate}
SET user:email:{email} {userId}
XADD stream:user:registrations * type REGISTERED userId {userId} email {email} createdAt {isoDate}
PUBLISH auth:user:registered {"type":"USER_REGISTERED","userId":"{userId}","email":"{email}","createdAt":"{isoDate}"}
```

## 2) Se connecter / authentifier
```redis
GET user:email:{email}
HGETALL user:{userId}
SETEX session:{token} 86400 {userId}
TTL session:{token}
PUBLISH auth:user:logged_in {"type":"USER_LOGGED_IN","userId":"{userId}","email":"{email}","createdAt":"{isoDate}"}
GET session:{token}
HGETALL user:{userId}
```

## 3) Se deconnecter
```redis
DEL session:{token}
```

## 4) Creer une categorie
```redis
HSET category:{categoryId} id {categoryId} name {name} description {description} createdBy {userId} createdAt {isoDate}
SADD categories {categoryId}
TYPE category:{categoryId}
TYPE categories
```

## 5) Suivre une categorie
```redis
EXISTS category:{categoryId}
SADD user:{userId}:followedCategories {categoryId}
SADD category:{categoryId}:followers {userId}
SMEMBERS user:{userId}:followedCategories
SMEMBERS category:{categoryId}:followers
```

## 6) Se desabonner d'une categorie
```redis
SREM user:{userId}:followedCategories {categoryId}
SREM category:{categoryId}:followers {userId}
```

## 7) Creer un fil de discussion
```redis
EXISTS category:{categoryId}
HSET thread:{threadId} id {threadId} title {title} content {content} categoryId {categoryId} authorId {userId} createdAt {isoDate}
RPUSH category:{categoryId}:threads {threadId}
ZADD threads:recent {timestamp} {threadId}
ZADD threads:popular 0 {threadId}
SET thread:title:{normalizedTitle} {threadId}
TYPE thread:{threadId}
TYPE category:{categoryId}:threads
TYPE threads:recent
TYPE threads:popular
HGETALL thread:{threadId}
```

## 8) Afficher les fils recents
```redis
ZREVRANGE threads:recent 0 19 WITHSCORES
HGETALL thread:{threadId}
```

## 9) Consulter un fil
```redis
HINCRBY thread:{threadId} views 1
ZINCRBY threads:popular 1 {threadId}
HGETALL thread:{threadId}
ZADD users:online {timestamp} {userId}
LRANGE thread:{threadId}:messages 0 -1
HGETALL message:{messageId}
```

## 10) Publier un message
```redis
HGETALL thread:{threadId}
HSET message:{messageId} id {messageId} threadId {threadId} authorId {userId} content {content} createdAt {isoDate}
RPUSH thread:{threadId}:messages {messageId}
HGETALL user:{userId}
HGETALL category:{categoryId}
PUBLISH category:{categoryId}:notifications {"type":"NEW_MESSAGE", "...":"..."}
PUBLISH thread:{threadId}:notifications {"type":"NEW_MESSAGE", "...":"..."}
```

## 11) Afficher l'historique des messages
```redis
LRANGE thread:{threadId}:messages 0 -1
HGETALL message:{messageId}
HGETALL user:{authorId}
GET message:{messageId}:likes:count
SCARD message:{messageId}:likes
SET message:{messageId}:likes:count {count}
```

## 12) Verifier si un utilisateur a deja like
```redis
SISMEMBER message:{messageId}:likes {userId}
```

## 13) Liker un message
```redis
SADD message:{messageId}:likes {userId}
INCR message:{messageId}:likes:count
GET message:{messageId}:likes:count
SCARD message:{messageId}:likes
SET message:{messageId}:likes:count {count}
```

## 14) Afficher le nombre de likes/message
```redis
GET message:{messageId}:likes:count
SCARD message:{messageId}:likes
SET message:{messageId}:likes:count {count}
```

## 15) Retirer un like
```redis
SREM message:{messageId}:likes {userId}
GET message:{messageId}:likes:count
DECR message:{messageId}:likes:count
SCARD message:{messageId}:likes
SET message:{messageId}:likes:count {count}
```

## 16) Classer les fils par popularite
```redis
ZADD threads:popular 0 {threadId}
ZINCRBY threads:popular 1 {threadId}
ZREVRANGE threads:popular 0 9 WITHSCORES
HGETALL thread:{threadId}
ZREM threads:popular {threadId}
```

## 17) Afficher les membres en ligne
```redis
ZREVRANGE users:online 0 -1 WITHSCORES
EXISTS online:user:{userId}
ZREM users:online {userId}
HGETALL user:{userId}
SETEX online:user:{userId} 300 1
```

## 18) Trier les membres par derniere activite
```redis
ZADD users:online {timestamp} {userId}
ZREVRANGE users:online 0 -1 WITHSCORES
```

## 19) Envoyer notification instantanee
```redis
PUBLISH thread:{threadId}:notifications {"type":"NEW_MESSAGE", "...":"..."}
PUBLISH category:{categoryId}:notifications {"type":"NEW_MESSAGE", "...":"..."}
PUBLISH auth:user:registered {"type":"USER_REGISTERED", "...":"..."}
PUBLISH auth:user:logged_in {"type":"USER_LOGGED_IN", "...":"..."}
```

## 20) Recevoir notification instantanee
```redis
SMEMBERS user:{userId}:followedThreads
SMEMBERS user:{userId}:followedCategories
SUBSCRIBE thread:{threadId}:notifications category:{categoryId}:notifications
UNSUBSCRIBE thread:{threadId}:notifications category:{categoryId}:notifications
QUIT
SUBSCRIBE redisforum:external:messages
```
