class AppraisalSerializer
  def self.call(appraisal)
    new(appraisal).as_json
  end

  def self.collection(appraisals)
    appraisals.map { |appraisal| call(appraisal) }
  end

  def initialize(appraisal)
    @appraisal = appraisal
  end

  def as_json
    {
      id: @appraisal.id,
      situation: @appraisal.situation,
      automatic_appraisal: @appraisal.automatic_appraisal,
      emotion: @appraisal.emotion,
      initial_intensity: @appraisal.initial_intensity,
      review_intensity: @appraisal.review_intensity,
      status: @appraisal.status,
      classification: @appraisal.classification,
      fact_response: @appraisal.fact_response,
      reappraisal: @appraisal.reappraisal,
      additional_evidence: @appraisal.additional_evidence,
      coping_statement: @appraisal.coping_statement,
      reappraisal_prompt_used: @appraisal.reappraisal_prompt_used,
      linked_worry_id: @appraisal.linked_worry_id,
      linked_worry: linked_worry_summary(@appraisal.linked_worry),
      completed_at: @appraisal.completed_at,
      created_at: @appraisal.created_at,
      updated_at: @appraisal.updated_at
    }
  end

  private

  def linked_worry_summary(worry)
    return nil unless worry

    {
      id: worry.id,
      content: worry.content,
      status: worry.status
    }
  end
end
