#!/bin/sh
set -eu

ENV_FILE=/run/vault-init/.env
KEYS_DIR=/vault/keys
APPROLE_DIR=/vault/approle
SECRET_PATH=backend
SECRETS="SECRET_KEY POSTGRES_PASSWORD DJANGO_SUPERUSER_PASSWORD"
GENERATED="SECRET_KEY POSTGRES_PASSWORD DJANGO_SUPERUSER_PASSWORD"

log() { echo "vault-init: $*"; }

contains() {
    case " $2 " in *" $1 "*) return 0 ;; esac
    return 1
}

env_value() {
    [ -f "$ENV_FILE" ] || return 0
    line=$(grep -E "^[[:space:]]*$1=" "$ENV_FILE" | tail -n 1) || return 0
    value=${line#*=}
    value=$(printf '%s' "$value" | sed -e 's/[[:space:]]*$//' -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/")
    printf '%s' "$value"
}

random_secret() {
    head -c 64 /dev/urandom | base64 | tr -d '\n+/=' | head -c 50
}

until wget -q -O /dev/null "$VAULT_ADDR/v1/sys/health?uninitcode=200&sealedcode=200"; do
    log "waiting for vault"
    sleep 1
done

umask 077
mkdir -p "$KEYS_DIR" "$APPROLE_DIR"

if vault status -format=json 2>/dev/null | grep -q '"initialized": false'; then
    log "initializing vault"
    vault operator init -key-shares=1 -key-threshold=1 > "$KEYS_DIR/init.txt"
    grep 'Unseal Key 1:' "$KEYS_DIR/init.txt" | awk '{print $NF}' > "$KEYS_DIR/unseal_key"
    grep 'Initial Root Token:' "$KEYS_DIR/init.txt" | awk '{print $NF}' > "$KEYS_DIR/root_token"
    rm -f "$KEYS_DIR/init.txt"
fi

if vault status -format=json 2>/dev/null | grep -q '"sealed": true'; then
    log "unsealing vault"
    vault operator unseal "$(cat "$KEYS_DIR/unseal_key")" > /dev/null
fi

VAULT_TOKEN=$(cat "$KEYS_DIR/root_token")
export VAULT_TOKEN

if ! vault audit list 2>/dev/null | grep -q '^file/'; then
    log "enabling audit log"
    vault audit enable file file_path=/vault/logs/audit.log > /dev/null
fi

if ! vault secrets list | grep -q '^secret/'; then
    log "enabling kv-v2 secrets engine"
    vault secrets enable -path=secret kv-v2 > /dev/null
fi

vault policy write backend-read /vault-init/backend-policy.hcl > /dev/null

if ! vault auth list | grep -q '^approle/'; then
    log "enabling approle auth"
    vault auth enable approle > /dev/null
fi

vault write auth/approle/role/backend \
    token_policies=backend-read \
    token_ttl=1h \
    token_max_ttl=4h \
    secret_id_num_uses=0 \
    secret_id_ttl=0 > /dev/null

exists=no
vault kv get -mount=secret "$SECRET_PATH" > /dev/null 2>&1 && exists=yes

store() {
    if [ "$exists" = yes ]; then
        printf '%s' "$2" | vault kv patch -mount=secret "$SECRET_PATH" "$1=-" > /dev/null
    else
        printf '%s' "$2" | vault kv put -mount=secret "$SECRET_PATH" "$1=-" > /dev/null
        exists=yes
    fi
}

for key in $SECRETS; do
    value=$(env_value "$key")
    if [ -n "$value" ]; then
        store "$key" "$value"
        log "$key imported from .env"
    elif vault kv get -mount=secret -field="$key" "$SECRET_PATH" > /dev/null 2>&1; then
        log "$key already in vault"
    elif contains "$key" "$GENERATED"; then
        store "$key" "$(random_secret)"
        log "$key generated"
    else
        log "$key not set, skipped"
    fi
done

vault read -field=role_id auth/approle/role/backend/role-id > "$APPROLE_DIR/role_id"
vault write -f -field=secret_id auth/approle/role/backend/secret-id > "$APPROLE_DIR/secret_id"
chown 100:1000 "$APPROLE_DIR/role_id" "$APPROLE_DIR/secret_id"
chmod 400 "$APPROLE_DIR/role_id" "$APPROLE_DIR/secret_id"

log "done"
