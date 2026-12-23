# GTIphoneXTools ULTRA (сайт)

## Публикация
1. Создайте на GitHub новый репозиторий и загрузите в него эти файлы (не архив).
2. Railway: New Project → Deploy from GitHub repo.
3. Добавьте в проект PostgreSQL.
4. Variables у сервиса сайта:
   - DATABASE_URL = ${{Postgres.DATABASE_URL}}
   - SESSION_SECRET = длинная случайная строка (от 32 символов)
   - NODE_ENV = production
   - IPA_URL не требуется: сайт автоматически находит IPA в последнем опубликованном GitHub Release репозитория GTIphoneXTools.
5. Settings → Networking → Generate Domain. HTTPS включается автоматически.

## Управление (SQL в базе)
    UPDATE users SET vip=true WHERE login='логин';
    INSERT INTO news(title,body) VALUES('Заголовок','Текст');

## Автоматическая загрузка IPA
Кнопка «Скачать последнюю версию IPA» ведёт на `/download/ipa`. Сервер при каждом запросе проверяет последний опубликованный GitHub Release в `tengiskhaloyan4-dev/GTIphoneXTools` и перенаправляет на загруженный `GTIphoneXTools.ipa`. Ответы не кэшируются. Если новая сборка ещё не опубликована или не содержит IPA, сайт показывает ошибку вместо выдачи старого файла. IPA публикуется workflow приложения после успешной сборки в `main`.
