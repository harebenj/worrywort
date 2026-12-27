class AppraisalProofService
  MissingApiKeyError = GeminiClient::MissingApiKeyError
  GenerationError = GeminiClient::GenerationError

  MAX_WORRY_CANDIDATES = 35
  MAX_APPRAISAL_CANDIDATES = 25
  MAX_MATCHES = 3

  def self.api_key
    GeminiClient.api_key
  end

  def self.find_for(appraisal)
    candidates = build_candidates(appraisal)
    return { matches: [], checked_count: 0 } if candidates.empty?

    payload = build_request_payload(appraisal, candidates)
    parsed = GeminiClient.generate_json(payload, key: api_key)
    matches = extract_matches(parsed, candidates)

    { matches: matches, checked_count: candidates.length }
  end

  def self.build_candidates(appraisal)
    worries = appraisal.user.worries
      .where(status: "completed")
      .order(Arel.sql("completed_at DESC NULLS LAST, id DESC"))
      .limit(MAX_WORRY_CANDIDATES)
      .map { |w| { ref: "worry:#{w.id}", type: "worry", record: w } }

    appraisals = appraisal.user.appraisals
      .where(status: "completed")
      .where.not(id: appraisal.id)
      .order(Arel.sql("completed_at DESC NULLS LAST, id DESC"))
      .limit(MAX_APPRAISAL_CANDIDATES)
      .map { |a| { ref: "appraisal:#{a.id}", type: "appraisal", record: a } }

    worries + appraisals
  end

  def self.build_request_payload(appraisal, candidates)
    candidate_records = candidates.map do |entry|
      record = entry[:record]
      if entry[:type] == "worry"
        {
          ref: entry[:ref],
          source: "past_worry",
          content: record.content.to_s.slice(0, 260),
          resolution_type: record.resolution_type,
          completed_on: record.completed_at&.to_date&.iso8601,
          initial_intensity: record.initial_intensity,
          review_intensity: record.review_intensity,
          notes: record.notes.to_s.strip.presence&.slice(0, 220)
        }.compact
      else
        {
          ref: entry[:ref],
          source: "past_appraisal",
          situation: record.situation.to_s.slice(0, 220),
          automatic_appraisal: record.automatic_appraisal.to_s.slice(0, 220),
          emotion: record.emotion,
          classification: record.classification,
          fact_response: record.fact_response,
          completed_on: record.completed_at&.to_date&.iso8601,
          initial_intensity: record.initial_intensity,
          review_intensity: record.review_intensity,
          reappraisal: record.reappraisal.to_s.strip.presence&.slice(0, 220),
          coping_statement: record.coping_statement.to_s.strip.presence&.slice(0, 180)
        }.compact
      end
    end

    prompt_parts = [
      "Current trigger/situation: #{appraisal.situation}",
      "Current automatic appraisal: #{appraisal.automatic_appraisal}",
      "Current emotion: #{appraisal.emotion}",
      ("Initial reappraisal written so far: #{appraisal.reappraisal.to_s.strip.slice(0, 300)}" if appraisal.reappraisal.present?),
      "Past completed worries & appraisals (JSON):",
      candidate_records.to_json
    ].compact

    {
      systemInstruction: {
        parts: [
          {
            text: "You are a supportive CBT/DBT cognitive reappraisal assistant. " \
                  "The user is working through an automatic appraisal where distress remained high after an initial reappraisal. " \
                  "Search their past completed worries and past completed appraisals and return up to #{MAX_MATCHES} " \
                  "genuinely relevant records (by their 'ref' string) that offer real lived evidence of coping, dropping intensity, " \
                  "worries fading on their own, or similar balanced reappraisals. " \
                  "Only pick records that clearly relate in theme, responsibility belief, fear, or emotional pattern; " \
                  "if none fit well, return an empty matches array []. " \
                  "For each matched ref, write one grounded, warm sentence (under 140 chars) explaining what this precedent shows."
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
                  ref: { type: "STRING" },
                  reason: { type: "STRING" }
                },
                required: [ "ref", "reason" ]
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

    candidates_by_ref = candidates.index_by { |c| c[:ref] }
    seen_refs = {}

    raw_matches.filter_map do |item|
      next unless item.is_a?(Hash)

      ref = item["ref"].to_s.strip
      next if ref.blank? || seen_refs[ref]

      entry = candidates_by_ref[ref]
      next unless entry

      seen_refs[ref] = true
      reason = item["reason"].to_s.strip.slice(0, 240)
      reason = "Similar moment you navigated previously." if reason.blank?

      serialize_match(entry, reason)
    end.first(MAX_MATCHES)
  end

  def self.serialize_match(entry, reason)
    record = entry[:record]
    if entry[:type] == "worry"
      {
        ref: entry[:ref],
        source_type: "worry",
        id: record.id,
        title: record.content,
        subtitle: nil,
        resolution_label: record.resolution_type == "faded" ? "Faded on its own" : "Resolved",
        resolution_type: record.resolution_type,
        category: record.category,
        emotion: nil,
        notes: record.notes,
        initial_intensity: record.initial_intensity,
        review_intensity: record.review_intensity,
        completed_at: record.completed_at,
        reason: reason
      }
    else
      combined_notes = [
        record.reappraisal,
        record.additional_evidence,
        record.coping_statement
      ].filter_map { |text| text.to_s.strip.presence }.join("\n\n").presence

      resolution_label = if record.classification == "fact"
        record.fact_response == "problem_solve" ? "Fact · Problem-Solved" : "Fact · Accepted"
      else
        "Opinion · Reappraised"
      end

      {
        ref: entry[:ref],
        source_type: "appraisal",
        id: record.id,
        title: record.automatic_appraisal,
        subtitle: record.situation,
        resolution_label: resolution_label,
        resolution_type: nil,
        category: nil,
        emotion: record.emotion,
        notes: combined_notes,
        initial_intensity: record.initial_intensity,
        review_intensity: record.review_intensity,
        completed_at: record.completed_at,
        reason: reason
      }
    end
  end
end
