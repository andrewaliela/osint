.PHONY: dev build start ci check-secrets check-i18n check-performance

dev:
	npm run dev

build:
	npm run build

start:
	npm run start

ci: check-secrets check-i18n check-performance
	npm run lint
	npm run build

check-secrets:
	node scripts/check-secrets.mjs

check-i18n:
	node scripts/check-i18n.mjs

check-performance:
	node --test scripts/check-performance.mjs
