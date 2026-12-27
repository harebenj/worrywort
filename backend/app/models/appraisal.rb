class Appraisal < ApplicationRecord
  STATUSES = %w[pending completed].freeze
  CLASSIFICATIONS = %w[fact opinion].freeze
  FACT_RESPONSES = %w[problem_solve accept].freeze

  belongs_to :user
  belongs_to :linked_worry, class_name: "Worry", optional: true

  before_validation :normalize_fields
  before_save :sync_completion_fields

  validates :situation, presence: true, length: { maximum: 2000 }
  validates :automatic_appraisal, presence: true, length: { maximum: 2000 }
  validates :emotion, presence: true, length: { maximum: 120 }
  validates :status, inclusion: { in: STATUSES }
  validates :classification, inclusion: { in: CLASSIFICATIONS }, allow_nil: true
  validates :fact_response, inclusion: { in: FACT_RESPONSES }, allow_nil: true
  validates :reappraisal, length: { maximum: 4000 }, allow_nil: true
  validates :additional_evidence, length: { maximum: 4000 }, allow_nil: true
  validates :coping_statement, length: { maximum: 4000 }, allow_nil: true
  validates :reappraisal_prompt_used, length: { maximum: 500 }, allow_nil: true
  validates :initial_intensity, :review_intensity,
    numericality: { only_integer: true, in: 1..10 },
    allow_nil: true
  validate :linked_worry_belongs_to_user

  scope :recent_first, -> { order(created_at: :desc, id: :desc) }

  private

  def normalize_fields
    self.situation = situation.to_s.strip
    self.automatic_appraisal = automatic_appraisal.to_s.strip
    self.emotion = emotion.to_s.strip
    self.reappraisal = reappraisal.presence&.strip
    self.additional_evidence = additional_evidence.presence&.strip
    self.coping_statement = coping_statement.presence&.strip
    self.reappraisal_prompt_used = reappraisal_prompt_used.presence&.strip
  end

  def sync_completion_fields
    if status_changed?
      self.completed_at = status == "completed" ? (completed_at || Time.current) : nil
    end

    self.fact_response = nil if classification == "opinion"
  end

  def linked_worry_belongs_to_user
    return if linked_worry_id.blank?
    return if linked_worry&.user_id == user_id

    errors.add(:linked_worry_id, "must belong to the same user")
  end
end
