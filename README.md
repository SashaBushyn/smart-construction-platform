# Smart Construction Platform

Пет-проєкт: платформа управління будівельними проєктами (об'єкти будівництва, етапи, задачі, документи/акти, сповіщення), побудована на мікросервісах Java/Spring Boot + фронтенд на React/TypeScript.

## Архітектура

Монорепо, Maven multi-module build. Кожен мікросервіс — окремий модуль з власною PostgreSQL базою даних, розгортається окремим Docker-контейнером. Взаємодія через API Gateway та Eureka service discovery.

## Модулі

| Модуль | Призначення | Статус |
|---|---|---|
| `discovery-service` | Eureka service registry | заплановано |
| `api-gateway` | Spring Cloud Gateway, єдина точка входу | заплановано |
| `auth-service` | реєстрація/логін, видача JWT, ролі користувачів | заплановано |
| `auth-common` | спільний JWT-фільтр для валідації токенів у сервісах | заплановано |
| `project-service` | CRUD проєктів (об'єктів будівництва) та етапів | заплановано |
| `task-service` | CRUD задач, статуси, призначення виконавців | заплановано |
| `document-service` | завантаження/зберігання документів (MinIO) | заплановано |
| `notification-service` | сповіщення про зміну статусів (email/WebSocket) | заплановано |
| `frontend` | React + TypeScript SPA | заплановано |

## Технології

- Java 21, Spring Boot 3.3+, Spring Cloud 2023.0.x
- PostgreSQL (окрема БД на сервіс), Flyway для міграцій
- Spring Security + JJWT для автентифікації
- Docker / docker-compose для локальної розробки
- React + TypeScript, Vite

## Локальний запуск

Інструкції з'являться по мірі готовності інфраструктурних тасок (docker-compose, parent POM).
