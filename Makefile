.PHONY: up down logs reset seed test lint build schema push-backend push-frontend push-subtrees

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

reset:
	docker compose down -v
	docker compose up -d --build
	docker compose exec -T backend python manage.py migrate --noinput
	docker compose exec -T backend python manage.py seed_demo

seed:
	docker compose exec -T backend python manage.py seed_demo

test:
	docker compose exec -T backend env DATABASE_URL=postgresql://homeser:homeser@db:5432/homeser USE_TEST_DATABASE_URL=1 pytest
	docker compose exec -T frontend bun run test:run

lint:
	docker compose exec -T backend ruff check .
	docker compose exec -T frontend bun run lint
	docker compose exec -T frontend bun run typecheck

build:
	docker compose exec -T frontend bun run build
	docker compose exec -T backend python manage.py check

schema:
	docker compose exec -T backend python manage.py spectacular --validate --fail-on-warn --file /tmp/schema.yml

push-backend:
	git subtree push --prefix=backend backend-origin main

push-frontend:
	git subtree push --prefix=frontend frontend-origin main

push-subtrees: push-backend push-frontend
