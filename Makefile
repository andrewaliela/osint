.PHONY: dev build start ci check-secrets check-i18n

dev:
	npm run dev

build:
	npm run build

start:
	npm run start

ci: check-secrets check-i18n
	npm run lint
	npm run build

check-secrets:
	node scripts/check-secrets.mjs

check-i18n:
	node scripts/check-i18n.mjs
