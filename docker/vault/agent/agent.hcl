pid_file = "/tmp/vault-agent.pid"

vault {
  address = "http://vault:8200"
}

auto_auth {
  method "approle" {
    config = {
      role_id_file_path                   = "/vault/approle/role_id"
      secret_id_file_path                 = "/vault/approle/secret_id"
      remove_secret_id_file_after_reading = false
    }
  }
}

template_config {
  exit_on_retry_failure         = true
  static_secret_render_interval = "1m"
}

template {
  source      = "/vault/agent/backend.env.ctmpl"
  destination = "/run/secrets/backend/backend.env"
  perms       = "0400"
}

template {
  source      = "/vault/agent/db_password.ctmpl"
  destination = "/run/secrets/db/db_password"
  perms       = "0444"
}
