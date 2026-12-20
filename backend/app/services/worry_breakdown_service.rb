require "json"
require "net/http"

class WorryBreakdownService
  class MissingApiKeyError < StandardError; end
  class GenerationError < StandardError; end

  DEFAULT_MODEL = "gemini-3.5-flash-lite"
  API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"

  def self.api_key
    AppSecrets.fetch("GEMINI_API_KEY", :gemini, :api_key)
  end

  def self.suggest_for(worry)
    key = api_key
    raise MissingApiKeyError, "GEMINI_API_KEY is not configured on the server." if key.blank?

    model = ENV.fetch("GEMINI_MODEL", DEFAULT_MODEL)
    uri = URI("#{API_BASE}/#{model}:generateContent")

    payload = build_request_payload(worry)
    response = post_json(uri, payload, key)

    unless response.is_a?(Net::HTTPSuccess)
      Rails.logger.warn("Gemini API error (#{response.code}): #{response.body.to_s.slice(0, 500)}")
      raise GenerationError, "Gemini could not generate suggestions right now (HTTP #{response.code})."
    end

    parse_suggestions(response.body, worry)
  end

  def self.build_request_payload(worry)
    existing = worry.sub_worries.pluck(:content)
    prompt_lines = [
      "Worry: #{worry.content}"
    ]
    if worry.category == "actionable"
      prompt_lines << "Category: Actionable problem (suggest concrete, practical problem-solving steps)."
    elsif worry.category == "non_actionable"
      prompt_lines << "Category: Hypothetical or uncontrollable worry (suggest gentle CBT reality-checks, perspective shifts, or calming grounding steps rather than pretending to control the uncontrollable)."
    end
    prompt_lines << "Parent worry context: #{worry.parent.content}" if worry.parent.present?
    prompt_lines << "User notes: #{worry.notes}" if worry.notes.present?
    if existing.any?
      prompt_lines << "Existing sub-worries already added (do not repeat these): #{existing.map { |s| "- #{s}" }.join(' ')}"
    end
    prompt_lines << "Suggest 2 to 5 concrete, small, calm next steps to help work through this worry."

    {
      systemInstruction: {
        parts: [
          {
            text: "You are a supportive Cognitive Behavioral Therapy (CBT) assistant inside a Worry Tracker app. " \
                  "Given a worry, break it down into 2 to 5 small, concrete, actionable sub-worries (short phrases, under 120 characters each). " \
                  "Avoid vague platitudes. For each step, set timing to 'this_period' if it's a quick mental check, list, message, or immediate step for today's Worry Period, " \
                  "or 'next_period' if it's a follow-up step better scheduled for tomorrow's Worry Period."
          }
        ]
      },
      contents: [
        {
          parts: [
            { text: prompt_lines.join("\n") }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            suggestions: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  content: { type: "STRING" },
                  timing: { type: "STRING", enum: [ "this_period", "next_period" ] }
                },
                required: [ "content", "timing" ]
              }
            }
          },
          required: [ "suggestions" ]
        }
      }
    }
  end

  def self.post_json(uri, payload, api_key)
    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = true
    http.open_timeout = 10
    http.read_timeout = 25

    request = Net::HTTP::Post.new(uri)
    request["Content-Type"] = "application/json"
    request["x-goog-api-key"] = api_key
    request.body = payload.to_json

    http.request(request)
  rescue StandardError => e
    raise GenerationError, "Unable to reach Gemini API: #{e.message}"
  end

  def self.parse_suggestions(raw_body, worry)
    body = JSON.parse(raw_body)
    text = body.dig("candidates", 0, "content", "parts", 0, "text")
    raise GenerationError, "Gemini returned an empty response." if text.blank?

    parsed = JSON.parse(text)
    raw_list = parsed["suggestions"]
    raise GenerationError, "Gemini returned an unexpected format." unless raw_list.is_a?(Array)

    existing_normalized = worry.sub_worries.pluck(:content).map { |c| c.strip.downcase }

    raw_list.filter_map do |item|
      next unless item.is_a?(Hash)

      content = item["content"].to_s.strip
      next if content.blank?
      next if existing_normalized.include?(content.downcase)

      timing = item["timing"] == "next_period" ? "next_period" : "this_period"
      { content: content.slice(0, 2000), timing: timing }
    end.first(5)
  rescue JSON::ParserError
    raise GenerationError, "Gemini returned invalid JSON."
  end
end
