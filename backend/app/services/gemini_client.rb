require "json"
require "net/http"

class GeminiClient
  class MissingApiKeyError < StandardError; end
  class GenerationError < StandardError; end

  DEFAULT_MODEL = "gemini-3.5-flash-lite"
  API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

  def self.api_key
    AppSecrets.fetch("GEMINI_API_KEY", :gemini, :api_key)
  end

  def self.generate_json(payload, key: api_key)
    raise MissingApiKeyError, "GEMINI_API_KEY is not configured on the server." if key.blank?

    model = ENV.fetch("GEMINI_MODEL", DEFAULT_MODEL)
    uri = URI("#{API_BASE}/#{model}:generateContent")
    response = post_json(uri, payload, key)

    unless response.is_a?(Net::HTTPSuccess)
      Rails.logger.warn("Gemini API error (#{response.code}): #{response.body.to_s.slice(0, 500)}")
      raise GenerationError, "Gemini could not generate suggestions right now (HTTP #{response.code})."
    end

    extract_json(response.body)
  end

  def self.post_json(uri, payload, key)
    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = true
    http.open_timeout = 10
    http.read_timeout = 25

    request = Net::HTTP::Post.new(uri)
    request["Content-Type"] = "application/json"
    request["x-goog-api-key"] = key
    request.body = payload.to_json

    http.request(request)
  rescue StandardError => e
    raise GenerationError, "Unable to reach Gemini API: #{e.message}"
  end

  def self.extract_json(raw_body)
    body = JSON.parse(raw_body)
    text = body.dig("candidates", 0, "content", "parts", 0, "text")
    raise GenerationError, "Gemini returned an empty response." if text.blank?

    JSON.parse(text)
  rescue JSON::ParserError
    raise GenerationError, "Gemini returned invalid JSON."
  end
end
