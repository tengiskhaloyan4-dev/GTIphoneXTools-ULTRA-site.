# GTIphoneXTools ULTRA (сайт)

## Публикация
1. Создайте на GitHub новый репозиторий и загрузите в него эти файлы (не архив).
2. Railway: New Project → Deploy from GitHub repo.
3. Добавьте в проект PostgreSQL.
4. Variables у сервиса сайта:
   - DATABASE_URL = ${{Postgres.DATABASE_URL}}
   - SESSION_SECRET = длинная случайная строка (от 32 символов)
   - NODE_ENV = production
   - IPA_URL = https-ссылка на IPA (только когда файл действительно опубликован)
5. Settings → Networking → Generate Domain. HTTPS включается автоматически.

## Управление (SQL в базе)
    UPDATE users SET vip=true WHERE login='логин';
    INSERT INTO news(title,body) VALUES('Заголовок','Текст');
