DOCKER_UID := $(shell id -u)
DOCKER_GID := $(shell id -g)

.PHONY: up down logs ci check-secrets check-i18n check-routes build

build:
	docker compose build
up:
	docker compose up -d --remove-orphans --wait
down:
	docker compose down --remove-orphans
logs:
	docker compose logs -f
ci: check-secrets check-i18n
	npm run lint
	npm run build
check-secrets:
	node scripts/check-secrets.mjs
check-i18n:
	node scripts/check-i18n.mjs
