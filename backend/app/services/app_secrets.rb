class AppSecrets
  def self.fetch(env_key, *credential_path, default: nil)
    ENV[env_key].presence ||
      (credential_path.any? ? Rails.application.credentials.dig(*credential_path).presence : nil) ||
      default
  end
end
