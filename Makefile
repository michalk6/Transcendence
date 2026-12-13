.PHONY: all up down build logs clean fclean re manage vault-list vault-get vault-set

VAULT = docker compose run --rm -T --no-deps -e KEY=$(KEY) --entrypoint sh vault-init -c
VAULT_LOGIN = VAULT_TOKEN=$$(cat /vault/keys/root_token); export VAULT_TOKEN;
CHECK_KEY = case "$(KEY)" in ""|*[!A-Z0-9_]*) echo "usage: make $@ KEY=NAME"; exit 1;; esac

all: up

# build images and start everything in the background
up:
	docker compose up -d --build
	docker compose restart --no-deps vault-agent backend nginx
	@docker compose up -d --no-deps --wait nginx > /dev/null 2>&1
	@echo "ready: https://localhost:$$(grep -E '^HTTPS_PORT=' .env | cut -d= -f2)"

down:
	docker compose down

build:
	docker compose build

logs:
	docker compose logs -f

# stop and remove containers and volumes (database and vault data are lost)
clean:
	docker compose down -v

# clean + remove all images used by this project
fclean:
	docker compose down -v --rmi all

re: fclean up

manage:
	docker compose exec backend sh -c '. /run/secrets/backend/backend.env && python manage.py $(CMD)'

vault-list:
	@$(VAULT) '$(VAULT_LOGIN) vault kv get -mount=secret backend' | awk '/= Data =/ {d=1; n=0; next} d && ++n > 2 {print $$1}'

vault-get:
	@$(CHECK_KEY)
	@$(VAULT) '$(VAULT_LOGIN) vault kv get -mount=secret -field="$$KEY" backend; echo'

vault-set:
	@$(CHECK_KEY)
	@case "$(KEY)" in POSTGRES_PASSWORD) echo "POSTGRES_PASSWORD cannot be changed here, the database keeps the old one"; exit 1;; esac
	@printf 'new value for $(KEY): '; stty -echo; read -r value; stty echo; echo; \
	printf '%s' "$$value" | $(VAULT) '$(VAULT_LOGIN) vault kv patch -mount=secret backend "$$KEY=-" > /dev/null'
	docker compose restart --no-deps vault-agent backend
