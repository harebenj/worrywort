class PastPerspectivesService
  MissingApiKeyError = GeminiClient::MissingApiKeyError
  GenerationError = GeminiClient::GenerationError

  MAX_CANDIDATES = 60
  MAX_MATCHES = 3

  def self.api_key
    GeminiClient.api_key
  end

  def self.find_for(worry)
    candidates = recent_completed_worries(worry)
    return { matches: [], checked_count: 0 } if candidates.empty?

    payload = build_request_payload(worry, candidates)
    parsed = GeminiClient.generate_json(payload, key: api_key)
    matches = extract_matches(parsed, candidates)

    { matches: matches, checked_count: candidates.length }
  end

  def self.recent_completed_worries(worry)
    worry.user.worries
      .where(status: "completed")
      .where.not(id: worry.id)
      .order(Arel.sql("completed_at DESC NULLS LAST, id DESC"))
      .limit(MAX_CANDIDATES)
      .to_a
  end

  def self.build_request_payload(worry, candidates)
    candidate_records = candidates.map do |past|
      {
        id: past.id,
        content: past.content.to_s.slice(0, 300),
        category: past.category,
        resolution_type: past.resolution_type,
        completed_on: past.completed_at&.to_date&.iso8601,
        initial_intensity: past.initial_intensity,
        review_intensity: past.review_intensity,
        notes: past.notes.to_s.strip.presence&.slice(0, 240)
      }.compact
    end

    prompt_parts = [
      "Current worry: #{worry.content}",
      ("Current category: #{worry.category}" if worry.category.present?),
      ("Current user notes: #{worry.notes.to_s.strip.slice(0, 300)}" if worry.notes.present?),
      "Past completed worries (JSON):",
      candidate_records.to_json
    ].compact

    {
      systemInstruction: {
        parts: [
          {
            text: "You are a supportive Cognitive Behavioral Therapy (CBT) assistant inside a Worry Tracker app. " \
                  "Compare the current worry against the user's past completed worries and return up to #{MAX_MATCHES} " \
                  "genuinely similar past worries that offer helpful perspective, encouragement, or practical precedent. " \
                  "Only select a match if it clearly shares a theme, underlying fear, trigger, or real-world context with the current worry. " \
                  "If nothing genuinely fits, return an empty matches array rather than forcing a weak connection. " \
                  "For each matched id, write a warm, concise 1-sentence reason (under 140 characters) explaining how it relates or what helped, " \
                  "grounded strictly in the provided fields."
          }
        ]
      },
      contents: [
        {
          parts: [
            { text: prompt_parts.join("\n") }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            matches: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "INTEGER" },
                  reason: { type: "STRING" }
                },
                required: [ "id", "reason" ]
              }
            }
          },
          required: [ "matches" ]
        }
      }
    }
  end

  def self.extract_matches(parsed, candidates)
    raw_matches = parsed["matches"]
    raise GenerationError, "Gemini returned an unexpected format." unless raw_matches.is_a?(Array)

    candidates_by_id = candidates.index_by(&:id)
    seen_ids = {}

    raw_matches.filter_map do |item|
      next unless item.is_a?(Hash)

      matched_id = item["id"].to_i
      next if matched_id <= 0 || seen_ids[matched_id]

      past = candidates_by_id[matched_id]
      next unless past

      seen_ids[matched_id] = true
      reason = item["reason"].to_s.strip.slice(0, 240)
      reason = "Similar worry you worked through previously." if reason.blank?

      {
        id: past.id,
        content: past.content,
        category: past.category,
        resolution_type: past.resolution_type,
        notes: past.notes,
        initial_intensity: past.initial_intensity,
        review_intensity: past.review_intensity,
        completed_at: past.completed_at,
        reason: reason
      }
    end.first(MAX_MATCHES)
  end
end
