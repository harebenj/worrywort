class WorryBreakdownService
  MissingApiKeyError = GeminiClient::MissingApiKeyError
  GenerationError = GeminiClient::GenerationError

  def self.api_key
    GeminiClient.api_key
  end

  def self.suggest_for(worry)
    payload = build_request_payload(worry)
    parsed = GeminiClient.generate_json(payload, key: api_key)
    extract_suggestions(parsed, worry)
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

  def self.parse_suggestions(raw_body, worry)
    extract_suggestions(GeminiClient.extract_json(raw_body), worry)
  end

  def self.extract_suggestions(parsed, worry)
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
  end
end
