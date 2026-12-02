---
date: 2026-12-02
type: release
area: production
status: done
related:
  - 2026-12-02-landing-inline-icons.md
  - 2026-12-02-landing-inline-photos.md
  - 2026-12-02-landing-quote-tv.md
  - 2026-12-02-landing-lid-button-gap.md
---

# Обновление главной в 0.13.4

2 декабря в 21:45:24 по Чите опубликован коммит `dab2a8d` из `master`. На главной появились пять встроенных иконок и пять PNG. Телевизор проявляется вместе с финальной фразой. [Рабочий сайт](https://proof.uisamurai.ru/).

Чистая установка с Node.js 24, сборка, 118 тестов, аудит и сборка Docker прошли в CI. Изолированный кандидат проверил ограничение доступа и сохранил авторизацию и задание после перезапуска. [CI релиза](https://github.com/amthai/testwork/actions/runs/46883014033).

Обе проверки перед переключением показали ноль активных звонков и отчётов. Согласованная копия SQLite с восемью сессиями прошла проверку целостности. После запуска все 55 файлов совпали по контрольным суммам через HTTPS. `/health`, `/health/ready` и `/api/bootstrap` ответили HTTP 200. Веб-сервис и речь прошли healthcheck без перезапусков.

Копия SQLite хранится в `/opt/testwork-proof/rollback/0.13.4-20261202/pre-release.sqlite`. Для отката веб-сервиса нужно в каталоге `/opt/testwork-proof/releases/0.13.3-20261202` выполнить `docker compose up -d --no-deps --no-build web`, проверить публичный `/health/ready` и вернуть ссылку `/opt/testwork-proof/current` на каталог предыдущего релиза.
