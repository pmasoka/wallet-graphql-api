.PHONY: up down logs ps docker.up docker.down

up: docker.up

down: docker.down

docker.up:
	docker compose up --build --scale wallet-gateway=2 -d

docker.down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps
